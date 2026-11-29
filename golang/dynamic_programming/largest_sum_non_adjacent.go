//go:build ignore

// This problem was asked by Airbnb.
//
// Given a list of integers, write a function that returns the largest sum of
// non-adjacent numbers. Numbers can be 0 or negative.
//
// For example, [2, 4, 6, 2, 5] should return 13, since we pick 2, 6, and 5.
// [5, 1, 1, 5] should return 10, since we pick 5 and 5.
//
// Follow-up: Can you do this in O(N) time and constant space?
//
// Design note: picking zero numbers is a valid (empty) selection, so an
// all-negative input returns 0 rather than the least-negative element.

package main

import (
	"fmt"
	"math"
	"os"
)

// LargestSumNonAdjacent uses the classic "house robber" recurrence, kept to two rolling variables instead of
// a dp slice to satisfy the O(N) time / O(1) space follow-up:
//   - incl = best sum of a selection that ends by taking the current number
//   - excl = best sum of a selection that skips the current number
//
// Both start at 0, which is what allows the empty selection (and thus a result of 0 for all-negative
// inputs). The sums are held in an int64, which cannot overflow for int32 inputs unless the slice has more than
// about 4 billion elements.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func LargestSumNonAdjacent(nums []int32) int64 {
	var incl, excl int64

	for _, num := range nums {
		newIncl := excl + int64(num)
		excl = max(incl, excl)
		incl = newIncl
	}

	return max(incl, excl)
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
	inputs := [][]int32{
		{2, 4, 6, 2, 5},
		{5, 1, 1, 5},
		{},
		{-1, -2, -3}, // all negative -> empty selection wins
		{0, 0, 0},
		{5},
		{3, -5, 3, -5, 3}, // negatives force skipping alternates anyway
	}
	expected := []int64{13, 10, 0, 0, 0, 5, 9}

	for i := range inputs {
		result := LargestSumNonAdjacent(inputs[i])
		check(i+1, result == expected[i], fmt.Sprintf("Input: %v | Expected: %d, Got: %d", inputs[i], expected[i], result))
	}

	big := LargestSumNonAdjacent([]int32{math.MaxInt32, 0, math.MaxInt32})
	want := 2 * int64(math.MaxInt32)
	check(len(inputs)+1, big == want,
		fmt.Sprintf("sums beyond the int range are exact | Expected: %d, Got: %d", want, big))

	if failures > 0 {
		os.Exit(1)
	}
}
