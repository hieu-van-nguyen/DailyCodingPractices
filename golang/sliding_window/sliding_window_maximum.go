//go:build ignore

// This problem was asked by Google.
//
// Given an array of integers and a number k, where 1 <= k <= length of the
// array, compute the maximum values of each subarray of length k.
//
// For example, given array = [10, 5, 2, 7, 8, 7] and k = 3, we should get:
// [10, 7, 8, 8], since:
//
// 10 = max(10, 5, 2)
// 7 = max(5, 2, 7)
// 8 = max(2, 7, 8)
// 8 = max(7, 8, 7)
//
// Do this in O(n) time and O(k) space. You can modify the input array
// in-place and you do not need to store the results. You can simply print
// them out as you compute them.

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// SlidingWindowMaximum uses a monotonic decreasing deque of indices: before adding the current index, pop
// from the back any indices whose values are <= the current value (they can never be the max again while
// the current value is in the window). Pop from the front any index that has fallen out of the window (done
// before the push, so at most k indices are ever held). The front of the deque is always the max for the
// current window. The deque is a small circular buffer of capacity k, so the working space really is O(k).
//
// Returns an empty slice for an empty input, k <= 0, or k larger than the slice.
//
// Time Complexity: O(n) - each index is pushed and popped at most once
// Space Complexity: O(k) working space (the deque holds at most k indices); the returned slice is
// O(n-k+1) and not counted toward the problem's O(k) bound
func SlidingWindowMaximum(nums []int, k int) []int {
	if len(nums) == 0 || k <= 0 || k > len(nums) {
		return []int{}
	}

	window := make([]int, k) // circular buffer of indices, values in decreasing order
	head := 0
	size := 0
	result := make([]int, len(nums)-k+1)

	for i := 0; i < len(nums); i++ {
		if size > 0 && window[head] <= i-k { // front index has fallen out of the window
			head = (head + 1) % k
			size--
		}
		for size > 0 && nums[window[(head+size-1)%k]] <= nums[i] {
			size--
		}
		window[(head+size)%k] = i
		size++

		if i >= k-1 {
			result[i-k+1] = nums[window[head]]
		}
	}

	return result
}

// SlidingWindowMaximumBruteForce is an independent oracle: scan every window.
func SlidingWindowMaximumBruteForce(nums []int, k int) []int {
	if len(nums) == 0 || k <= 0 || k > len(nums) {
		return []int{}
	}
	result := make([]int, len(nums)-k+1)
	for start := range result {
		m := nums[start]
		for i := start + 1; i < start+k; i++ {
			m = max(m, nums[i])
		}
		result[start] = m
	}
	return result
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
		{10, 5, 2, 7, 8, 7},
		{1, 2, 3, 4, 5},
		{5, 4, 3, 2, 1},
		{9},
		{4, 4, 4, 4},
		{1, 3, -1, -3, 5, 3, 6, 7},
	}
	ks := []int{3, 1, 5, 1, 2, 3}
	expecteds := [][]int{
		{10, 7, 8, 8},
		{1, 2, 3, 4, 5},
		{5},
		{9},
		{4, 4, 4},
		{3, 3, 5, 5, 6, 7},
	}

	number := 0
	for i := range inputs {
		number++
		result := SlidingWindowMaximum(slices.Clone(inputs[i]), ks[i])
		check(number, slices.Equal(result, expecteds[i]), fmt.Sprintf("Input: %v, k=%d | Expected: %v, Got: %v",
			inputs[i], ks[i], expecteds[i], result))
	}

	// Extra: degenerate arguments return an empty slice.
	number++
	check(number, len(SlidingWindowMaximum([]int{}, 3)) == 0 && len(SlidingWindowMaximum([]int{1, 2}, 0)) == 0 &&
		len(SlidingWindowMaximum([]int{1, 2}, 3)) == 0, "empty input, k <= 0 and k > n give an empty result")

	// Extra: seeded random arrays match the brute-force oracle (including negatives and extremes).
	number++
	rng := rand.New(rand.NewSource(71))
	bad := 0
	for round := 0; round < 1000; round++ {
		nums := make([]int, 1+rng.Intn(20))
		for i := range nums {
			nums[i] = rng.Intn(9) - 4
		}
		if round%50 == 0 {
			nums[0] = math.MinInt32
			nums[len(nums)-1] = math.MaxInt32
		}
		k := 1 + rng.Intn(len(nums))
		if !slices.Equal(SlidingWindowMaximum(nums, k), SlidingWindowMaximumBruteForce(nums, k)) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("1000 seeded random arrays match the brute-force oracle | Bad: %d", bad))

	// Extra: large input runs in linear time.
	number++
	n := 1_000_000
	big := make([]int, n)
	for i := range big {
		big[i] = i * 7919 % 10007
	}
	maxima := SlidingWindowMaximum(big, 1000)
	firstWindow := SlidingWindowMaximumBruteForce(big[0:1000], 1000)
	lastWindow := SlidingWindowMaximumBruteForce(big[n-1000:n], 1000)
	check(number, len(maxima) == n-999 && maxima[0] == firstWindow[0] && maxima[len(maxima)-1] == lastWindow[0],
		fmt.Sprintf("%d elements with a window of 1000 (first and last windows checked)", n))

	if failures > 0 {
		os.Exit(1)
	}
}
