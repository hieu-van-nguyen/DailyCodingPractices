//go:build ignore

// This problem was asked by Oracle.
//
// You are presented with an 8 by 8 matrix representing the positions of
// pieces on a chess board. The only pieces on the board are the black king
// and various white pieces. Given this matrix, determine whether the king is
// in check.
//
// For details on how each piece moves, see here.
//
// For example, given the following matrix:
//
// ...K....
// ........
// .B......
// ......P.
// .......R
// ..N.....
// ........
// .....Q..
//
// You should return True, since the bishop is attacking the king diagonally

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"strings"
)

var knightJumps = [][2]int{{-2, -1}, {-2, 1}, {-1, -2}, {-1, 2}, {1, -2}, {1, 2}, {2, -1}, {2, 1}}
var straight = [][2]int{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}
var diagonal = [][2]int{{-1, -1}, {-1, 1}, {1, -1}, {1, 1}}

func inside(r, c int) bool {
	return r >= 0 && r < 8 && c >= 0 && c < 8
}

func toGrid(board []string) [][]byte {
	grid := make([][]byte, len(board))
	for i, row := range board {
		grid[i] = []byte(row)
	}
	return grid
}

// IsInCheckStrings is the same as IsInCheck for a board given as 8 strings of 8 characters.
func IsInCheckStrings(board []string) (bool, error) {
	return IsInCheck(toGrid(board))
}

// IsInCheck looks outwards from the black king instead of from every white piece. If a piece attacks the king,
// the king can "see" that piece along the same line or jump, so check:
//   - the four straight directions: the first piece met must be a rook or queen;
//   - the four diagonals: the first piece met must be a bishop or queen;
//   - the eight knight jumps: a white knight on any of those squares;
//   - the two squares a white pawn would attack from.
//
// Pieces block each other, so only the FIRST piece in a sliding direction counts.
//
// Board: 8 rows of 8 characters; '.' is empty, 'K' is the black king, and white pieces are 'P' pawn,
// 'N' knight, 'B' bishop, 'R' rook, 'Q' queen. (There is no white king on this board.) Row 0 is the top, the
// side the black pieces start on, so White's pawns advance towards row 0 and capture diagonally forward: a
// white pawn at (r, c) attacks (r - 1, c - 1) and (r - 1, c + 1). Hence a pawn threatens the king from the
// square diagonally BELOW it, not from above.
//
// Returns an error unless the board is 8 x 8 with exactly one king.
//
// Time Complexity: O(1) (a fixed 8 x 8 board)
// Space Complexity: O(1)
func IsInCheck(board [][]byte) (bool, error) {
	if err := validateShape(board); err != nil {
		return false, err
	}
	kingRow, kingCol, kings := -1, -1, 0
	for r := 0; r < 8; r++ {
		for c := 0; c < 8; c++ {
			if board[r][c] == 'K' {
				kings++
				kingRow = r
				kingCol = c
			}
		}
	}
	if kings != 1 {
		return false, errors.New("board must contain exactly one king")
	}

	for _, d := range straight {
		piece := firstPiece(board, kingRow, kingCol, d[0], d[1])
		if piece == 'R' || piece == 'Q' {
			return true, nil
		}
	}
	for _, d := range diagonal {
		piece := firstPiece(board, kingRow, kingCol, d[0], d[1])
		if piece == 'B' || piece == 'Q' {
			return true, nil
		}
	}
	for _, d := range knightJumps {
		r := kingRow + d[0]
		c := kingCol + d[1]
		if inside(r, c) && board[r][c] == 'N' {
			return true, nil
		}
	}
	for dCol := -1; dCol <= 1; dCol += 2 {
		r := kingRow + 1 // a white pawn below the king attacks upwards
		c := kingCol + dCol
		if inside(r, c) && board[r][c] == 'P' {
			return true, nil
		}
	}
	return false, nil
}

func validateShape(board [][]byte) error {
	if len(board) != 8 {
		return errors.New("board must be 8 x 8")
	}
	for _, row := range board {
		if len(row) != 8 {
			return errors.New("board must be 8 x 8")
		}
	}
	return nil
}

// firstPiece returns the first non-empty cell met walking from the king in the given direction, or '.' if
// there is none.
func firstPiece(board [][]byte, kingRow, kingCol, dRow, dCol int) byte {
	r := kingRow + dRow
	c := kingCol + dCol
	for inside(r, c) {
		if board[r][c] != '.' {
			return board[r][c]
		}
		r += dRow
		c += dCol
	}
	return '.'
}

// AttackedSquares is an independent oracle: project attacks FROM every white piece (the opposite direction to
// IsInCheck) and return the set of attacked squares, each encoded as row * 8 + column.
func AttackedSquares(board []string) map[int]struct{} {
	grid := toGrid(board)
	attacked := map[int]struct{}{}
	for r := 0; r < 8; r++ {
		for c := 0; c < 8; c++ {
			switch grid[r][c] {
			case 'R':
				slide(grid, attacked, r, c, straight)
			case 'B':
				slide(grid, attacked, r, c, diagonal)
			case 'Q':
				slide(grid, attacked, r, c, straight)
				slide(grid, attacked, r, c, diagonal)
			case 'N':
				for _, d := range knightJumps {
					if inside(r+d[0], c+d[1]) {
						attacked[(r+d[0])*8+c+d[1]] = struct{}{}
					}
				}
			case 'P':
				for dc := -1; dc <= 1; dc += 2 {
					if r-1 >= 0 && inside(r-1, c+dc) {
						attacked[(r-1)*8+c+dc] = struct{}{}
					}
				}
			}
		}
	}
	return attacked
}

