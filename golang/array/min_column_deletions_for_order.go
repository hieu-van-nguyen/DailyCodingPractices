//go:build ignore

// This problem was asked by Google.
//
// You are given an N by M 2D matrix of lowercase letters. Determine the
// minimum number of columns that can be removed to ensure that each row is
// ordered from top to bottom lexicographically. That is, the letter at
// each column is lexicographically later as you go down each row. It does
// not matter whether each row itself is ordered lexicographically.
//
// For example, given the following table:
//
// cba
// daf
// ghi
//
// This is not ordered because of the a in the center. We can remove the
// second column to make it ordered:
//
// ca
// df
// gi
//
// So your function should return 1, since we only needed to remove 1
// column.
//
// As another example, given the following table:
//
// abcdef
//
// Your function should return 0, since the rows are already ordered
// (there's only one row).
//
// As another example, given the following table:
//
// zyx
// wvu
// tsr
//
// Your function should return 3, since we would need to remove all the
// columns to order it.

package main

import (
	"fmt"
	"os"
)

// MinColumnDeletions returns the minimum number of columns to remove so every column reads in order.
//
// Each column is independent: a column survives only if, reading it top to bottom, every consecutive pair of
// rows is non-decreasing (rows[r][col] <= rows[r+1][col]). Any column that violates this at even one row
// boundary must be removed. (This is a per-column check, not a whole-row lexicographic comparison -- the
// given examples' first two rows can already compare as sorted strings while an individual column still
// goes backwards.)
//
// The matrix is given as a slice of equal-length ASCII strings (one per row). Zero or one row needs no
// deletions. Rows shorter than the first row cause an index-out-of-range panic, as the Python version
// raises an IndexError.
//
// Time Complexity: O(rows * cols)
// Space Complexity: O(1)
func MinColumnDeletions(rows []string) int {
	if len(rows) <= 1 {
		return 0
	}

	numCols := len(rows[0])
	removals := 0

	for col := 0; col < numCols; col++ {
		for r := 0; r < len(rows)-1; r++ {
			if rows[r][col] > rows[r+1][col] {
				removals++
				break
			}
		}
	}

	return removals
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
	inputs := [][]string{
		{"cba", "daf", "ghi"},
		{"abcdef"},
		{"zyx", "wvu", "tsr"},
		{"ab", "cd", "ef"}, // already fully ordered
		{},
	}
	expected := []int{1, 0, 3, 0, 0}

	for i := range inputs {
		result := MinColumnDeletions(inputs[i])
		check(i+1, result == expected[i],
			fmt.Sprintf("rows=%v | Expected: %d, Got: %d", inputs[i], expected[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
