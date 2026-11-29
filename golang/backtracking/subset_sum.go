//go:build ignore

// This problem was asked by Google.
//
// Given a list of integers S and a target number k, write a function that
// returns a subset of S that adds up to k. If such a subset cannot be
// made, then return nil (ok=false).
//
// Integers can appear more than once in the list. You may assume all
// numbers in the list are positive.
//
// For example, given S = [12, 1, 61, 5, 9, 2] and k = 24, return
// [12, 9, 2, 1] since it sums up to 24.

package main

import (
	"fmt"
	"os"
)

// SubsetSum uses backtracking over "include this element or don't" for each index in turn, pruning as soon
// as the running remainder goes negative (valid since every number is positive, so remaining choices can
// only add more). Returns the first valid subset found (in input order); any correct subset is acceptable
// per the problem statement. Returns (nil, false) when no subset adds up to k. The empty slice is returned
// when k is 0.
//
// Time Complexity: O(2^n) worst case, pruned in practice by the remaining-sum check
// Space Complexity: O(n) recursion stack / current subset
func SubsetSum(nums []int, k int) ([]int, bool) {
	result := []int{}
	if backtrack(nums, 0, int64(k), &result) {
		return result, true
	}
	return nil, false
}

func backtrack(nums []int, index int, remaining int64, result *[]int) bool {
	if remaining == 0 {
		return true
	}
	if remaining < 0 || index == len(nums) {
		return false
	}

	*result = append(*result, nums[index])
	if backtrack(nums, index+1, remaining-int64(nums[index]), result) {
		return true
	}
	*result = (*result)[:len(*result)-1]

	return backtrack(nums, index+1, remaining, result)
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

// isValidSubset checks that result sums to k and is a sub-multiset of nums.
func isValidSubset(nums []int, k int, result []int, ok bool) bool {
	if !ok {
		return false
	}
	sum := int64(0)
	for _, val := range result {
		sum += int64(val)
	}
	if sum != int64(k) {
		return false
	}
	remaining := append([]int(nil), nums...)
	for _, val := range result {
		found := -1
		for i, r := range remaining {
			if r == val {
				found = i
				break
			}
		}
		if found < 0 {
			return false
		}
		remaining = append(remaining[:found], remaining[found+1:]...)
	}
	return true
}

func main() {
	inputs := [][]int{{12, 1, 61, 5, 9, 2}, {1, 2, 3}, {5, 5, 5}, {}, {}, {7}}
	targets := []int{24, 100, 10, 0, 5, 7}
	shouldExist := []bool{true, false, true, true, false, true}
	for i := range inputs {
		result, found := SubsetSum(inputs[i], targets[i])
		var ok bool
		if shouldExist[i] {
			ok = isValidSubset(inputs[i], targets[i], result, found)
		} else {
			ok = !found && result == nil
		}
		got := "null"
		if found {
			got = fmt.Sprint(result)
		}
		check(i+1, ok, fmt.Sprintf("nums=%v, k=%d | Got: %s", inputs[i], targets[i], got))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
