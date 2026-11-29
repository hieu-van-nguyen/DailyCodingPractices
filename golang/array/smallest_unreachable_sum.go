//go:build ignore

// This problem was asked by Amazon.
//
// Given a sorted array, find the smallest positive integer that is not the
// sum of a subset of the array.
//
// For example, for the input [1, 2, 3, 10], you should return 7.
//
// Do this in O(N) time

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"sort"
)

// SmallestUnreachableSum keeps reach = the smallest positive integer not yet buildable, i.e. every sum
// 1..reach-1 can be formed from the elements seen so far. The next element x (sorted, so no later one is
// smaller) either extends that range or doesn't:
//   - x <= reach: x together with the sums 1..reach-1 reaches every value up to reach - 1 + x, so
//     reach grows by x;
//   - x > reach: nothing at all can form reach (every remaining element is larger), so the
//     answer is reach.
//
// Starting from reach = 1, the final value is the answer. The result is an int64 (the sum of the
// elements can exceed the int32 range).
//
// The slice must be sorted ascending and contain no negative numbers (zeros are harmless and ignored);
// otherwise an error is returned.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func SmallestUnreachableSum(sortedNums []int32) (int64, error) {
	var previous int32
	for _, x := range sortedNums {
		if x < 0 || x < previous {
			return 0, errors.New("array must be sorted ascending and non-negative")
		}
		previous = x
	}

	var reach int64 = 1
	for _, x := range sortedNums {
		if int64(x) > reach {
			break
		}
		reach += int64(x)
	}
	return reach, nil
}

// SmallestUnreachableSumBruteForce is an independent oracle: build every subset sum, then find the first
// missing positive integer.
func SmallestUnreachableSumBruteForce(nums []int32) int64 {
	sums := map[int64]struct{}{0: {}}
	for _, x := range nums {
		shifted := make(map[int64]struct{}, len(sums))
		for s := range sums {
			shifted[s+int64(x)] = struct{}{}
		}
		for s := range shifted {
			sums[s] = struct{}{}
		}
	}
	var candidate int64 = 1
	for {
		if _, ok := sums[candidate]; !ok {
			return candidate
		}
		candidate++
	}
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
		{1, 2, 3, 10},
		{},
		{1},
		{2}, // 1 can't be formed
		{1, 1, 1, 1},
		{1, 2, 4, 8},
		{1, 2, 5, 10, 20, 40},
		{1, 3, 6, 10, 11, 15},
		{0, 0, 1, 2},
		{1, 1, 3, 4},
	}
	expecteds := []int64{7, 1, 2, 1, 5, 16, 4, 2, 4, 10}

	number := 0
	for i := range inputs {
		number++
		result, err := SmallestUnreachableSum(inputs[i])
		check(number, err == nil && result == expecteds[i],
			fmt.Sprintf("nums=%v | Expected: %d, Got: %d", inputs[i], expecteds[i], result))
	}

	number++
	rng := rand.New(rand.NewSource(44))
	bad := 0
	for round := 0; round < 500; round++ {
		nums := make([]int32, rng.Intn(10))
		for i := range nums {
			nums[i] = int32(rng.Intn(13))
		}
		sort.Slice(nums, func(a, b int) bool { return nums[a] < nums[b] })
		got, err := SmallestUnreachableSum(nums)
		if err != nil || got != SmallestUnreachableSumBruteForce(nums) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("500 seeded random sorted arrays match the subset-sum oracle | Bad: %d", bad))

	badInputs := [][]int32{{3, 1, 2}, {-1, 2}}
	for _, badInput := range badInputs {
		number++
		if _, err := SmallestUnreachableSum(badInput); err == nil {
			check(number, false, fmt.Sprintf("%v | Expected: error", badInput))
		} else {
			check(number, true, fmt.Sprintf("invalid input %v returns an error", badInput))
		}
	}

	if failures > 0 {
		os.Exit(1)
	}
}
