//go:build ignore

// This problem was asked by Google.
//
// Given a sorted list of integers, square the elements and give the output
// in sorted order.
//
// For example, given [-9, -2, 0, 2, 3], return [0, 4, 4, 9, 81].

package main

import (
	"fmt"
	"os"
	"slices"
	"strconv"
	"strings"
)

// SortedSquares: the largest square is always at one of the two ends of the sorted input (the most negative or
// the most positive value). Keep one pointer at each end, repeatedly take the end with the larger absolute value,
// and write its square into the output from the back toward the front. The input is not modified. Squares are
// returned as int64.
//
// Time Complexity: O(n)
// Space Complexity: O(n) for the output
func SortedSquares(nums []int) []int64 {
	result := make([]int64, len(nums))
	lo := 0
	hi := len(nums) - 1

	for write := len(nums) - 1; write >= 0; write-- {
		if abs64(int64(nums[lo])) > abs64(int64(nums[hi])) {
			result[write] = int64(nums[lo]) * int64(nums[lo])
			lo++
		} else {
			result[write] = int64(nums[hi]) * int64(nums[hi])
			hi--
		}
	}

	return result
}

func abs64(v int64) int64 {
	if v < 0 {
		return -v
	}
	return v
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

// showInts formats like Java's Arrays.toString.
func showInts[T int | int64](a []T) string {
	parts := make([]string, len(a))
	for i, v := range a {
		parts[i] = strconv.FormatInt(int64(v), 10)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	inputs := [][]int{{-9, -2, 0, 2, 3}, {}, {-5}, {-3, -2, -1}, {1, 2, 3}, {-2, -2, 2, 2}, {-7, -3, 2, 3, 11}}
	expecteds := [][]int64{{0, 4, 4, 9, 81}, {}, {25}, {1, 4, 9}, {1, 4, 9}, {4, 4, 4, 4}, {4, 9, 9, 49, 121}}

	testNumber := 0
	for i := range inputs {
		testNumber++
		result := SortedSquares(inputs[i])
		check(testNumber, slices.Equal(result, expecteds[i]), fmt.Sprintf("nums=%s | Expected: %s, Got: %s",
			showInts(inputs[i]), showInts(expecteds[i]), showInts(result)))
	}

	testNumber++
	original := []int{-4, -1, 0, 3}
	snapshot := slices.Clone(original)
	SortedSquares(original)
	check(testNumber, slices.Equal(original, snapshot), fmt.Sprintf("input is not modified | Expected: %s, Got: %s",
		showInts(snapshot), showInts(original)))

	if failures > 0 {
		os.Exit(1)
	}
}
