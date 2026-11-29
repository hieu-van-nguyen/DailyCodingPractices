//go:build ignore

// This question was asked by Google.
//
// Given an N by M matrix consisting only of 1's and 0's, find the largest
// rectangle containing only 1's and return its area.
//
// For example, given the following matrix:
//
// [[1, 0, 0, 0],
//  [1, 0, 1, 1],
//  [1, 0, 1, 1],
//  [0, 1, 0, 0]]
//
// Return 4

package main

import (
	"fmt"
	"os"
	"reflect"
)

// LargestRectangleInHistogram uses a monotonic stack of (start index, height) with increasing heights. When a
// shorter bar arrives, every taller bar on the stack ends here: pop it and measure the rectangle of its
// height spanning from its start to the current position, then let the shorter bar inherit the popped bar's
// start (it extends that far left). A sentinel 0 at the end flushes the stack. The input slice is not
// modified.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func LargestRectangleInHistogram(heights []int) int {
	best := 0
	var stack [][2]int
	for i := 0; i <= len(heights); i++ {
		height := 0
		if i < len(heights) {
			height = heights[i]
		}
		start := i
		for len(stack) > 0 && stack[len(stack)-1][1] >= height {
			popped := stack[len(stack)-1]
			stack = stack[:len(stack)-1]
			start = popped[0]
			best = max(best, popped[1]*(i-start))
		}
		stack = append(stack, [2]int{start, height})
	}
	return best
}

// LargestRectangle treats each row as the floor of a histogram: heights[c] is the number of consecutive 1s
// ending at the current row in column c. The largest all-1s rectangle has its bottom edge on some row, so
// the answer is the best histogram rectangle over all rows. An empty matrix (or one with empty rows) gives 0.
//
// Time Complexity: O(rows * cols)
// Space Complexity: O(cols)
func LargestRectangle(matrix [][]int) int {
	if len(matrix) == 0 || len(matrix[0]) == 0 {
		return 0
	}
	heights := make([]int, len(matrix[0]))
	best := 0
	for _, row := range matrix {
		for c := range row {
			if row[c] == 1 {
				heights[c]++
			} else {
				heights[c] = 0
			}
		}
		best = max(best, LargestRectangleInHistogram(heights))
	}
	return best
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
	matrices := [][][]int{
		{{1, 0, 0, 0},
			{1, 0, 1, 1},
			{1, 0, 1, 1},
			{0, 1, 0, 0}}, // the 2x2 block beats the 3x1 column
		{{1, 1, 1, 1, 1}},              // one wide row
		{{1}, {1}, {1}, {1}, {1}, {1}}, // tall thin rectangle
		{{0, 0}, {0, 0}},
		{{1, 1}, {1, 1}},
		{},
		{{1, 0, 1, 0, 0},
			{1, 0, 1, 1, 1},
			{1, 1, 1, 1, 1},
			{1, 0, 0, 1, 0}}, // the classic: 2x3 block
		{{1, 1, 0}, {1, 1, 1}, {0, 1, 1}},
	}
	expecteds := []int{4, 5, 6, 0, 4, 0, 6, 4}

	number := 0
	for t := range matrices {
		number++
		matrix := matrices[t]
		snapshot := make([][]int, len(matrix))
		for r := range matrix {
			snapshot[r] = append([]int(nil), matrix[r]...)
		}
		result := LargestRectangle(matrix)
		ok := result == expecteds[t] && reflect.DeepEqual(matrix, snapshot)
		check(number, ok, fmt.Sprintf("matrix=%s | Expected: %d, Got: %d", deepToString(matrix), expecteds[t], result))
	}

	number++
	histogram := LargestRectangleInHistogram([]int{2, 1, 5, 6, 2, 3})
	check(number, histogram == 10, fmt.Sprintf("histogram [2,1,5,6,2,3] | Expected: 10, Got: %d", histogram))

	if failures > 0 {
		os.Exit(1)
	}
}

// deepToString formats a matrix like Java's Arrays.deepToString: [[1, 0], [0, 1]].
func deepToString(matrix [][]int) string {
	s := "["
	for r, row := range matrix {
		if r > 0 {
			s += ", "
		}
		s += "["
		for c, v := range row {
			if c > 0 {
				s += ", "
			}
			s += fmt.Sprint(v)
		}
		s += "]"
	}
	return s + "]"
}
