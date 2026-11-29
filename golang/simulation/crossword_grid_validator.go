//go:build ignore

// This problem was asked by Palantir.
//
// A typical American-style crossword puzzle grid is an N x N matrix with
// black and white squares, which obeys the following rules:
//
// Every white square must be part of an "across" word and a "down" word.
// No word can be fewer than three letters long.
// Every white square must be reachable from every other white square.
// The grid is rotationally symmetric (for example, the colors of the top left
// and bottom right squares must match).
// Write a program to determine whether a given matrix qualifies as a
// crossword grid.

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// Black is the black square; anything else is a white one.
const Black = '#'

// errNotSquare is returned for a grid that is not N rows of N cells.
var errNotSquare = errors.New("the grid must be square")

// --- adapters: Black ('#') is a black square and anything else is a white one ---

func whiteFrom(n int, rowLengths []int, isBlack func(r, c int) bool) ([][]bool, error) {
	for _, length := range rowLengths {
		if length != n {
			return nil, errNotSquare
		}
	}
	white := make([][]bool, n)
	for r := range white {
		white[r] = make([]bool, n)
		for c := 0; c < n; c++ {
			white[r][c] = !isBlack(r, c)
		}
	}
	return white, nil
}

func toWhiteStrings(grid []string) ([][]bool, error) {
	lengths := make([]int, len(grid))
	for i, row := range grid {
		lengths[i] = len(row)
	}
	return whiteFrom(len(grid), lengths, func(r, c int) bool { return grid[r][c] == Black })
}

func toWhiteRunes(grid [][]rune) ([][]bool, error) {
	lengths := make([]int, len(grid))
	for i, row := range grid {
		lengths[i] = len(row)
	}
	return whiteFrom(len(grid), lengths, func(r, c int) bool { return grid[r][c] == Black })
}

func toWhiteAny(grid [][]any) ([][]bool, error) {
	lengths := make([]int, len(grid))
	for i, row := range grid {
		lengths[i] = len(row)
	}
	return whiteFrom(len(grid), lengths, func(r, c int) bool {
		switch cell := grid[r][c].(type) {
		case string:
			return cell == "#"
		case rune:
			return cell == Black
		}
		return false
	})
}

// IsValidCrossword takes a grid of N strings of N cells.
func IsValidCrossword(grid []string) (bool, error) {
	white, err := toWhiteStrings(grid)
	if err != nil {
		return false, err
	}
	return isValidCrosswordWhite(white), nil
}

// IsValidCrosswordRunes takes a grid of N rows of N runes.
func IsValidCrosswordRunes(grid [][]rune) (bool, error) {
	white, err := toWhiteRunes(grid)
	if err != nil {
		return false, err
	}
	return isValidCrosswordWhite(white), nil
}

// IsValidCrosswordAny takes cells of any type: only the string "#" or the rune '#' is black, so letters or numbers
// are white.
func IsValidCrosswordAny(grid [][]any) (bool, error) {
	white, err := toWhiteAny(grid)
	if err != nil {
		return false, err
	}
	return isValidCrosswordWhite(white), nil
}

