//go:build ignore

// This problem was asked by Microsoft.
//
// You have an N by N board. Write a function that, given N, returns the
// number of possible arrangements of the board where N queens can be placed
// on the board without threatening each other, i.e. no two queens share the
// same row, column, or diagonal.

package main

import (
	"fmt"
	"os"
)

// CountNQueens backtracks, placing one queen per row. Since no two queens can
// share a row by construction, only columns and the two diagonal directions
// need to be tracked; a queen at (row, col) lies on the diagonal (row - col)
// and anti-diagonal (row + col), so a boolean flag slice for each gives O(1)
// conflict checks. Returns 0 when n <= 0.
//
// Time Complexity: O(n!) worst case (bounded further by pruning)
// Space Complexity: O(n) for the tracking slices and recursion stack
func CountNQueens(n int) int64 {
	if n <= 0 {
		return 0
	}
	columns := make([]bool, n)
	diagonals := make([]bool, 2*n-1)
	antiDiagonals := make([]bool, 2*n-1)
	return queensBacktrack(0, n, columns, diagonals, antiDiagonals)
}

func queensBacktrack(row, n int, columns, diagonals, antiDiagonals []bool) int64 {
	if row == n {
		return 1
	}
	var count int64
	for col := 0; col < n; col++ {
		diag := row - col + n - 1 // shifted so the index is non-negative
		antiDiag := row + col
		if columns[col] || diagonals[diag] || antiDiagonals[antiDiag] {
			continue
		}
		columns[col] = true
		diagonals[diag] = true
		antiDiagonals[antiDiag] = true

		count += queensBacktrack(row+1, n, columns, diagonals, antiDiagonals)

		columns[col] = false
		diagonals[diag] = false
		antiDiagonals[antiDiag] = false
	}
	return count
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
	cases := [][2]int{{1, 1}, {2, 0}, {3, 0}, {4, 2}, {5, 10}, {8, 92}}
	for i, c := range cases {
		n := c[0]
		expected := int64(c[1])
		result := CountNQueens(n)
		check(i+1, result == expected, fmt.Sprintf("n=%d | Expected: %d, Got: %d", n, expected, result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
