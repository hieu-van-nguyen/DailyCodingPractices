//go:build ignore

// This problem was asked by Facebook.
//
// You are given an array of non-negative integers that represents a
// two-dimensional elevation map where each element is unit-width wall and
// the integer is the height. Suppose it will rain and all spots between two
// walls get filled up.
//
// Compute how many units of water remain trapped on the map in O(N) time
// and O(1) space.
//
// For example, given the input [2, 1, 2], we can hold 1 unit of water in
// the middle.
//
// Given the input [3, 0, 1, 3, 0, 5], we can hold 3 units in the first
// index, 2 in the second, and 3 in the fourth index (we cannot hold 5 since
// it would run off to the left), so we can trap 8 units of water.

package main

import (
	"fmt"
	"os"
	"strconv"
	"strings"
)

// Trap uses two pointers closing in from both ends, tracking the highest wall seen so far on each side. The
// water level above any position is bounded by the shorter of (tallest wall to its left, tallest wall to its
// right), so whichever side currently has the shorter running max is the side we can safely resolve next: that
// position's trapped water is exactly that running max minus its own height (or zero). This avoids the O(n)
// extra space that precomputed left-max/right-max arrays would use. The total is accumulated in an int64.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func Trap(heights []int) int64 {
	if len(heights) == 0 {
		return 0
	}

	left := 0
	right := len(heights) - 1
	leftMax := heights[left]
	rightMax := heights[right]
	var trapped int64

	for left < right {
		if leftMax <= rightMax {
			left++
			leftMax = max(leftMax, heights[left])
			trapped += int64(leftMax - heights[left])
		} else {
			right--
			rightMax = max(rightMax, heights[right])
			trapped += int64(rightMax - heights[right])
		}
	}

	return trapped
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
func showInts(a []int) string {
	parts := make([]string, len(a))
	for i, v := range a {
		parts[i] = strconv.Itoa(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	inputs := [][]int{
		{2, 1, 2},
		{3, 0, 1, 3, 0, 5},
		{},
		{5},
		{5, 4, 3, 2, 1},                      // strictly decreasing, nothing trapped
		{1, 2, 3, 4, 5},                      // strictly increasing, nothing trapped
		{0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1}, // classic LeetCode example
	}
	expecteds := []int64{1, 8, 0, 0, 0, 0, 6}

	for i := range inputs {
		result := Trap(inputs[i])
		check(i+1, result == expecteds[i], fmt.Sprintf("Input: %s | Expected: %d, Got: %d",
			showInts(inputs[i]), expecteds[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
