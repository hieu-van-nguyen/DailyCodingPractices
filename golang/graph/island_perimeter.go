//go:build ignore

// This problem was asked by Google.
//
// You are given a 2D matrix of 1s and 0s where 1 represents land and 0 represents water.
//
// Grid cells are connected horizontally orvertically (not diagonally). The grid is completely surrounded by water, and there is exactly one island (i.e., one or more connected land cells).
//
// An island is a group is cells connected horizontally or vertically, but not diagonally. There is guaranteed to be exactly one island in this grid, and the island doesn't have water inside that isn't connected to the water around the island. Each cell has a side length of 1.
//
// Determine the perimeter of this island.
//
// For example, given the following matrix:
//
// {{0, 1, 1, 0},
//  {1, 1, 1, 0},
//  {0, 1, 1, 0},
//  {0, 0, 1, 0}}
//
// Return 14

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// IslandPerimeter: every land cell contributes 4 sides, and every pair of land
// cells that share a side hides 2 of them (one from each cell). So
// perimeter = 4 * landCells - 2 * adjacentLandPairs. Only the right and the
// lower neighbour of each cell are checked, so each pair is counted once. No
// search is needed because the prompt promises a single island with no enclosed
// lakes (water inside an island would be counted as perimeter too, since it also
// borders land).
//
// The grid must be a rectangle of 0s and 1s, otherwise an error is returned.
//
// Time Complexity: O(rows * cols)
// Space Complexity: O(1)
func IslandPerimeter(grid [][]int) (int64, error) {
	if err := validate(grid); err != nil {
		return 0, err
	}
	var land, pairs int64
	for r, row := range grid {
		for c, cell := range row {
			if cell != 0 {
				land++
				if c+1 < len(row) && row[c+1] != 0 {
					pairs++
				}
				if r+1 < len(grid) && grid[r+1][c] != 0 {
					pairs++
				}
			}
		}
	}
	return 4*land - 2*pairs, nil
}

func validate(grid [][]int) error {
	for _, row := range grid {
		if len(row) != len(grid[0]) {
			return errors.New("grid must be a rectangular array of rows")
		}
	}
	for _, row := range grid {
		for _, cell := range row {
			if cell != 0 && cell != 1 {
				return errors.New("grid cells must be 0 or 1")
			}
		}
	}
	return nil
}

// IslandPerimeterByEdges is an independent oracle: draw every land cell's four
// unit edges and cancel the ones drawn twice (shared by two cells); what remains
// is the boundary.
func IslandPerimeterByEdges(grid [][]int) int64 {
	edges := map[int64]struct{}{}
	for r := range grid {
		for c := range grid[r] {
			if grid[r][c] != 0 {
				drawn := []int64{edge(0, r, c), edge(0, r+1, c), edge(1, r, c), edge(1, r, c+1)}
				for _, e := range drawn {
					if _, twice := edges[e]; twice {
						delete(edges, e) // symmetric difference: drawn twice cancels out
					} else {
						edges[e] = struct{}{}
					}
				}
			}
		}
	}
	return int64(len(edges))
}

func edge(kind, r, c int) int64 {
	return ((int64(kind)*1_000_003+int64(r))*1_000_003 + int64(c))
}

// deepToString formats like Java's Arrays.deepToString for an int matrix.
func deepToString(grid [][]int) string {
	rows := make([]string, len(grid))
	for i, row := range grid {
		cells := make([]string, len(row))
		for j, cell := range row {
			cells[j] = fmt.Sprint(cell)
		}
		rows[i] = "[" + strings.Join(cells, ", ") + "]"
	}
	return "[" + strings.Join(rows, ", ") + "]"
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
	grid := [][]int{{0, 1, 1, 0}, {1, 1, 1, 0}, {0, 1, 1, 0}, {0, 0, 1, 0}}
	result, _ := IslandPerimeter(grid)
	check(1, result == 14, fmt.Sprintf("prompt example | Expected: 14, Got: %d", result))

	grids := [][][]int{{{1}}, {{1, 1}}, {{1}, {1}}, {{1, 1}, {1, 1}}, {{0, 1, 0}, {1, 1, 1}, {0, 1, 0}},
		{{1, 1, 1}}, {{1, 0, 1}}, {{0}}, {}, {{1, 1, 1}, {1, 0, 1}, {1, 1, 1}}}
	expecteds := []int64{4, 6, 6, 8, 12, 8, 8, 0, 0, 16}
	testNumber := 1
	for i := range grids {
		testNumber++
		result, _ = IslandPerimeter(grids[i])
		check(testNumber, result == expecteds[i] && expecteds[i] == IslandPerimeterByEdges(grids[i]),
			fmt.Sprintf("%s | Expected: %d, Got: %d", deepToString(grids[i]), expecteds[i], result))
	}

	testNumber++
	// Python also feeds booleans, strings and non-lists; in Go the nearest bad inputs are ragged rows,
	// out-of-range cell values and nil/empty rows. A nil grid cannot be told apart from an empty grid in Go
	// (both are a valid zero-row grid), so the Java "null grid" case becomes an empty first row.
	accepted := []string{}
	badGrids := [][][]int{{{1, 0}, {1}}, {{2}}, {{-1}}, {{1, 0}, nil}, {{}, {1}}, {{0, 1}, {1, 0, 1}}}
	badNames := []string{"ragged", "cell 2", "cell -1", "nil row", "empty first row", "ragged wider row"}
	for i := range badGrids {
		if _, err := IslandPerimeter(badGrids[i]); err == nil {
			accepted = append(accepted, badNames[i])
		}
	}
	check(testNumber, len(accepted) == 0,
		"ragged grids, other cell values and nil/empty rows return an error | Accepted: ["+strings.Join(accepted, ", ")+"]")

	testNumber++
	rng := rand.New(rand.NewSource(192))
	bad := 0
	for round := 0; round < 1000; round++ {
		rows := 1 + rng.Intn(8)
		cols := 1 + rng.Intn(8)
		g := make([][]int, rows)
		for r := range g {
			g[r] = make([]int, cols)
			for c := 0; c < cols; c++ {
				g[r][c] = rng.Intn(2)
			}
		}
		p, _ := IslandPerimeter(g)
		if p != IslandPerimeterByEdges(g) {
			bad++
		}
	}
	check(testNumber, bad == 0, fmt.Sprintf("1000 seeded random grids equal the edge-cancelling method (also for several "+
		"islands, where it is the total boundary) | Bad: %d", bad))

	testNumber++
	n := 1000
	block := make([][]int, n)
	for r := range block {
		block[r] = make([]int, n)
		for c := range block[r] {
			block[r][c] = 1
		}
	}
	p, _ := IslandPerimeter(block)
	check(testNumber, p == 4*int64(n),
		fmt.Sprintf("a %d x %d block of land in a single pass: perimeter %d", n, n, 4*n))

	if failures > 0 {
		os.Exit(1)
	}
}
