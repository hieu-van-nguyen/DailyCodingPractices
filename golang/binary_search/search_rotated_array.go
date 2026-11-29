//go:build ignore

// This problem was asked by Amazon.
//
// An sorted array of integers was rotated an unknown number of times.
//
// Given such an array, find the index of the element in the array in
// faster than linear time. If the element doesn't exist in the array,
// return nil (ok=false).
//
// For example, given the array [13, 18, 25, 2, 8, 10] and the element 8,
// return 4 (the index of 8 in the array).
//
// You can assume all the integers in the array are unique.

package main

import (
	"fmt"
	"os"
	"strings"
)

// SearchRotated is a modified binary search: at each step, at least one half of [lo, mid] / [mid, hi] is
// guaranteed to be normally sorted (since the array is just one sorted array rotated once). Check which half is
// sorted via the endpoints, then check whether the target falls within that sorted half's range to decide which
// side to continue into -- same halving as plain binary search, just with an extra branch to find the sorted
// half first.
//
// Returns the index of the target and ok=true, or ok=false if it is not present (including for an empty array).
//
// Time Complexity: O(log n)
// Space Complexity: O(1)
func SearchRotated(nums []int, target int) (int, bool) {
	lo := 0
	hi := len(nums) - 1

	for lo <= hi {
		mid := lo + (hi-lo)/2
		if nums[mid] == target {
			return mid, true
		}

		if nums[lo] <= nums[mid] { // left half [lo, mid] is sorted
			if nums[lo] <= target && target < nums[mid] {
				hi = mid - 1
			} else {
				lo = mid + 1
			}
		} else { // right half [mid, hi] is sorted
			if nums[mid] < target && target <= nums[hi] {
				lo = mid + 1
			} else {
				hi = mid - 1
			}
		}
	}

	return 0, false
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

// listString formats a slice like Java's Arrays.toString ("[1, 2]").
func listString(values []int) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

// show formats an (int, ok) result the way Java printed an Integer (null when absent).
func show(v int, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprint(v)
}

func main() {
	inputs := [][]int{
		{13, 18, 25, 2, 8, 10},
		{13, 18, 25, 2, 8, 10},
		{13, 18, 25, 2, 8, 10},
		{13, 18, 25, 2, 8, 10}, // 99: not present
		{1, 2, 3, 4, 5},        // not rotated at all
		{1},                    // single element
		{},                     // empty array
	}
	targets := []int{8, 13, 10, 99, 4, 1, 5}
	// wantIdx < 0 stands for Java's null.
	expecteds := []int{4, 0, 5, -1, 3, 0, -1}

	for i := range inputs {
		result, found := SearchRotated(inputs[i], targets[i])
		var ok bool
		if expecteds[i] < 0 {
			ok = !found
		} else {
			ok = found && result == expecteds[i]
		}
		check(i+1, ok, fmt.Sprintf("nums=%s, target=%d | Expected: %s, Got: %s", listString(inputs[i]), targets[i],
			show(expecteds[i], expecteds[i] >= 0), show(result, found)))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
