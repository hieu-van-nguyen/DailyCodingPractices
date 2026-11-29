//go:build ignore

// This problem was asked by Stripe.
//
// Given an array of integers, find the first missing positive integer in
// linear time and constant space. In other words, find the lowest positive
// integer that does not exist in the array. The array can contain duplicates
// and negative numbers as well.
//
// For example, the input [3, 4, -1, 1] should give 2. The input [1, 2, 0]
// should give 3.
//
// You can modify the input array in-place.

package main

import (
	"fmt"
	"os"
	"slices"
)

// FirstMissingPositive returns the lowest positive integer that does not occur in the slice. The slice is
// rearranged in place.
//
// Cyclic-sort / index-placement approach: place each value v (1 <= v <= n) at index v - 1 by
// swapping in place, then scan for the first index whose value doesn't match index + 1. Uses no auxiliary
// set/map, so it holds to true O(1) extra space.
//
// Time Complexity: O(n)
// Space Complexity: O(1) (in-place, no extra set/map)
func FirstMissingPositive(nums []int) int {
	n := len(nums)

	i := 0
	for i < n {
		v := nums[i]
		if v >= 1 && v <= n && nums[v-1] != v {
			target := v - 1
			nums[i] = nums[target]
			nums[target] = v
		} else {
			i++
		}
	}

	for i = 0; i < n; i++ {
		if nums[i] != i+1 {
			return i + 1
		}
	}

	return n + 1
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
	inputs := [][]int{
		{3, 4, -1, 1},
		{1, 2, 0},
		{1, 2, 3},
		{},
		{-1, -2, -3},
		{1, 1, 2, 2}, // duplicates
		{2, 2, 2, 2}, // duplicates, missing 1
		{7, 8, 9, 11, 12},
	}
	expected := []int{2, 3, 4, 1, 1, 3, 1, 1}

	for i := range inputs {
		inputCopy := slices.Clone(inputs[i])
		result := FirstMissingPositive(inputCopy)
		check(i+1, result == expected[i], fmt.Sprintf("Input: %v | Expected: %d, Got: %d", inputs[i], expected[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
