//go:build ignore

// This problem was asked by Google.
//
// You are given an array of length n + 1 whose elements belong to the set
// {1, 2, ..., n}. By the pigeonhole principle, there must be a duplicate.
// Find it in linear time and space.

package main

import (
	"fmt"
	"os"
	"slices"
)

// FindDuplicate returns a duplicated value and true, or 0 and false if no value repeats.
//
// The prompt allows linear space, so the direct answer is a set: the first element seen twice is a
// duplicate. (If several values repeat, this returns the one whose second occurrence comes first.)
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func FindDuplicate(nums []int) (int, bool) {
	seen := map[int]struct{}{}
	for _, num := range nums {
		if _, ok := seen[num]; ok {
			return num, true
		}
		seen[num] = struct{}{}
	}
	return 0, false
}

// FindDuplicateConstantSpace is a bonus beyond what the prompt requires: O(1) space, without modifying
// the array. Because every value is in 1..n and the array has n + 1 slots, treating nums[i] as a "next
// pointer" from index i gives a functional graph that must contain a cycle, and the cycle's entry point
// is a duplicated value (two different indices point into it). Floyd's tortoise-and-hare finds that
// entry point.
//
// The array must be non-empty with every value in 1..n (a runtime index-out-of-range panic, the
// counterpart of Java's ArrayIndexOutOfBoundsException, occurs for an empty array or an out-of-range
// value).
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func FindDuplicateConstantSpace(nums []int) int {
	slow := nums[0]
	fast := nums[0]
	for {
		slow = nums[slow]
		fast = nums[nums[fast]]
		if slow == fast {
			break
		}
	}

	slow = nums[0]
	for slow != fast {
		slow = nums[slow]
		fast = nums[fast]
	}
	return slow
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

func count(nums []int, value int) int {
	c := 0
	for _, num := range nums {
		if num == value {
			c++
		}
	}
	return c
}

func main() {
	testCases := [][]int{
		{1, 3, 4, 2, 2},
		{3, 1, 3, 4, 2},
		{1, 1},
		{2, 2, 2, 2, 2},
		{1, 2, 3, 4, 5, 6, 6},
		{4, 3, 1, 4, 2},
		{1, 4, 4, 2, 4}, // a value repeated more than twice
		{2, 1, 2},
	}

	testNumber := 0
	for _, nums := range testCases {
		testNumber++
		snapshot := slices.Clone(nums)
		found, foundOk := FindDuplicate(nums)
		foundConstant := FindDuplicateConstantSpace(nums)
		ok := foundOk && count(nums, found) > 1 && count(nums, foundConstant) > 1 &&
			slices.Equal(nums, snapshot)
		check(testNumber, ok, fmt.Sprintf("nums=%v | set: %d, Floyd: %d (each must occur at least twice)", nums, found, foundConstant))
	}

	testNumber++
	nums := []int{5, 3, 1, 4, 2, 3}
	viaSet, viaOk := FindDuplicate(nums)
	check(testNumber, viaOk && viaSet == 3 && FindDuplicateConstantSpace(nums) == 3,
		"single duplicate: both methods return 3")

	if failures > 0 {
		os.Exit(1)
	}
}
