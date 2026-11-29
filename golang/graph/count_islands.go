//go:build ignore

// This problem was asked by Amazon.
//
// Given a matrix of 1s and 0s, return the number of "islands" in the
// matrix. A 1 represents land and 0 represents water, so an island is a
// group of 1s that are neighboring whose perimeter is surrounded by water.
//
// For example, this matrix has 4 islands.
//
// 1 0 0 0 0
// 0 0 1 1 0
// 0 1 1 0 0
// 0 0 0 0 0
// 1 1 0 0 1
// 1 1 0 0 1

package main

import (
	"fmt"
	"os"
	"reflect"
)

// CountIslands is a flood-fill: scan every cell, and whenever an unvisited land cell is found, DFS outward (with
// an explicit stack, so huge islands cannot overflow the call stack) through its 4-directionally connected land
// neighbors, marking all of them visited as one island, then bump the island count. Visited state is tracked in
// a separate array rather than mutating the input grid, since the caller's matrix shouldn't be silently
// destroyed as a side effect (and a second call on the same fixture must still return the correct count). Only
// cells equal to 1 are land. A nil or empty grid has no islands.
//
// Time Complexity: O(rows * cols)
// Space Complexity: O(rows * cols), for the visited array
func CountIslands(grid [][]int) int {
	if len(grid) == 0 || len(grid[0]) == 0 {
		return 0
	}

	rows := len(grid)
	cols := len(grid[0])
	visited := make([][]bool, rows)
	for r := range visited {
		visited[r] = make([]bool, cols)
	}
	directions := [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
	islands := 0

	for r := 0; r < rows; r++ {
		for c := 0; c < cols; c++ {
			if grid[r][c] == 1 && !visited[r][c] {
				stack := [][2]int{{r, c}}
				visited[r][c] = true
				for len(stack) > 0 {
					cell := stack[len(stack)-1]
					stack = stack[:len(stack)-1]
					for _, d := range directions {
						nr := cell[0] + d[0]
						nc := cell[1] + d[1]
						if nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] == 1 && !visited[nr][nc] {
							visited[nr][nc] = true
							stack = append(stack, [2]int{nr, nc})
						}
					}
				}
				islands++
			}
		}
	}
	return islands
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
	grid := [][]int{
		{1, 0, 0, 0, 0},
		{0, 0, 1, 1, 0},
		{0, 1, 1, 0, 0},
		{0, 0, 0, 0, 0},
		{1, 1, 0, 0, 1},
		{1, 1, 0, 0, 1},
	}

	result1 := CountIslands(grid)
	check(1, result1 == 4, fmt.Sprintf("Prompt example | Expected: 4, Got: %d", result1))

	result1Again := CountIslands(grid)
	check(2, result1Again == 4, fmt.Sprintf("Re-run on same grid object | Expected: 4, Got: %d", result1Again))

	check(3, CountIslands([][]int{}) == 0, "Empty grid | Expected: 0")
	check(4, CountIslands([][]int{{0, 0}, {0, 0}}) == 0, "All water | Expected: 0")
	check(5, CountIslands([][]int{{1, 1}, {1, 1}}) == 1, "All land (one island) | Expected: 1")

	// Extra checks.
	check(6, CountIslands(nil) == 0 && CountIslands([][]int{{}}) == 0, "nil grid and a grid of empty rows | Expected: 0")
	check(7, CountIslands([][]int{{1, 0}, {0, 1}}) == 2, "diagonal neighbours are separate islands | Expected: 2")
	cp := make([][]int, len(grid))
	for i := range grid {
		cp[i] = append([]int(nil), grid[i]...)
	}
	check(8, reflect.DeepEqual(cp, grid), "the input grid is not modified by the search")
	snake := make([][]int, 1001)
	for r := range snake {
		snake[r] = make([]int, 1001)
		for c := range snake[r] {
			snake[r][c] = 1
		}
	}
	check(9, CountIslands(snake) == 1, "a 1001 x 1001 block of land is one island (no recursion depth problems)")
	checker := make([][]int, 200)
	for r := 0; r < 200; r++ {
		checker[r] = make([]int, 200)
		for c := 0; c < 200; c++ {
			if (r+c)%2 == 0 {
				checker[r][c] = 1
			}
		}
	}
	check(10, CountIslands(checker) == 20000, "a 200 x 200 checkerboard has 20000 one-cell islands")

	if failures > 0 {
		os.Exit(1)
	}
}
