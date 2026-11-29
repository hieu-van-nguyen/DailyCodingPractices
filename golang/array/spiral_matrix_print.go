//go:build ignore

// This problem was asked by Amazon.
//
// Given a N by M matrix of numbers, print out the matrix in a clockwise
// spiral.
//
// For example, given the following matrix:
//
// [[1,  2,  3,  4,  5],
//  [6,  7,  8,  9,  10],
//  [11, 12, 13, 14, 15],
//  [16, 17, 18, 19, 20]]
//
// You should print out the following:
//
// 1
// 2
// 3
// 4
// 5
// 10
// 15
// 20
// 19
// 18
// 17
// 16
// 11
// 6
// 7
// 8
// 9
// 14
// 13
// 12

package main

import (
	"fmt"
	"os"
	"slices"
)

// SpiralOrder maintains four shrinking boundaries (top, bottom, left, right). Traverse the current top row
// left-to-right, the current right column top-to-bottom, the current bottom row right-to-left, and the
// current left column bottom-to-top, then shrink each boundary inward by one and repeat until the
// boundaries cross.
//
// Returns the values in spiral order as a slice (printing them one per line is then trivial). A matrix
// with no rows or empty rows gives an empty slice. All rows are assumed to have the same length as the
// first row (a shorter row would cause an index-out-of-range panic).
//
// Time Complexity: O(n * m)
// Space Complexity: O(n * m) for the output slice (O(1) extra otherwise)
func SpiralOrder(matrix [][]int) []int {
	result := []int{}
	if len(matrix) == 0 || len(matrix[0]) == 0 {
		return result
	}

	top := 0
	bottom := len(matrix) - 1
	left := 0
	right := len(matrix[0]) - 1

	for top <= bottom && left <= right {
		for c := left; c <= right; c++ {
			result = append(result, matrix[top][c])
		}
		top++

		for r := top; r <= bottom; r++ {
			result = append(result, matrix[r][right])
		}
		right--

		if top <= bottom {
			for c := right; c >= left; c-- {
				result = append(result, matrix[bottom][c])
			}
			bottom--
		}

		if left <= right {
			for r := bottom; r >= top; r-- {
				result = append(result, matrix[r][left])
			}
			left++
		}
	}

	return result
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
	matrix := [][]int{
		{1, 2, 3, 4, 5},
		{6, 7, 8, 9, 10},
		{11, 12, 13, 14, 15},
		{16, 17, 18, 19, 20},
	}
	expected := []int{1, 2, 3, 4, 5, 10, 15, 20, 19, 18, 17, 16, 11, 6, 7, 8, 9, 14, 13, 12}
	result := SpiralOrder(matrix)
	check(1, slices.Equal(result, expected), fmt.Sprintf("4x5 matrix | Expected: %v, Got: %v", expected, result))

	square := [][]int{{1, 2}, {3, 4}}
	result2 := SpiralOrder(square)
	check(2, slices.Equal(result2, []int{1, 2, 4, 3}), fmt.Sprintf("2x2 matrix | Expected: [1 2 4 3], Got: %v", result2))

	singleRow := [][]int{{1, 2, 3}}
	result3 := SpiralOrder(singleRow)
	check(3, slices.Equal(result3, []int{1, 2, 3}), fmt.Sprintf("Single row | Expected: [1 2 3], Got: %v", result3))

	singleCol := [][]int{{1}, {2}, {3}}
	result4 := SpiralOrder(singleCol)
	check(4, slices.Equal(result4, []int{1, 2, 3}), fmt.Sprintf("Single column | Expected: [1 2 3], Got: %v", result4))

	result5 := SpiralOrder([][]int{})
	check(5, len(result5) == 0, fmt.Sprintf("Empty matrix | Expected: [], Got: %v", result5))

	if failures > 0 {
		os.Exit(1)
	}
}
