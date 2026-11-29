//go:build ignore

// This problem was recently asked by Google.
//
// Given a list of numbers and a number k, return whether any two numbers from the list add up to k.
//
// For example, given [10, 15, 3, 7] and k of 17, return true since 10 + 7 is 17.
//
// Bonus: Can you do this in one pass?
//
// (HasTwoSum below is the one-pass version: it checks each number against the set of numbers seen before it.)

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
)

// HasTwoSum checks whether any two numbers (at different positions) in the slice sum to k.
// Sums are computed in int64 so 32-bit inputs cannot overflow.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func HasTwoSum(nums []int32, k int32) bool {
	seen := map[int64]struct{}{}
	for _, num := range nums {
		if _, ok := seen[int64(k)-int64(num)]; ok {
			return true
		}
		seen[int64(num)] = struct{}{}
	}
	return false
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
	lists := [][]int32{{10, 15, 3, 7}, {10, 15, 3, 7}, {1, 2, 3, 9}, {4, 4}, {-1, 5, 10}, {}, {5}}
	targets := []int32{17, 19, 8, 8, 4, 10, 5}
	expected := []bool{true, false, false, true, true, false, false}
	notes := []string{"standard case (10 + 7)", "no pair exists", "no pair exists", "duplicate numbers forming the sum",
		"negative numbers", "empty list", "a single element cannot pair with itself"}
	number := 0
	for i := range lists {
		number++
		result := HasTwoSum(lists[i], targets[i])
		check(number, result == expected[i], fmt.Sprintf("%s | Expected: %v, Got: %v", notes[i], expected[i], result))
	}

	number++
	check(number, !HasTwoSum([]int32{math.MaxInt32, math.MaxInt32}, -2) &&
		!HasTwoSum([]int32{math.MaxInt32, 1}, math.MinInt32) &&
		!HasTwoSum([]int32{math.MaxInt32, math.MaxInt32}, math.MaxInt32),
		"sums that would overflow an int are compared as longs, so no false positives")

	number++
	rng := rand.New(rand.NewSource(560))
	bad := 0
	for round := 0; round < 3000; round++ {
		nums := make([]int32, rng.Intn(10))
		for i := range nums {
			nums[i] = int32(rng.Intn(21) - 10)
		}
		k := int32(rng.Intn(31) - 15)
		oracle := false
		for i := 0; i < len(nums) && !oracle; i++ {
			for j := i + 1; j < len(nums); j++ {
				if nums[i]+nums[j] == k {
					oracle = true
					break
				}
			}
		}
		if HasTwoSum(nums, k) != oracle {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("3000 seeded random arrays match the O(n^2) pair check | Mismatches: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
