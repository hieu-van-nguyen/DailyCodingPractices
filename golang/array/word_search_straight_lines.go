//go:build ignore

// This problem was asked by Microsoft.
//
// Given a 2D matrix of characters and a target word, write a function that
// returns whether the word can be found in the matrix by going
// left-to-right, or up-to-down.
//
// For example, given the following matrix:
//
// [['F', 'A', 'C', 'I'],
//  ['O', 'B', 'Q', 'P'],
//  ['A', 'N', 'O', 'B'],
//  ['M', 'A', 'S', 'S']]
//
// and the target word 'FOAM', you should return true, since it's the
// leftmost column. Similarly, given the target word 'MASS', you should
// return true, since it's the last row.

package main

import (
	"fmt"
	"os"
	"strings"
)

// WordSearch reports whether word appears in the matrix.
//
// Only two directions are allowed -- left-to-right along a row, or top-to-bottom along a column (no
// reverse, no diagonal) -- so the whole matrix reduces to a set of row-strings and column-strings, and the
// question becomes a plain substring check against each one.
//
// Returns false for a matrix with no rows or empty rows. All rows are assumed to have the same
// length as the first row (a shorter row would panic with an index out of range).
//
// Time Complexity: O(rows * cols), to build the row/column strings; substring search is linear in
// string length
// Space Complexity: O(rows * cols), for the row/column strings
func WordSearch(matrix [][]rune, word string) bool {
	if len(matrix) == 0 || len(matrix[0]) == 0 {
		return false
	}

	rows := len(matrix)
	cols := len(matrix[0])

	for _, row := range matrix {
		if strings.Contains(string(row), word) {
			return true
		}
	}

	for c := 0; c < cols; c++ {
		var column strings.Builder
		for r := 0; r < rows; r++ {
			column.WriteRune(matrix[r][c])
		}
		if strings.Contains(column.String(), word) {
			return true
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

func main() {
	matrix := [][]rune{
		{'F', 'A', 'C', 'I'},
		{'O', 'B', 'Q', 'P'},
		{'A', 'N', 'O', 'B'},
		{'M', 'A', 'S', 'S'},
	}

	words := []string{
		"FOAM", // leftmost column, top-to-bottom
		"MASS", // last row, left-to-right
		"ACIP", // not a contiguous straight run
		"MAOF", // 'FOAM' spelled backwards -- must NOT match (no reverse)
		"BQ",   // contiguous substring within row 1
		"XYZ",  // not present at all
	}
	expecteds := []bool{true, true, false, false, true, false}

	for i := range words {
		result := WordSearch(matrix, words[i])
		check(i+1, result == expecteds[i], fmt.Sprintf("word='%s' | Expected: %v, Got: %v", words[i], expecteds[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
