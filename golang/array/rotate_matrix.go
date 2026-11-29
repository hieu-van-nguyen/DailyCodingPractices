//go:build ignore

// This problem was asked by Facebook.
//
// Given an N by N matrix, rotate it by 90 degrees clockwise.
//
// For example, given the following matrix:
//
// [[1, 2, 3],
//  [4, 5, 6],
//  [7, 8, 9]]
//
// you should return:
//
// [[7, 4, 1],
//  [8, 5, 2],
//  [9, 6, 3]]
//
// Follow-up: What if you couldn't use any extra space?

package main

import (
	"errors"
	"fmt"
	"os"
	"reflect"
)

// RotateClockwise rotates with extra space: reading the original column by column from the bottom row up
// gives each new row (new[c][r] = old[rows - 1 - r][c]). The input is not modified. Works for any
// rectangular matrix (the result is cols x rows); an empty matrix gives an empty matrix.
//
// Returns an error if the rows have different lengths.
//
// Time Complexity: O(n^2)
// Space Complexity: O(n^2)
func RotateClockwise(matrix [][]int) ([][]int, error) {
	rows := len(matrix)
	if rows == 0 {
		return [][]int{}, nil
	}
	cols := len(matrix[0])
	for _, row := range matrix {
		if len(row) != cols {
			return nil, errors.New("all rows must have the same length")
		}
	}
	result := make([][]int, cols)
	for c := range result {
		result[c] = make([]int, rows)
	}
	for r := 0; r < rows; r++ {
		for c := 0; c < cols; c++ {
			result[c][r] = matrix[rows-1-r][c]
		}
	}
	return result, nil
}

// RotateClockwiseInPlace is the follow-up, no extra space: rotate one square "ring" at a time. For each
// position (i, j) on the top edge of a ring, move four cells around the ring in a cycle
// (top <- left <- bottom <- right <- top), using a single temporary variable. Each ring layer is handled
// independently, working from the outside in.
//
// Mutates matrix and returns it. Returns an error if the matrix is not square.
//
// Time Complexity: O(n^2)
// Space Complexity: O(1)
func RotateClockwiseInPlace(matrix [][]int) ([][]int, error) {
	n := len(matrix)
	for _, row := range matrix {
		if len(row) != n {
			return nil, errors.New("matrix must be square")
		}
	}
	for layer := 0; layer < n/2; layer++ {
		first := layer
		last := n - 1 - layer
		for i := first; i < last; i++ {
			offset := i - first
			top := matrix[first][i]
			matrix[first][i] = matrix[last-offset][first]          // left   -> top
			matrix[last-offset][first] = matrix[last][last-offset] // bottom -> left
			matrix[last][last-offset] = matrix[i][last]            // right  -> bottom
			matrix[i][last] = top                                  // top    -> right
		}
	}
	return matrix, nil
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

func copyOf(matrix [][]int) [][]int {
	cp := make([][]int, len(matrix))
	for i := range matrix {
		cp[i] = append([]int{}, matrix[i]...)
	}
	return cp
}

// sameMatrix reports whether a and b are the same outer slice (Java reference equality).
func sameMatrix(a, b [][]int) bool {
	if len(a) != len(b) {
		return false
	}
	return len(a) == 0 || &a[0] == &b[0]
}

func main() {
	matrices := [][][]int{
		{{1, 2, 3}, {4, 5, 6}, {7, 8, 9}},
		{{1}},
		{{1, 2}, {3, 4}},
		{},
		{{1, 2, 3, 4}, {5, 6, 7, 8}, {9, 10, 11, 12}, {13, 14, 15, 16}},
		{{1, 2, 3, 4, 5}, {6, 7, 8, 9, 10}, {11, 12, 13, 14, 15}, {16, 17, 18, 19, 20}, {21, 22, 23, 24, 25}},
	}
	expecteds := [][][]int{
		{{7, 4, 1}, {8, 5, 2}, {9, 6, 3}},
		{{1}},
		{{3, 1}, {4, 2}},
		{},
		{{13, 9, 5, 1}, {14, 10, 6, 2}, {15, 11, 7, 3}, {16, 12, 8, 4}},
		{{21, 16, 11, 6, 1}, {22, 17, 12, 7, 2}, {23, 18, 13, 8, 3}, {24, 19, 14, 9, 4}, {25, 20, 15, 10, 5}},
	}

	number := 0
	for i := range matrices {
		number++
		matrix := matrices[i]
		snapshot := copyOf(matrix)
		result, err := RotateClockwise(matrix)
		ok := err == nil && reflect.DeepEqual(result, expecteds[i]) && reflect.DeepEqual(matrix, snapshot)
		check(number, ok, fmt.Sprintf("copy version, n=%d | Expected: %v, Got: %v", len(matrix), expecteds[i], result))
	}

	for i := range matrices {
		number++
		target := copyOf(matrices[i])
		result, err := RotateClockwiseInPlace(target)
		ok := err == nil && reflect.DeepEqual(result, expecteds[i]) && sameMatrix(result, target)
		check(number, ok, fmt.Sprintf("in-place version, n=%d (same object returned) | Expected: %v, Got: %v",
			len(matrices[i]), expecteds[i], result))
	}

	// Four quarter-turns must give back the original.
	number++
	original := [][]int{{1, 2, 3}, {4, 5, 6}, {7, 8, 9}}
	turned := copyOf(original)
	for i := 0; i < 4; i++ {
		if _, err := RotateClockwiseInPlace(turned); err != nil {
			fmt.Println("unexpected error:", err)
		}
	}
	check(number, reflect.DeepEqual(turned, original),
		fmt.Sprintf("four in-place rotations restore the matrix | Got: %v", turned))

	if failures > 0 {
		os.Exit(1)
	}
}
