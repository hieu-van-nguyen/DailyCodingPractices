//go:build ignore

// This problem was asked by Slack.
//
// You are given an N by M matrix of 0s and 1s. Starting from the top left
// corner, how many ways are there to reach the bottom right corner?
//
// You can only move right and down. 0 represents an empty space while 1
// represents a wall you cannot walk through.
//
// For example, given the following matrix:
//
// [[0, 0, 1],
//  [0, 0, 1],
//  [1, 0, 0]]
//
// Return two, as there are only two ways to get to the bottom right:
//
// - Right, down, down, right
// - Down, right, down, right
//
// The top left corner and bottom right corner will always be 0
//
// (See UniquePaths.java for the version with no walls.)

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"reflect"
	"strings"
)

// errOverflow is returned when a path count exceeds the int64 range (Java: ArithmeticException).
var errOverflow = errors.New("long overflow")

// addExact adds two non-negative int64 values, reporting overflow like Math.addExact.
func addExact(a, b int64) (int64, error) {
	sum := a + b
	if (a^sum)&(b^sum) < 0 {
		return 0, errOverflow
	}
	return sum, nil
}

// CountPaths: ways[r][c] = ways to reach (r, c): a wall has 0 ways, otherwise it is the sum of the ways to reach
// the cell above and the cell to the left. A single rolling row suffices since each row depends only on the
// previous one. The start and end are guaranteed open by the prompt, but a wall on the start is handled anyway (0
// paths). Only the value 1 is a wall (as in the Python); the grid is not modified. Counts use addExact, so a
// result beyond the int64 range returns an error.
//
// Time Complexity: O(rows * cols)
// Space Complexity: O(cols)
func CountPaths(grid [][]int) (int64, error) {
	if len(grid) == 0 || len(grid[0]) == 0 {
		return 0, nil
	}

	cols := len(grid[0])
	ways := make([]int64, cols)
	if grid[0][0] == 0 {
		ways[0] = 1
	}

	for _, row := range grid {
		for c := 0; c < cols; c++ {
			if row[c] == 1 {
				ways[c] = 0
			} else if c > 0 {
				sum, err := addExact(ways[c], ways[c-1])
				if err != nil {
					return 0, err
				}
				ways[c] = sum
			}
		}
	}
	return ways[cols-1], nil
}

// CountPathsTable is an independent oracle (not in the Python): the full 2-D table instead of one rolling row.
func CountPathsTable(grid [][]int) int64 {
	if len(grid) == 0 || len(grid[0]) == 0 {
		return 0
	}
	rows := len(grid)
	cols := len(grid[0])
	ways := make([][]int64, rows)
	for r := range ways {
		ways[r] = make([]int64, cols)
	}
	for r := 0; r < rows; r++ {
		for c := 0; c < cols; c++ {
			if grid[r][c] == 1 {
				continue
			}
			if r == 0 && c == 0 {
				ways[r][c] = 1
			} else {
				var up, left int64
				if r > 0 {
					up = ways[r-1][c]
				}
				if c > 0 {
					left = ways[r][c-1]
				}
				ways[r][c] = up + left
			}
		}
	}
	return ways[rows-1][cols-1]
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

// deepToString mirrors Java's Arrays.deepToString for an int matrix.
func deepToString(grid [][]int) string {
	rows := make([]string, len(grid))
	for i, row := range grid {
		cells := make([]string, len(row))
		for j, v := range row {
			cells[j] = fmt.Sprint(v)
		}
		rows[i] = "[" + strings.Join(cells, ", ") + "]"
	}
	return "[" + strings.Join(rows, ", ") + "]"
}

func main() {
	grids := [][][]int{
		{{0, 0, 1}, {0, 0, 1}, {1, 0, 0}},
		{{0}},
		{{0, 0}, {0, 0}},
		{{0, 1}, {1, 0}},                  // walled off
		{{0, 0, 0}, {0, 1, 0}, {0, 0, 0}}, // wall in the middle
		{{0, 0, 0, 0}},                    // single row
		{{0}, {0}, {0}},                   // single column
		{{0, 0, 0}, {0, 0, 0}, {0, 0, 0}}, // no walls: C(4, 2)
		// Hand count: (1,1) is reachable 1 way, (1,2) 1 way, (2,1) 1 way,
		// so (2,2) = (2,1) + (1,2) = 2.
		{{0, 1, 0}, {0, 0, 0}, {1, 0, 0}},
		{},
	}
	expecteds := []int64{2, 1, 2, 0, 2, 1, 1, 6, 2, 0}
	number := 0
	for i := range grids {
		number++
		snapshot := make([][]int, len(grids[i]))
		for r := range snapshot {
			snapshot[r] = append([]int(nil), grids[i][r]...)
		}
		result, err := CountPaths(grids[i])
		ok := err == nil && result == expecteds[i] && reflect.DeepEqual(grids[i], snapshot)
		check(number, ok, fmt.Sprintf("grid=%s | Expected: %d, Got: %d", deepToString(grids[i]), expecteds[i], result))
	}

	// Extra: random grids against the full-table oracle.
	number++
	rng := rand.New(rand.NewSource(808))
	var bad []string
	reachable := 0
	for round := 0; round < 1000; round++ {
		rows := 1 + rng.Intn(7)
		cols := 1 + rng.Intn(7)
		grid := make([][]int, rows)
		for r := range grid {
			grid[r] = make([]int, cols)
		}
		for _, row := range grid {
			for c := range row {
				if rng.Intn(5) == 0 {
					row[c] = 1
				}
			}
		}
		grid[0][0] = 0
		grid[len(grid)-1][len(grid[0])-1] = 0
		result, err := CountPaths(grid)
		if err != nil {
			bad = append(bad, deepToString(grid))
			continue
		}
		if result > 0 {
			reachable++
		}
		if result != CountPathsTable(grid) {
			bad = append(bad, deepToString(grid))
		}
	}
	firstBad := bad
	if len(firstBad) > 1 {
		firstBad = firstBad[:1]
	}
	check(number, len(bad) == 0 && reachable > 300,
		fmt.Sprintf("1000 seeded random grids match the full-table oracle (%d reachable) | Bad: [%s]",
			reachable, strings.Join(firstBad, ", ")))

	if failures > 0 {
		os.Exit(1)
	}
}