// isValidCrosswordWhite: the grid is N strings of N cells; Black ('#') is a black square and anything else is a
// white one. The four rules become:
//  1. Across and down words: a white square's across word is the run of white squares around it in its row, its
//     down word the run in its column, and each must be 3 or more squares long. A run of 1 is not a word (the
//     square would lack an across or a down word entirely) and a run of 2 is a word that is too short. So every
//     white square must sit in a horizontal run AND a vertical run of length at least 3, which covers the first
//     two rules together.
//  2. Connectivity: a flood fill from any white square must reach all the white squares (moving up, down, left,
//     right).
//  3. Rotational symmetry: cell (r, c) and cell (N-1-r, N-1-c) have the same colour, a 180 degree turn.
//
// A grid that is not square returns an error. An empty grid has no squares to violate any rule and is valid; an
// all-black grid has no white squares and is valid too (there is nothing to connect or fill).
//
// Time Complexity: O(N^2)
// Space Complexity: O(N^2)
func isValidCrosswordWhite(white [][]bool) bool {
	n := len(white)

	for r := 0; r < n; r++ { // rule 4: 180 degree symmetry
		for c := 0; c < n; c++ {
			if white[r][c] != white[n-1-r][n-1-c] {
				return false
			}
		}
	}

	across := make([][]int, n) // length of the run each cell belongs to
	down := make([][]int, n)
	for i := 0; i < n; i++ {
		across[i] = make([]int, n)
		down[i] = make([]int, n)
	}
	for r := 0; r < n; r++ {
		c := 0
		for c < n {
			if !white[r][c] {
				c++
				continue
			}
			end := c
			for end < n && white[r][end] {
				end++
			}
			for k := c; k < end; k++ {
				across[r][k] = end - c
			}
			c = end
		}
	}
	for c := 0; c < n; c++ {
		r := 0
		for r < n {
			if !white[r][c] {
				r++
				continue
			}
			end := r
			for end < n && white[end][c] {
				end++
			}
			for k := r; k < end; k++ {
				down[k][c] = end - r
			}
			r = end
		}
	}
	whiteCount := 0
	first := -1
	for r := 0; r < n; r++ {
		for c := 0; c < n; c++ {
			if white[r][c] {
				if across[r][c] < 3 || down[r][c] < 3 { // rules 1 and 2
					return false
				}
				if first < 0 {
					first = r*n + c
				}
				whiteCount++
			}
		}
	}

	if whiteCount > 0 { // rule 3: connected
		seen := make([][]bool, n)
		for i := range seen {
			seen[i] = make([]bool, n)
		}
		seen[first/n][first%n] = true
		queue := [][2]int{{first / n, first % n}}
		reached := 1
		steps := [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
		for head := 0; head < len(queue); head++ {
			cell := queue[head]
			for _, step := range steps {
				nr, nc := cell[0]+step[0], cell[1]+step[1]
				if nr >= 0 && nr < n && nc >= 0 && nc < n && white[nr][nc] && !seen[nr][nc] {
					seen[nr][nc] = true
					reached++
					queue = append(queue, [2]int{nr, nc})
				}
			}
		}
		if reached != whiteCount {
			return false
		}
	}
	return true
}

// IsValidCrosswordByWords takes a grid of N strings of N cells.
func IsValidCrosswordByWords(grid []string) (bool, error) {
	white, err := toWhiteStrings(grid)
	if err != nil {
		return false, err
	}
	return isValidCrosswordByWordsWhite(white), nil
}

// IsValidCrosswordByWordsRunes takes a grid of N rows of N runes.
func IsValidCrosswordByWordsRunes(grid [][]rune) (bool, error) {
	white, err := toWhiteRunes(grid)
	if err != nil {
		return false, err
	}
	return isValidCrosswordByWordsWhite(white), nil
}

func sameSet(a, b map[int]bool) bool {
	if len(a) != len(b) {
		return false
	}
	for k := range a {
		if !b[k] {
			return false
		}
	}
	return true
}

// isValidCrosswordByWordsWhite is an independent oracle: extract the actual words (maximal runs of white squares,
// found by splitting each row and column string on black squares), and check the rules on those words and on the
// cells.
func isValidCrosswordByWordsWhite(whiteCells [][]bool) bool {
	n := len(whiteCells)
	rows := make([]string, n)
	cols := make([]string, n)
	for r := 0; r < n; r++ {
		var sb strings.Builder
		for c := 0; c < n; c++ {
			if whiteCells[r][c] {
				sb.WriteByte('.')
			} else {
				sb.WriteByte(Black)
			}
		}
		rows[r] = sb.String()
	}
	for c := 0; c < n; c++ {
		var sb strings.Builder
		for r := 0; r < n; r++ {
			sb.WriteByte(rows[r][c])
		}
		cols[c] = sb.String()
	}

	across := slots(rows)
	down := slots(cols)
	for _, list := range [][][3]int{across, down} {
		for _, slot := range list {
			if slot[2] < 3 {
				return false
			}
		}
	}
	coveredAcross := map[int]bool{}
	for _, slot := range across {
		for c := slot[1]; c < slot[1]+slot[2]; c++ {
			coveredAcross[slot[0]*n+c] = true
		}
	}
	coveredDown := map[int]bool{}
	for _, slot := range down {
		for r := slot[1]; r < slot[1]+slot[2]; r++ {
			coveredDown[r*n+slot[0]] = true
		}
	}
	white := map[int]bool{}
	firstWhite := -1
	for r := 0; r < n; r++ {
		for c := 0; c < n; c++ {
			if rows[r][c] == '.' {
				white[r*n+c] = true
				if firstWhite < 0 {
					firstWhite = r*n + c
				}
			}
		}
	}
	if !sameSet(white, coveredAcross) || !sameSet(white, coveredDown) {
		return false
	}
	for r := 0; r < n; r++ {
		for c := 0; c < n; c++ {
			if (rows[r][c] == '.') != (rows[n-1-r][n-1-c] == '.') {
				return false
			}
		}
	}
	if len(white) > 0 { // connectivity by repeatedly growing a region
		region := map[int]bool{firstWhite: true}
		grew := true
		for grew {
			grew = false
			snapshot := make([]int, 0, len(region))
			for cell := range region {
				snapshot = append(snapshot, cell)
			}
			for _, cell := range snapshot {
				r, c := cell/n, cell%n
				neighbours := [][2]int{{r + 1, c}, {r - 1, c}, {r, c + 1}, {r, c - 1}}
				for _, nb := range neighbours {
					if nb[0] < 0 || nb[0] >= n || nb[1] < 0 || nb[1] >= n {
						continue
					}
					code := nb[0]*n + nb[1]
					if white[code] && !region[code] {
						region[code] = true
						grew = true
					}
				}
			}
		}
		if !sameSet(region, white) {
			return false
		}
	}
	return true
}

// slots: each slot is {lineIndex, startPosition, length}: a maximal run of non-black characters in a line.
func slots(lines []string) [][3]int {
	var found [][3]int
	for index, line := range lines {
		position := 0
		for _, piece := range strings.Split(line, string(rune(Black))) {
			if piece != "" {
				found = append(found, [3]int{index, position, len(piece)})
			}
			position += len(piece) + 1
		}
	}
	return found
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

func repeat(row string, times int) []string {
	grid := make([]string, times)
	for i := range grid {
		grid[i] = row
	}
	return grid
}

func main() {
	testCases := []struct {
		description string
		grid        []string
		expected    bool
	}{
		{"empty grid", []string{}, true},
		{"a single black square", []string{"#"}, true},
		{"a single white square (a word of length 1)", []string{"."}, false},
		{"3 x 3 all white", []string{"...", "...", "..."}, true},
		{"5 x 5 all white", repeat(".....", 5), true},
		{"2 x 2 all white (words of length 2)", []string{"..", ".."}, false},
		{"5 x 5 with a black centre: runs of length 2", []string{".....", ".....", "..#..", ".....", "....."}, false},
		{"5 x 5 with all four corners black: symmetric, every run has 3 squares",
			[]string{"#...#", ".....", ".....", ".....", "#...#"}, true},
		{"a symmetric 7 x 7 pattern with black squares",
			[]string{"...#...", ".......", ".......", "##...##", ".......", ".......", "...#..."}, true},
		{"a white square isolated in a black wall has runs of length 1",
			[]string{"...#...", "...#...", "...#...", "###.###", "...#...", "...#...", "...#..."}, false},
		{"not symmetric", []string{"#....", ".....", ".....", ".....", "....."}, false},
		{"four 3 x 3 blocks cut apart by a black cross: symmetric, all runs are 3 long, but not connected",
			[]string{"...#...", "...#...", "...#...", "#######", "...#...", "...#...", "...#..."}, false},
		{"all black 3 x 3", []string{"###", "###", "###"}, true},
		{"a column of black squares making two 3-wide blocks, 7 x 7 split", repeat(".#.#.#.", 7), false},
	}
	number := 0
	for _, tc := range testCases {
		number++
		result, _ := IsValidCrossword(tc.grid)
		oracle, _ := IsValidCrosswordByWords(tc.grid)
		check(number, result == tc.expected && oracle == tc.expected,
			fmt.Sprintf("%s | Expected: %v, Got: %v, word-extraction oracle: %v", tc.description, tc.expected, result, oracle))
	}

	number++
	var errs []string
	for _, bad := range [][]string{{"...", ".."}, {"....", "....", "...."}} {
		if _, err := IsValidCrossword(bad); err == nil {
			errs = append(errs, fmt.Sprint(bad))
		}
	}
	check(number, len(errs) == 0, "non-square grids return an error")

	number++
	letters := [][]any{{"a", "b", "c"}, {"d", "e", "f"}, {"g", "h", "i"}}
	numbers := [][]any{{0, 0, 0}, {0, 0, 0}, {0, 0, 0}}
	okLetters, _ := IsValidCrosswordAny(letters)
	okNumbers, _ := IsValidCrosswordAny(numbers)
	check(number, okLetters && okNumbers, "any non-'#' cell is white, so letters or numbers work too")

	number++
	rng := rand.New(rand.NewSource(157))
	var bad []string
	validCount, invalidCount := 0, 0
	for round := 0; round < 4000; round++ {
		n := 1 + rng.Intn(8)
		grid := make([][]rune, n)
		for r := 0; r < n; r++ {
			grid[r] = make([]rune, n)
			for c := 0; c < n; c++ {
				if rng.Float64() < 0.15 {
					grid[r][c] = Black
				} else {
					grid[r][c] = '.'
				}
			}
		}
		if rng.Float64() < 0.8 { // make it symmetric most of the time
			for r := 0; r < n; r++ {
				for c := 0; c < n; c++ {
					grid[n-1-r][n-1-c] = grid[r][c]
				}
			}
		}
		result, _ := IsValidCrosswordRunes(grid)
		if result {
			validCount++
		} else {
			invalidCount++
		}
		oracle, _ := IsValidCrosswordByWordsRunes(grid)
		if result != oracle {
			rows := make([]string, 0, n)
			for _, row := range grid {
				rows = append(rows, string(row))
			}
			bad = append(bad, fmt.Sprint(rows))
		}
	}
	badText := "[]"
	if len(bad) > 0 {
		badText = "[" + bad[0] + "]"
	}
	ok := len(bad) == 0 && validCount > 100 && invalidCount > 100
	check(number, ok, fmt.Sprintf("4000 seeded random grids match the word-extraction oracle (%d valid, %d invalid) | Bad: %s",
		validCount, invalidCount, badText))

	if failures > 0 {
		os.Exit(1)
	}
}
