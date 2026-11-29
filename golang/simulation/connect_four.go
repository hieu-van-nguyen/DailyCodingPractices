//go:build ignore

// This problem was asked by Salesforce.
//
// Connect 4 is a game where opponents take turns dropping red or black
// discs into a 7 x 6 vertically suspended grid. The game ends either when
// one player creates a line of four consecutive discs of their color
// (horizontally, vertically, or diagonally), or when there are no more
// spots left in the grid.
//
// Design and implement Connect 4

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

const (
	Red   byte = 'R'
	Black byte = 'B'
	Empty byte = '.'
)

const (
	Rows    = 6
	Columns = 7
	ToWin   = 4
)

// ErrGameOver is returned when a move is attempted after the game has ended.
var ErrGameOver = errors.New("the game is already over")

// ErrInvalidColumn is returned for a column outside 0..6 or one that is already full.
var ErrInvalidColumn = errors.New("invalid column")

// ConnectFour is a 7-column, 6-row game. Red moves first and the players alternate.
//
// State: grid[row][column], where row 0 is the BOTTOM row (discs fall to the lowest empty row, so each
// column is filled upward), the player to move, the winner (none until someone connects four), and a move
// counter. Drop is the only way to change the game.
//
// A new disc can only complete a line that passes through it, so after each drop only the four lines through
// that one cell are examined (counting the connected run in both directions), which keeps every move O(1)
// instead of rescanning the whole board.
type ConnectFour struct {
	grid          [Rows][Columns]byte
	currentPlayer byte
	winner        byte // 0 until someone connects four
	movesPlayed   int
	columnHeights [Columns]int
}

// NewConnectFour creates an empty game with Red to move.
func NewConnectFour() *ConnectFour {
	g := &ConnectFour{currentPlayer: Red}
	for r := range g.grid {
		for c := range g.grid[r] {
			g.grid[r][c] = Empty
		}
	}
	return g
}

// Grid returns a copy of the grid, indexed [row][column] with row 0 at the bottom.
func (g *ConnectFour) Grid() [][]byte {
	cp := make([][]byte, Rows)
	for r := 0; r < Rows; r++ {
		cp[r] = slices.Clone(g.grid[r][:])
	}
	return cp
}

// CurrentPlayer returns the player to move.
func (g *ConnectFour) CurrentPlayer() byte { return g.currentPlayer }

// Winner returns the winner, or ok=false until someone connects four.
func (g *ConnectFour) Winner() (winner byte, ok bool) { return g.winner, g.winner != 0 }

// MovesPlayed returns the number of discs dropped so far.
func (g *ConnectFour) MovesPlayed() int { return g.movesPlayed }

// IsDraw reports whether the board is full with no winner.
func (g *ConnectFour) IsDraw() bool { return g.winner == 0 && g.movesPlayed == Rows*Columns }

// IsOver reports whether the game has ended.
func (g *ConnectFour) IsOver() bool { return g.winner != 0 || g.IsDraw() }

// ValidColumns returns the columns that can still take a disc (none once the game is over).
func (g *ConnectFour) ValidColumns() []int {
	columns := []int{}
	if g.IsOver() {
		return columns
	}
	for c := 0; c < Columns; c++ {
		if g.columnHeights[c] < Rows {
			columns = append(columns, c)
		}
	}
	return columns
}

// Drop drops the current player's disc into column and returns the row it landed on. Returns ErrGameOver
// after the end, and an error wrapping ErrInvalidColumn for a column outside 0..6 or one that is already full
// (the player keeps the turn after an invalid move).
//
// Time Complexity: O(1)
// Space Complexity: O(1)
func (g *ConnectFour) Drop(column int) (int, error) {
	if g.IsOver() {
		return 0, ErrGameOver
	}
	if column < 0 || column >= Columns {
		return 0, fmt.Errorf("%w: column must be between 0 and %d", ErrInvalidColumn, Columns-1)
	}
	row := g.columnHeights[column]
	if row >= Rows {
		return 0, fmt.Errorf("%w: column %d is full", ErrInvalidColumn, column)
	}

	player := g.currentPlayer
	g.grid[row][column] = player
	g.columnHeights[column]++
	g.movesPlayed++

	if g.connectsFour(row, column, player) {
		g.winner = player
	} else if player == Red {
		g.currentPlayer = Black
	} else {
		g.currentPlayer = Red
	}
	return row, nil
}

