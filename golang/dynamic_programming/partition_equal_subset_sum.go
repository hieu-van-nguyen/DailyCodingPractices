//go:build ignore

// This problem was asked by Facebook.
//
// Given a multiset of integers, return whether it can be partitioned into
// two subsets whose sums are the same.
//
// For example, given the multiset {15, 5, 20, 10, 35, 15, 10}, it would
// return true, since we can split it up into {15, 5, 10, 15, 10} and
// {20, 35}, which both add up to 55.
//
// Given the multiset {15, 5, 20, 10, 35}, it would return false, since we
// can't split it up into two subsets that add up to the same sum.
package main

import (
	"fmt"
	"os"
)

// CanPartition reports whether nums can be split into two subsets with equal
// sums. An odd total can never be split into two equal halves, so bail out
// immediately. Otherwise this reduces to subset-sum: can some subset of nums
// add up to exactly total / 2? (The complement subset then automatically sums
// to the other half.) reachable tracks every sum achievable using the
// elements processed so far; each number is applied to a snapshot of the set,
// which keeps it from being counted more than once per pass (0/1 knapsack
// style). Sums are held in int64.
//
// Time Complexity: O(n * total_sum)
// Space Complexity: O(total_sum)
func CanPartition(nums []int) bool {
	var total int64
	for _, num := range nums {
		total += int64(num)
	}
	if total%2 != 0 {
		return false
	}

	target := total / 2
	reachable := map[int64]struct{}{0: {}}
	for _, num := range nums {
		snapshot := make([]int64, 0, len(reachable))
		for existing := range reachable {
			snapshot = append(snapshot, existing)
		}
		for _, existing := range snapshot {
			newSum := existing + int64(num)
			if newSum == target {
				return true
			}
			if newSum < target {
				reachable[newSum] = struct{}{}
			}
		}
	}

	_, ok := reachable[target]
	return ok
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
		{15, 5, 20, 10, 35, 15, 10},
		{15, 5, 20, 10, 35}, // odd total (85) -- can't split evenly
		{1, 1},
		{1},
		{},            // two empty subsets, both sum to 0
		{1, 5, 11, 5}, // {11} and {5, 5, 1}, both sum to 11
		{1, 2, 3, 5},  // total=11, odd -- can't split evenly
	}
	expected := []bool{true, false, true, false, true, true, false}

	for i, in := range inputs {
		result := CanPartition(in)
		check(i+1, result == expected[i], fmt.Sprintf("nums=%v | Expected: %v, Got: %v", in, expected[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
