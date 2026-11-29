//go:build ignore

// This problem was asked by Facebook.
//
// Given a circular array, compute its maximum subarray sum in O(n) time. A
// subarray can be empty, and in this case the sum is 0.
//
// For example, given [8, -1, 3, 4], return 15 as we choose the numbers 3,
// 4, and 8 where the 8 is obtained from wrapping around.
//
// Given [-4, 5, 1, 0], return 6 as we choose the numbers 5 and 1

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// MaxCircularSubarraySum returns the maximum circular subarray sum.
//
// A best circular subarray is either an ordinary one, or one that wraps around the ends; the elements it
// leaves out form an ordinary contiguous block in the middle. Maximising the wrapped sum is therefore
// total - (minimum ordinary subarray sum). So run Kadane twice, once for the maximum and once for the
// minimum, with empty subarrays allowed (each starts from 0), and take max(maxSum, total - minSum).
//
// Empty is allowed, so the answer is never negative: with all-negative input the minimum block is the
// whole array and the wrapped candidate is 0, matching the empty subarray. A subarray never uses an element
// twice, since it excludes the (possibly empty) middle block.
//
// Sums are computed in int64, so int inputs of any realistic length cannot overflow.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func MaxCircularSubarraySum(nums []int) int64 {
	var total, maxEnding, minEnding, maxSum, minSum int64
	for _, v := range nums {
		x := int64(v)
		total += x
		maxEnding = max(0, maxEnding+x)
		minEnding = min(0, minEnding+x)
		maxSum = max(maxSum, maxEnding)
		minSum = min(minSum, minEnding)
	}
	return max(maxSum, total-minSum)
}

// MaxCircularSubarraySumBruteForce is an independent oracle: every start and every length 0..n,
// wrapping with modulo.
func MaxCircularSubarraySumBruteForce(nums []int) int64 {
	n := len(nums)
	var best int64
	for start := 0; start < n; start++ {
		var running int64
		for length := 0; length < n; length++ {
			running += int64(nums[(start+length)%n])
			best = max(best, running)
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
	inputs := [][]int{
		{8, -1, 3, 4},
		{-4, 5, 1, 0},
		{-3, -1, -2}, // empty subarray beats any negative one
		{},
		{5},
		{-5},
		{1, 2, 3},  // the whole circle
		{5, -3, 5}, // wraps: 5 + 5
		{3, -2, 2, -3},
		{-2, 4, -5, 4, -5, 9, 4}, // 9 + 4 + (wrap) 4 + ... hand-checked below
	}
	expecteds := []int64{15, 6, 0, 0, 5, 0, 6, 10, 3, 15}

	testNumber := 0
	for i := range inputs {
		testNumber++
		result := MaxCircularSubarraySum(inputs[i])
		check(testNumber, result == expecteds[i],
			fmt.Sprintf("nums=%v | Expected: %d, Got: %d", inputs[i], expecteds[i], result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(15))
	bad := 0
	for round := 0; round < 600; round++ {
		nums := make([]int, rng.Intn(11))
		for i := range nums {
			nums[i] = rng.Intn(13) - 6
		}
		if MaxCircularSubarraySum(nums) != MaxCircularSubarraySumBruteForce(nums) {
			bad++
		}
	}
	check(testNumber, bad == 0, fmt.Sprintf("600 seeded random arrays match the circular brute force | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
