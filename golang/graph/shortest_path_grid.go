//go:build ignore

// This problem was asked by Google.
//
// You are given an M by N matrix consisting of booleans that represents a
// board. Each True boolean represents a wall. Each False boolean represents
// a tile you can walk on.
//
// Given this matrix, a start coordinate, and an end coordinate, return the
// minimum number of steps required to reach the end coordinate from the
// start. If there is no possible path, then return nil. You can move up,
// left, down, and right. You cannot move through walls. You cannot wrap
// around the edges of the board.
//
// For example, given the following board:
//
// [[f, f, f, f],
//  [t, t, f, t],
//  [f, f, f, f],
//  [f, f, f, f]]
//
// and start = (3, 0) (bottom left) and end = (0, 0) (top left), the minimum
// number of steps required to reach the end is 7, since we would need to go
// through (1, 2) because there is a wall everywhere else on the second row.
//
// (Go: the board is a [][]bool where true is a wall; coordinates are []int{row, col};
// "return nil" is found=false.)

package main

import (
	"errors"
	"fmt"
	"os"
)

var moves = [][2]int{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}

// ShortestPath is a plain BFS over the grid graph: every edge (move to an adjacent, in-bounds, non-wall tile)
// has weight 1, so the first time BFS reaches end it has done so in the fewest possible steps.
//
// Coordinates are {row, col}, matching the board's own indexing. Returns found=false when there is no path,
// the board is empty, a coordinate is out of bounds, or the start or end is a wall. A coordinate that is not
// a pair returns an error.
//
// Time Complexity: O(M * N)
// Space Complexity: O(M * N)
func ShortestPath(board [][]bool, start, end []int) (steps int, found bool, err error) {
	if len(start) != 2 || len(end) != 2 {
		return 0, false, errors.New("coordinates must be {row, col}")
	}
	if len(board) == 0 || len(board[0]) == 0 {
		return 0, false, nil
	}

	rows := len(board)
	cols := len(board[0])
	sr, sc := start[0], start[1]
	er, ec := end[0], end[1]

	if !inBounds(rows, cols, sr, sc) || !inBounds(rows, cols, er, ec) {
		return 0, false, nil
	}
	if board[sr][sc] || board[er][ec] {
		return 0, false, nil
	}
	if sr == er && sc == ec {
		return 0, true, nil
	}

	visited := make([][]bool, rows)
	for i := range visited {
		visited[i] = make([]bool, cols)
	}
	visited[sr][sc] = true
	queue := [][3]int{{sr, sc, 0}}

	for head := 0; head < len(queue); head++ {
		current := queue[head]
		for _, move := range moves {
			nr := current[0] + move[0]
			nc := current[1] + move[1]
			if inBounds(rows, cols, nr, nc) && !visited[nr][nc] && !board[nr][nc] {
				if nr == er && nc == ec {
					return current[2] + 1, true, nil
				}
				visited[nr][nc] = true
				queue = append(queue, [3]int{nr, nc, current[2] + 1})
			}
		}
	}
	return 0, false, nil
}

func inBounds(rows, cols, r, c int) bool {
	return 0 <= r && r < rows && 0 <= c && c < cols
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

func main() {
	f := false
	t := true

	board := [][]bool{
		{f, f, f, f},
		{t, t, f, t},
		{f, f, f, f},
		{f, f, f, f},
	}

	boards := [][][]bool{board, board, {{f}}, {{f, t}, {t, f}}, board}
	starts := [][]int{{3, 0}, {0, 0}, {0, 0}, {0, 0}, {3, 0}}
	ends := [][]int{{0, 0}, {0, 0}, {0, 0}, {1, 1}, {0, 3}}
	// A negative expected value means null (no path).
	expecteds := []int{7, 0, 0, -1, 6}
	notes := []string{"", "  start == end", "  single tile", "  fully blocked, no path exists",
		"  detour around the row-1 wall, then along row 0"}

	number := 0
	for i := range boards {
		number++
		steps, found, err := ShortestPath(boards[i], starts[i], ends[i])
		ok := err == nil
		var got, want any = steps, expecteds[i]
		if !found {
			got = "null"
			ok = ok && expecteds[i] < 0
		} else {
			ok = ok && steps == expecteds[i]
		}
		if expecteds[i] < 0 {
			want = "null"
		}
		check(number, ok, fmt.Sprintf("start=%v, end=%v | Expected: %v, Got: %v%s", starts[i], ends[i], want, got, notes[i]))
	}

	// Extras for the validation paths the Python code also has.
	number++
	_, f1, _ := ShortestPath([][]bool{}, []int{0, 0}, []int{0, 0})
	_, f2, _ := ShortestPath(board, []int{-1, 0}, []int{0, 0})
	_, f3, _ := ShortestPath(board, []int{0, 0}, []int{4, 0})
	_, f4, _ := ShortestPath(board, []int{1, 0}, []int{0, 0})
	_, f5, _ := ShortestPath(board, []int{0, 0}, []int{1, 1})
	check(number, !f1 && !f2 && !f3 && !f4 && !f5,
		"empty board, out-of-bounds coordinates and wall start/end all give null")

	number++
	open := make([][]bool, 500)
	for i := range open {
		open[i] = make([]bool, 500)
	}
	far, found, _ := ShortestPath(open, []int{0, 0}, []int{499, 499})
	check(number, found && far == 998, fmt.Sprintf("a 500 x 500 open board needs 998 steps corner to corner | Got: %d", far))

	if failures > 0 {
		os.Exit(1)
	}
}
