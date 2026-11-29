//go:build ignore

// This problem was asked by Google.
//
// Given an array of elements, return the length of the longest subarray
// where all its elements are distinct.
//
// For example, given the array [5, 1, 3, 5, 2, 3, 4, 1], return 5 as the
// longest subarray of distinct elements is [5, 2, 3, 4, 1]

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// LongestDistinctSubarray uses a sliding window [left, right] that always holds distinct elements. lastSeen maps
// each value to the index where it most recently appeared. When nums[right] was seen at an index inside the
// current window, jump left just past that earlier occurrence; the window is distinct again without ever moving
// left backwards. Works for any comparable element type (so it covers the Java int[] overload as well).
//
// Time Complexity: O(n)
// Space Complexity: O(k), k = distinct values
func LongestDistinctSubarray[T comparable](nums []T) int {
	lastSeen := map[T]int{}
	left := 0
	best := 0
	for right, value := range nums {
		if previous, ok := lastSeen[value]; ok && previous >= left {
			left = previous + 1
		}
		lastSeen[value] = right
		best = max(best, right-left+1)
	}
	return best
}

// LongestDistinctSubarrayBruteForce is an independent oracle: try every start and extend while elements stay
// distinct.
func LongestDistinctSubarrayBruteForce[T comparable](nums []T) int {
	best := 0
	for start := range nums {
		seen := map[T]struct{}{}
		for i := start; i < len(nums); i++ {
			if _, dup := seen[nums[i]]; dup {
				break
			}
			seen[nums[i]] = struct{}{}
		}
		best = max(best, len(seen))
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
	inputs := []struct {
		nums   any
		result int
	}{
		{[]int{5, 1, 3, 5, 2, 3, 4, 1}, LongestDistinctSubarray([]int{5, 1, 3, 5, 2, 3, 4, 1})},
		{[]int{}, LongestDistinctSubarray([]int{})},
		{[]int{7}, LongestDistinctSubarray([]int{7})},
		{[]int{1, 1, 1, 1}, LongestDistinctSubarray([]int{1, 1, 1, 1})},
		{[]int{1, 2, 3, 4}, LongestDistinctSubarray([]int{1, 2, 3, 4})},                   // already all distinct
		{[]int{1, 2, 1, 3, 4, 2, 3}, LongestDistinctSubarray([]int{1, 2, 1, 3, 4, 2, 3})}, // [1, 3, 4, 2]
		{[]int{2, 1, 2, 1, 2}, LongestDistinctSubarray([]int{2, 1, 2, 1, 2})},
		{[]int{1, 2, 3, 1, 2, 3}, LongestDistinctSubarray([]int{1, 2, 3, 1, 2, 3})},
		{[]string{"a", "b", "a", "c"}, LongestDistinctSubarray([]string{"a", "b", "a", "c"})}, // not limited to numbers
	}
	expecteds := []int{5, 0, 1, 1, 4, 4, 2, 3, 3}

	number := 0
	for i, in := range inputs {
		number++
		check(number, in.result == expecteds[i],
			fmt.Sprintf("nums=%v | Expected: %d, Got: %d", in.nums, expecteds[i], in.result))
	}

	number++
	rng := rand.New(rand.NewSource(9))
	bad := [][]int{}
	for round := 0; round < 500; round++ {
		length := rng.Intn(15)
		nums := make([]int, 0, length)
		for i := 0; i < length; i++ {
			nums = append(nums, rng.Intn(6))
		}
		if LongestDistinctSubarray(nums) != LongestDistinctSubarrayBruteForce(nums) {
			bad = append(bad, nums)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("500 seeded random arrays match the oracle | Bad: %v", bad[:min(2, len(bad))]))

	// The Java int[] overload is covered by the same generic function over []int.
	number++
	check(number, LongestDistinctSubarray([]int{5, 1, 3, 5, 2, 3, 4, 1}) == 5 && LongestDistinctSubarray([]int{}) == 0,
		"the int[] overload agrees with the list version")

	if failures > 0 {
		os.Exit(1)
	}
}
