//go:build ignore

// This problem was asked by Microsoft.
//
// Given an unsorted array of integers, find the length of the longest
// consecutive elements sequence.
//
// For example, given [100, 4, 200, 1, 3, 2], the longest consecutive
// element sequence is [1, 2, 3, 4]. Return its length: 4.
//
// Your algorithm should run in O(n) complexity.
//
// This problem was asked by Facebook.
//
// Given a list of integers L, find the maximum length of a sequence of consecutive numbers that can be formed using elements from L.
//
// For example, given L = [5, 2, 99, 3, 4, 1, 100], return 5 as we can build a sequence [1, 2, 3, 4, 5] which has length 5.

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"sort"
)

// LongestConsecutive returns the length of the longest run of consecutive integers in nums.
//
// Put every number in a set for O(1) membership checks, then only start counting a run from numbers that
// are the start of a run (i.e. num - 1 is not in the set). Without that guard, every member of a
// run of length k would independently walk the whole run, degrading to O(n^2) in the worst case (e.g. a
// fully consecutive input) despite looking like an O(n) algorithm. Values are kept as int64 so the probes
// for num - 1 and num + 1 cannot overflow at the int32 limits.
//
// Time Complexity: O(n) -- each number is the start of a walked run at most once across the whole function
// Space Complexity: O(n), for the set
func LongestConsecutive(nums []int32) int {
	numSet := map[int64]struct{}{}
	for _, num := range nums {
		numSet[int64(num)] = struct{}{}
	}
	longest := 0
	for num := range numSet {
		if _, ok := numSet[num-1]; !ok {
			length := 1
			current := num
			for {
				if _, ok := numSet[current+1]; !ok {
					break
				}
				current++
				length++
			}
			if length > longest {
				longest = length
			}
		}
	}
	return longest
}

// LongestConsecutiveBySorting is an independent oracle: sort the distinct values and take the longest run of +1 steps.
func LongestConsecutiveBySorting(nums []int32) int {
	seen := map[int32]struct{}{}
	var distinct []int32
	for _, num := range nums {
		if _, ok := seen[num]; !ok {
			seen[num] = struct{}{}
			distinct = append(distinct, num)
		}
	}
	sort.Slice(distinct, func(i, j int) bool { return distinct[i] < distinct[j] })
	best := 0
	if len(distinct) > 0 {
		best = 1
	}
	run := best
	for i := 1; i < len(distinct); i++ {
		if int64(distinct[i]) == int64(distinct[i-1])+1 {
			run++
		} else {
			run = 1
		}
		if run > best {
			best = run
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
		{100, 4, 200, 1, 3, 2},
		{},
		{1},
		{1, 2, 0, 1},                        // duplicates don't inflate the count
		{9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6}, // -1..1 is a 3-run; 3..9 is a 7-run
		{5, 4, 3, 2, 1},                     // already consecutive, unordered input
	}
	expecteds := []int{4, 0, 1, 3, 7, 5}
	for i := range inputs {
		result := LongestConsecutive(inputs[i])
		check(i+1, result == expecteds[i], fmt.Sprintf("nums=%v | Expected: %d, Got: %d", inputs[i], expecteds[i], result))
	}

	// --- second prompt: the same problem (p373) ---
	result := LongestConsecutive([]int32{5, 2, 99, 3, 4, 1, 100})
	check(7, result == 5, fmt.Sprintf("second prompt: [5, 2, 99, 3, 4, 1, 100] builds 1..5 | Expected: 5, Got: %d", result))

	rng := rand.New(rand.NewSource(373))
	bad := 0
	for round := 0; round < 2000; round++ {
		nums := make([]int32, rng.Intn(19))
		for i := range nums {
			nums[i] = int32(rng.Intn(25) - 12)
		}
		if LongestConsecutive(nums) != LongestConsecutiveBySorting(nums) {
			bad++
		}
	}
	check(8, bad == 0, fmt.Sprintf("2000 seeded random lists (duplicates, negatives) match the sorting method | Bad: %d", bad))

	check(9, LongestConsecutive([]int32{math.MaxInt32, math.MinInt32, math.MaxInt32 - 1}) == 2 &&
		LongestConsecutive([]int32{math.MinInt32, math.MinInt32 + 1, math.MinInt32 + 2}) == 3,
		"extreme int values do not overflow when probing num - 1 and num + 1")

	if failures > 0 {
		os.Exit(1)
	}
}
