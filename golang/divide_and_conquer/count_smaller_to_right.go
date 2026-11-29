//go:build ignore

// This problem was asked by Google.
//
// Given an array of integers, return a new array where each element in the
// new array is the number of smaller elements to the right of that element
// in the original input array.
//
// For example, given the array [3, 4, 9, 6, 1], return [1, 1, 2, 1, 0],
// since:
//
// - There is 1 smaller element to the right of 3
// - There is 1 smaller element to the right of 4
// - There are 2 smaller elements to the right of 9
// - There is 1 smaller element to the right of 6
// - There are no smaller elements to the right of 1
//
// (Same merge-sort counting idea as count_inversions.go, but attributing
// the count to each element instead of summing it.)

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strconv"
	"strings"
)

// CountSmaller does a merge sort over indices, ordered by value. While
// merging a sorted left half with a sorted right half, every right element
// taken before a given left element is strictly smaller than it (ties take
// the left element first, so equal values are not counted) and sits to its
// right in the original array, so that left element's count grows by the
// number of right elements already taken. The input slice is not modified.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func CountSmaller(nums []int) []int {
	n := len(nums)
	counts := make([]int, n)
	order := make([]int, n)
	for i := 0; i < n; i++ {
		order[i] = i
	}
	sortByValue(nums, counts, order, 0, n)
	return counts
}

func sortByValue(nums, counts, order []int, lo, hi int) {
	if hi-lo <= 1 {
		return
	}
	mid := int(uint(lo+hi) >> 1)
	sortByValue(nums, counts, order, lo, mid)
	sortByValue(nums, counts, order, mid, hi)

	left := slices.Clone(order[lo:mid])
	right := slices.Clone(order[mid:hi])
	i, j := 0, 0
	for k := lo; k < hi; k++ {
		if j == len(right) || (i < len(left) && nums[left[i]] <= nums[right[j]]) {
			counts[left[i]] += j
			order[k] = left[i]
			i++
		} else {
			order[k] = right[j]
			j++
		}
	}
}

// CountSmallerByBruteForce is an independent O(n^2) oracle used only to
// cross-check small inputs.
func CountSmallerByBruteForce(nums []int) []int {
	result := make([]int, len(nums))
	for i := range nums {
		for j := i + 1; j < len(nums); j++ {
			if nums[j] < nums[i] {
				result[i]++
			}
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

func showInts(a []int) string {
	parts := make([]string, len(a))
	for i, v := range a {
		parts[i] = strconv.Itoa(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	inputs := [][]int{
		{3, 4, 9, 6, 1},
		{},
		{5},
		{5, 4, 3, 2, 1}, // strictly decreasing
		{1, 2, 3, 4},    // strictly increasing
		{2, 2, 2},       // equal values are not "smaller"
		{2, 0, 1},
		{-1, -1},
	}
	expecteds := [][]int{
		{1, 1, 2, 1, 0}, {}, {0}, {4, 3, 2, 1, 0}, {0, 0, 0, 0}, {0, 0, 0}, {2, 0, 0}, {0, 0},
	}

	number := 0
	for i := range inputs {
		number++
		snapshot := slices.Clone(inputs[i])
		result := CountSmaller(inputs[i])
		ok := slices.Equal(result, expecteds[i]) && slices.Equal(inputs[i], snapshot)
		check(number, ok, fmt.Sprintf("nums=%s | Expected: %s, Got: %s",
			showInts(inputs[i]), showInts(expecteds[i]), showInts(result)))
	}

	number++
	rng := rand.New(rand.NewSource(2026))
	mismatches := 0
	for round := 0; round < 300; round++ {
		nums := make([]int, rng.Intn(13))
		for i := range nums {
			nums[i] = rng.Intn(11) - 5
		}
		if !slices.Equal(CountSmaller(nums), CountSmallerByBruteForce(nums)) {
			mismatches++
		}
	}
	check(number, mismatches == 0, fmt.Sprintf(
		"300 seeded random arrays (with duplicates) match the O(n^2) oracle | Mismatches: %d", mismatches))

	if failures > 0 {
		os.Exit(1)
	}
}