func slide(board [][]byte, attacked map[int]struct{}, r, c int, directions [][2]int) {
	for _, d := range directions {
		rr := r + d[0]
		cc := c + d[1]
		for inside(rr, cc) {
			attacked[rr*8+cc] = struct{}{}
			if board[rr][cc] != '.' {
				break
			}
			rr += d[0]
			cc += d[1]
		}
	}
}

// InCheckByProjection answers check by projecting every white piece's attacks onto the king's square.
func InCheckByProjection(board []string) (bool, error) {
	for r := 0; r < 8; r++ {
		for c := 0; c < 8; c++ {
			if board[r][c] == 'K' {
				_, hit := AttackedSquares(board)[r*8+c]
				return hit, nil
			}
		}
	}
	return false, errors.New("no king on the board")
}

// --- Test Suite ---

var failures int

func check(number int, ok bool, description string) {
	status := "PASS"
	if !ok {
		status = "FAIL"
		failures++
	}
	fmt.Printf("Test %d: %s | %s\n", number, status, description)
}

// makeBoard("K44 B21") -> a board with the pieces placed; each token is a symbol, a row digit, a column digit.
func makeBoard(placements string) []string {
	grid := make([][]byte, 8)
	for r := range grid {
		grid[r] = []byte("........")
	}
	for _, token := range strings.Fields(placements) {
		grid[token[1]-'0'][token[2]-'0'] = token[0]
	}
	board := make([]string, 8)
	for r := range grid {
		board[r] = string(grid[r])
	}
	return board
}

func mustCheck(board []string) bool {
	res, err := IsInCheckStrings(board)
	if err != nil {
		panic(err)
	}
	return res
}

func main() {
	promptBoard := []string{"...K....",
		"........",
		".B......",
		"......P.",
		".......R",
		"..N.....",
		"........",
		".....Q.."}
	check(1, mustCheck(promptBoard), "prompt example: the bishop attacks along the diagonal | Expected: true")

	withoutBishop := make([]string, 8)
	for r := 0; r < 8; r++ {
		withoutBishop[r] = strings.ReplaceAll(promptBoard[r], "B", ".")
	}
	check(2, !mustCheck(withoutBishop), "the same board with the bishop removed is not check | Expected: false")

	cases := []struct {
		name     string
		board    []string
		expected bool
	}{
		{"rook on the same file", makeBoard("K44 R04"), true},
		{"rook on the same rank", makeBoard("K44 R40"), true},
		{"rook blocked by a pawn", makeBoard("K44 R40 P42"), false},
		{"queen on a diagonal", makeBoard("K44 Q77"), true},
		{"queen blocked by a knight", makeBoard("K44 Q77 N55"), false},
		{"bishop on a file does not attack", makeBoard("K44 B04"), false},
		{"rook on a diagonal does not attack", makeBoard("K44 R22"), false},
		{"knight jump", makeBoard("K44 N23"), true},
		{"knight one square off", makeBoard("K44 N22"), false},
		{"pawn below-left attacks", makeBoard("K33 P42"), true},
		{"pawn below-right attacks", makeBoard("K33 P44"), true},
		{"pawn above does not attack (it moves up the board)", makeBoard("K33 P22"), false},
		{"pawn directly below does not attack", makeBoard("K33 P43"), false},
		{"king in a corner, queen far away on the file", makeBoard("K00 Q70"), true},
		{"only a king", makeBoard("K00"), false},
		{"second piece behind a blocker does not count", makeBoard("K44 N46 R47"), false},
	}
	number := 2
	for _, tc := range cases {
		number++
		result := mustCheck(tc.board)
		check(number, result == tc.expected, fmt.Sprintf("%s | Expected: %v, Got: %v", tc.name, tc.expected, result))
	}

	notRejected := []string{}
	shortBoard := make([]string, 7)
	for i := range shortBoard {
		shortBoard[i] = "........"
	}
	badNames := []string{"no king", "two kings", "short board"}
	badBoards := [][]string{makeBoard("R00"), makeBoard("K00 K77"), shortBoard}
	for i, b := range badBoards {
		if _, err := IsInCheckStrings(b); err == nil {
			notRejected = append(notRejected, badNames[i])
		}
	}
	number++
	check(number, len(notRejected) == 0, fmt.Sprintf("malformed boards return an error (Java: IllegalArgumentException) | Not rejected: %v", notRejected))

	number++
	rng := rand.New(rand.NewSource(95))
	var bad [][]string
	checks := 0
	safe := 0
	for round := 0; round < 3000; round++ {
		grid := make([][]byte, 8)
		for r := range grid {
			grid[r] = []byte("........")
		}
		squares := rng.Perm(64)
		count := 2 + rng.Intn(7) // 2..8 pieces
		grid[squares[0]/8][squares[0]%8] = 'K'
		for s := 1; s < count; s++ {
			grid[squares[s]/8][squares[s]%8] = "PNBRQ"[rng.Intn(5)]
		}
		board := make([]string, 8)
		for r := range grid {
			board[r] = string(grid[r])
		}
		result := mustCheck(board)
		if result {
			checks++
		} else {
			safe++
		}
		proj, _ := InCheckByProjection(board)
		if result != proj {
			bad = append(bad, board)
		}
	}
	ok := len(bad) == 0 && checks > 300 && safe > 300
	badText := "[]"
	if len(bad) > 0 {
		badText = fmt.Sprintf("%v", bad[0])
	}
	check(number, ok, fmt.Sprintf("3000 seeded random boards: looking out from the king equals projecting every piece's attacks (%d check, %d not) | Bad: %s", checks, safe, badText))

	if failures > 0 {
		os.Exit(1)
	}
}