func (g *ConnectFour) connectsFour(row, column int, player byte) bool {
	lines := [][2]int{{0, 1}, {1, 0}, {1, 1}, {1, -1}}
	for _, line := range lines {
		run := 1
		for direction := 1; direction >= -1; direction -= 2 {
			r := row + line[0]*direction
			c := column + line[1]*direction
			for r >= 0 && r < Rows && c >= 0 && c < Columns && g.grid[r][c] == player {
				run++
				r += line[0] * direction
				c += line[1] * direction
			}
		}
		if run >= ToWin {
			return true
		}
	}
	return false
}

// Render returns the board as text, top row first, with column numbers underneath.
func (g *ConnectFour) Render() string {
	var sb strings.Builder
	for r := Rows - 1; r >= 0; r-- {
		sb.Write(g.grid[r][:])
		sb.WriteByte('\n')
	}
	for c := 0; c < Columns; c++ {
		fmt.Fprintf(&sb, "%d", c)
	}
	return sb.String()
}

// HasFourByScanning is an independent oracle: look for four in a row anywhere on a finished grid.
func HasFourByScanning(grid [][]byte, player byte) bool {
	rows := len(grid)
	columns := len(grid[0])
	lines := [][2]int{{0, 1}, {1, 0}, {1, 1}, {1, -1}}
	for r := 0; r < rows; r++ {
		for c := 0; c < columns; c++ {
			for _, line := range lines {
				all := true
				for k := 0; k < 4 && all; k++ {
					rr := r + line[0]*k
					cc := c + line[1]*k
					all = rr >= 0 && rr < rows && cc >= 0 && cc < columns && grid[rr][cc] == player
				}
				if all {
					return true
				}
			}
		}
	}
	return false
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

func play(columns ...int) *ConnectFour {
	game := NewConnectFour()
	for _, column := range columns {
		if _, err := game.Drop(column); err != nil {
			panic(err)
		}
	}
	return game
}

// winnerText mirrors Java's string concatenation of a nullable Character.
func winnerText(g *ConnectFour) string {
	if w, ok := g.Winner(); ok {
		return string(w)
	}
	return "null"
}

func winnerIs(g *ConnectFour, p byte) bool {
	w, ok := g.Winner()
	return ok && w == p
}

func mustDrop(g *ConnectFour, column int) int {
	row, err := g.Drop(column)
	if err != nil {
		panic(err)
	}
	return row
}

func main() {
	game := play(0, 1, 0, 1, 0, 1)
	_, hasWinner := game.Winner()
	ok := !hasWinner && game.CurrentPlayer() == Red && game.MovesPlayed() == 6
	check(1, ok, fmt.Sprintf("three each in two columns: no winner, Red to move | Got: winner=%s, to move=%c", winnerText(game), game.CurrentPlayer()))

	game = play(0, 1, 0, 1, 0, 1, 0)
	ok = winnerIs(game, Red) && game.IsOver() && !game.IsDraw()
	check(2, ok, fmt.Sprintf("vertical four wins for Red on move 7 | Got: %s", winnerText(game)))

	game = play(0, 0, 1, 1, 2, 2, 3)
	check(3, winnerIs(game, Red), fmt.Sprintf("horizontal four along the bottom row | Got: %s", winnerText(game)))

	game = play(0, 0, 1, 1, 3, 3, 2)
	check(4, winnerIs(game, Red), fmt.Sprintf("the last disc fills the middle of a horizontal line | Got: %s", winnerText(game)))

	game = play(0, 1, 1, 2, 3, 2, 2, 3, 6, 3, 3)
	check(5, winnerIs(game, Red) && game.MovesPlayed() == 11, fmt.Sprintf("rising diagonal (/) | Got: %s", winnerText(game)))

	game = play(6, 5, 5, 4, 3, 4, 4, 3, 0, 3, 3)
	check(6, winnerIs(game, Red) && game.MovesPlayed() == 11, fmt.Sprintf("falling diagonal (\\) | Got: %s", winnerText(game)))

	// Black wins too: Red wastes moves while Black stacks column 1.
	game = play(0, 1, 2, 1, 4, 1, 6, 1)
	check(7, winnerIs(game, Black), fmt.Sprintf("Black can win | Got: %s", winnerText(game)))

	// A full draw, found once by a backtracking search and checked here by the engine.
	drawMoves := []int{2, 3, 1, 5, 0, 2, 4, 1, 2, 4, 2, 0, 1, 4, 3, 2, 5, 6, 6, 1, 5, 6, 2, 6, 6, 4,
		4, 5, 4, 1, 1, 3, 0, 0, 0, 0, 3, 3, 6, 3, 5, 5}
	game = play(drawMoves...)
	_, hasWinner = game.Winner()
	ok = game.IsDraw() && !hasWinner && game.MovesPlayed() == 42 && len(game.ValidColumns()) == 0 &&
		!HasFourByScanning(game.Grid(), Red) && !HasFourByScanning(game.Grid(), Black)
	check(8, ok, fmt.Sprintf("a full board with no four is a draw | Got: draw=%v, moves=%d", game.IsDraw(), game.MovesPlayed()))

	game = NewConnectFour()
	rows := []int{mustDrop(game, 3), mustDrop(game, 3), mustDrop(game, 4)}
	cells := game.Grid()
	ok = slices.Equal(rows, []int{0, 1, 0}) && cells[0][3] == Red && cells[1][3] == Black && cells[0][4] == Red
	check(9, ok, fmt.Sprintf("discs fall to the lowest free row | Got rows: %v", rows))

	game = NewConnectFour()
	for i := 0; i < 6; i++ {
		mustDrop(game, 0) // alternating R/B: no four in column 0
	}
	results := []string{}
	for _, badColumn := range []int{0, 7, -1} {
		if _, err := game.Drop(badColumn); errors.Is(err, ErrInvalidColumn) {
			results = append(results, "InvalidColumn")
		} else {
			results = append(results, "no error")
		}
	}
	ok = slices.Equal(results, []string{"InvalidColumn", "InvalidColumn", "InvalidColumn"}) &&
		game.CurrentPlayer() == Red && game.MovesPlayed() == 6
	check(10, ok, fmt.Sprintf("full or out-of-range columns return an invalid-column error (Java: IllegalArgumentException) and keep the turn | Got: %v", results))

	game = play(0, 1, 0, 1, 0, 1, 0)
	if _, err := game.Drop(2); errors.Is(err, ErrGameOver) {
		check(11, true, "move after the game ended returns ErrGameOver")
	} else {
		check(11, false, "move after the game ended | Expected: GameOver")
	}

	game = NewConnectFour()
	mustDrop(game, 3)
	mustDrop(game, 3)
	topDown := strings.Split(game.Render(), "\n")
	n := len(topDown)
	ok = n == 7 && topDown[n-2] == "...R..." && topDown[n-3] == "...B..." && topDown[n-1] == "0123456"
	check(12, ok, "render shows the bottom row last, above the column numbers")

	rng := rand.New(rand.NewSource(41))
	mismatches := 0
	wins := 0
	draws := 0
	for g := 0; g < 300; g++ {
		game = NewConnectFour()
		for !game.IsOver() {
			mover := game.CurrentPlayer()
			valid := game.ValidColumns()
			mustDrop(game, valid[rng.Intn(len(valid))])
			// The incremental winner check must agree with a full-board scan after every move.
			other := Red
			if mover == Red {
				other = Black
			}
			moverWon := winnerIs(game, mover)
			if moverWon != HasFourByScanning(game.Grid(), mover) || HasFourByScanning(game.Grid(), other) {
				mismatches++
				break
			}
		}
		if _, won := game.Winner(); won {
			wins++
		} else {
			draws++
		}
	}
	ok = mismatches == 0 && wins > 0
	check(13, ok, fmt.Sprintf("300 seeded random games: incremental win detection equals a full-board scan after every move | Outcomes: {win=%d, draw=%d}", wins, draws))

	if failures > 0 {
		os.Exit(1)
	}
}
