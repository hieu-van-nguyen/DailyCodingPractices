//go:build ignore

// This problem was asked by WhatsApp.
//
// Given an array of integers out of order, determine the bounds of the
// smallest window that must be sorted in order for the entire array to be
// sorted.
//
// For example, given [3, 7, 5, 6, 9], you should return (1, 3)

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// SmallestWindowToSort uses two scans to decide the window's edges.
//   - Scanning left to right with a running maximum, any element smaller than the maximum before it is out
//     of place; the LAST such index is the window's right edge (everything after it is already at least as
//     large as everything before it).
//   - Scanning right to left with a running minimum, any element larger than the minimum after it is out of
//     place; the LAST such index found (the leftmost) is the window's left edge.
//
// Sorting exactly that window, and nothing smaller, sorts the whole array.
//
// Returns [start, end] as inclusive indices, or nil if the slice is already sorted (no window needed).
// The input slice is not modified.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func SmallestWindowToSort(nums []int) []int {
	n := len(nums)
	start, end := -1, -1

	runningMax := math.MinInt
	for i := 0; i < n; i++ {
		if nums[i] < runningMax {
			end = i
		} else {
			runningMax = nums[i]
		}
	}

	runningMin := math.MaxInt
	for i := n - 1; i >= 0; i-- {
		if nums[i] > runningMin {
			start = i
		} else {
			runningMin = nums[i]
		}
	}

	if end == -1 {
		return nil
	}
	return []int{start, end}
}

// SmallestWindowBruteForce is an independent oracle: the shortest slice that, once sorted, makes the whole
// array sorted. Returns [start, end] (inclusive) or nil if the slice is already sorted.
func SmallestWindowBruteForce(nums []int) []int {
	target := slices.Clone(nums)
	slices.Sort(target)
	if slices.Equal(nums, target) {
		return nil
	}
	n := len(nums)
	for length := 1; length <= n; length++ {
		for start := 0; start+length <= n; start++ {
			candidate := slices.Clone(nums)
			slices.Sort(candidate[start : start+length])
			if slices.Equal(candidate, target) {
				return []int{start, start + length - 1}
			}
		}
	}
	return nil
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

// window formats a result the way Java's Arrays.toString does ("null" for nil).
func window(w []int) string {
	if w == nil {
		return "null"
	}
	return fmt.Sprint(w)
}

func main() {
	inputs := [][]int{
		{3, 7, 5, 6, 9},
		{1, 2, 3, 4},
		{},
		{5},
		{4, 3, 2, 1},
		{2, 1},
		{1, 3, 2, 4},
		{1, 2, 2, 1}, // duplicates: the equal 2s still have to move
		{1, 2, 5, 3, 4, 6},
		{10, 1, 2, 3},
		{1, 2, 3, 0},
		{2, 2, 2, 2},
	}
	expecteds := [][]int{
		{1, 3}, nil, nil, nil, {0, 3}, {0, 1}, {1, 2}, {1, 3}, {2, 4}, {0, 3}, {0, 3}, nil,
	}

	number := 0
	for i := range inputs {
		number++
		snapshot := slices.Clone(inputs[i])
		result := SmallestWindowToSort(inputs[i])
		// nil and non-nil are distinguished: nil means "already sorted".
		ok := (result == nil) == (expecteds[i] == nil) && slices.Equal(result, expecteds[i]) &&
			slices.Equal(inputs[i], snapshot)
		check(number, ok, fmt.Sprintf("nums=%v | Expected: %s, Got: %s", inputs[i], window(expecteds[i]), window(result)))
	}

	number++
	rng := rand.New(rand.NewSource(76))
	bad := 0
	for round := 0; round < 600; round++ {
		nums := make([]int, rng.Intn(10))
		for i := range nums {
			nums[i] = rng.Intn(7)
		}
		got, want := SmallestWindowToSort(nums), SmallestWindowBruteForce(nums)
		if (got == nil) != (want == nil) || !slices.Equal(got, want) {
			bad++
		}
	}
	check(number, bad == 0,
		fmt.Sprintf("600 seeded random arrays (with duplicates) match the shortest-window brute force | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
