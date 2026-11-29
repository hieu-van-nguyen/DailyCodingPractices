//go:build ignore

// This problem was asked by Amazon.
//
// Given an array of numbers, find the maximum sum of any contiguous
// subarray of the array.
//
// For example, given the array [34, -50, 42, 14, -5, 86], the maximum sum
// would be 137, since we would take elements 42, 14, -5, and 86.
//
// Given the array [-5, -1, -8, -9], the maximum sum would be 0, since we
// would not take any elements.
//
// Do this in O(N) time.

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
)

// MaxSubarraySum is Kadane's algorithm, with the empty subarray (sum 0) always available as a fallback per this
// problem's variant: at each position, either extend the best running subarray ending at the previous position,
// or -- if that running sum has gone negative -- abandon it and start fresh from 0 rather than from the current
// element, since even a single-element subarray isn't required to be taken. Sums are accumulated in an int64.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func MaxSubarraySum(nums []int32) int64 {
	var best, current int64
	for _, num := range nums {
		current = max(0, current+int64(num))
		best = max(best, current)
	}
	return best
}

// bruteForce is an independent oracle: try every contiguous subarray (including the empty one).
func bruteForce(nums []int32) int64 {
	var best int64
	for i := range nums {
		var sum int64
		for j := i; j < len(nums); j++ {
			sum += int64(nums[j])
			best = max(best, sum)
		}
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
	inputs := [][]int32{
		{34, -50, 42, 14, -5, 86},
		{-5, -1, -8, -9},
		{},
		{5},
		{-5},
		{1, 2, 3, 4},
	}
	expecteds := []int64{137, 0, 0, 5, 0, 10}

	for i := range inputs {
		result := MaxSubarraySum(inputs[i])
		check(i+1, result == expecteds[i], fmt.Sprintf("Input: %v | Expected: %d, Got: %d", inputs[i], expecteds[i], result))
	}

	rng := rand.New(rand.NewSource(7))
	bad := 0
	for round := 0; round < 2000; round++ {
		nums := make([]int32, rng.Intn(12))
		for i := range nums {
			nums[i] = int32(rng.Intn(41) - 20)
		}
		if MaxSubarraySum(nums) != bruteForce(nums) {
			bad++
		}
	}
	check(7, bad == 0, fmt.Sprintf("2000 seeded random arrays match the O(n^2) subarray enumeration | Mismatches: %d", bad))

	huge := make([]int32, 100_000)
	for i := range huge {
		huge[i] = math.MaxInt32
	}
	check(8, MaxSubarraySum(huge) == 100_000*int64(math.MaxInt32),
		fmt.Sprintf("sums far beyond the int32 range are accumulated in an int64 | Got: %d", MaxSubarraySum(huge)))

	if failures > 0 {
		os.Exit(1)
	}
}
