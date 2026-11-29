//go:build ignore

// This problem was asked by Google.
//
// A knight's tour is a sequence of moves by a knight on a chessboard such
// that all squares are visited once.
//
// Given N, write a function to return the number of knight's tours on an N
// by N chessboard.

package main

import (
	"fmt"
	"os"
)

var knightMoves = [8][2]int{
	{2, 1}, {2, -1}, {-2, 1}, {-2, -1},
	{1, 2}, {1, -2}, {-1, 2}, {-1, -2},
}

// CountKnightsTours backtracks: from every possible starting square, do a DFS
// trying each of the 8 knight moves, marking squares visited, and counting a
// complete tour whenever all n*n squares have been visited exactly once. A
// single square (n=1) is defined as having exactly one trivial tour (the
// starting square itself, with zero moves needed). Boards with n <= 0 have no
// squares and no tours (0).
//
// This is exponential in n*n and only tractable for small boards -- the
// original tests are kept to n <= 4, where the true answer is a
// fast-to-compute 0 (classical result: no open knight's tour exists on boards
// smaller than 5x5, other than the trivial 1x1 case).
//
// Time Complexity: O(8^(n*n)) worst case (heavily pruned by the visited-square
// and on-board checks in practice)
// Space Complexity: O(n^2) for the visited grid and recursion depth
func CountKnightsTours(n int) int64 {
	if n == 1 {
		return 1
	}
	if n <= 0 {
		return 0
	}
	visited := make([][]bool, n)
	for i := range visited {
		visited[i] = make([]bool, n)
	}
	var tours int64
	for startR := 0; startR < n; startR++ {
		for startC := 0; startC < n; startC++ {
			visited[startR][startC] = true
			tours += knightDFS(n, visited, startR, startC, 1)
			visited[startR][startC] = false
		}
	}
	return tours
}

func knightDFS(n int, visited [][]bool, r, c, visitedCount int) int64 {
	if visitedCount == n*n {
		return 1
	}
	var tours int64
	for _, move := range knightMoves {
		nr := r + move[0]
		nc := c + move[1]
		if nr >= 0 && nr < n && nc >= 0 && nc < n && !visited[nr][nc] {
			visited[nr][nc] = true
			tours += knightDFS(n, visited, nr, nc, visitedCount+1)
			visited[nr][nc] = false
		}
	}
	return tours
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
	testCases := [][2]int{
		{1, 1},    // single square: one trivial tour by convention
		{2, 0},    // knight can't move at all on a 2x2 board
		{3, 0},    // no open knight's tour exists on 3x3
		{4, 0},    // no open knight's tour exists on 4x4
		{5, 1728}, // extra (not in the Python suite): the first board that has tours, 1728 directed open tours
	}

	number := 0
	for _, testCase := range testCases {
		number++
		result := CountKnightsTours(testCase[0])
		check(number, result == int64(testCase[1]), fmt.Sprintf("CountKnightsTours(%d) | Expected: %d, Got: %d",
			testCase[0], testCase[1], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
