//go:build ignore

// This problem was asked by Facebook.
//
// Given an array of integers in which two elements appear exactly once and
// all other elements appear exactly twice, find the two elements that
// appear only once.
//
// For example, given the array [2, 4, 6, 8, 10, 2, 6, 10], return 4 and 8.
// The order does not matter.
//
// Follow-up: Can you do this in linear time and constant space?

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// FindTwoSingles finds the two elements that appear only once (every other element appears exactly twice).
//
// Linear time, constant space (this is the follow-up solution). XOR of the whole array cancels every pair
// and leaves a ^ b, where a and b are the two singles; a != b so that value is non-zero. Any set bit of
// a ^ b is a bit where a and b differ, so use the lowest set bit to split the numbers into two groups: those
// with the bit set and those without. a and b land in different groups, and every duplicate pair stays
// together in one group, so XOR-ing each group separately cancels the pairs and leaves exactly one single per
// group.
//
// Returns the two numbers as a 2-element slice sorted ascending (the order is arbitrary in the prompt;
// sorting makes the result deterministic). Works for any int32 values, negatives included (int32 mirrors
// Java's int, so the lowest set bit may be the sign bit). If the input does not follow the rule the result
// is unspecified.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func FindTwoSingles(nums []int32) []int32 {
	var xorAll int32
	for _, num := range nums {
		xorAll ^= num
	}

	lowestBit := xorAll & -xorAll

	var a, b int32
	for _, num := range nums {
		if num&lowestBit != 0 {
			a ^= num
		} else {
			b ^= num
		}
	}
	return []int32{min(a, b), max(a, b)}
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
		{2, 4, 6, 8, 10, 2, 6, 10},
		{1, 2},
		{0, 1}, // one single is 0
		{5, 5, 3, 9, 3, 7},
		{-1, 2, -1, 3}, // negative duplicates
		{-4, 6, 6, 8},  // negative single
		{1, 1, 2, 2, 3, 4, 3, 5},
	}
	expected := [][]int32{{4, 8}, {1, 2}, {0, 1}, {7, 9}, {2, 3}, {-4, 8}, {4, 5}}

	number := 0
	for i := range inputs {
		number++
		result := FindTwoSingles(inputs[i])
		check(number, slices.Equal(result, expected[i]),
			fmt.Sprintf("nums=%v | Expected: %v, Got: %v", inputs[i], expected[i], result))
	}

	number++
	check(number, slices.Equal(FindTwoSingles([]int32{math.MinInt32, 7, 7, math.MaxInt32}), []int32{math.MinInt32, math.MaxInt32}) &&
		slices.Equal(FindTwoSingles([]int32{-5, math.MinInt32, -5, 3}), []int32{math.MinInt32, 3}),
		"Integer.MIN_VALUE and MAX_VALUE as singles (lowest set bit may be the sign bit)")

	number++
	rng := rand.New(rand.NewSource(34))
	randomValue := func() int32 {
		if rng.Intn(3) == 0 {
			return int32(rng.Intn(21) - 10)
		}
		return int32(rng.Uint32())
	}
	bad := 0
	for round := 0; round < 2000; round++ {
		used := map[int32]struct{}{}
		var list []int32
		singles := make([]int32, 0, 2)
		for len(singles) < 2 {
			v := randomValue()
			if _, dup := used[v]; !dup {
				used[v] = struct{}{}
				singles = append(singles, v)
				list = append(list, v)
			}
		}
		pairs := rng.Intn(10)
		for p := 0; p < pairs; p++ {
			v := randomValue()
			if _, dup := used[v]; !dup {
				used[v] = struct{}{}
				list = append(list, v, v)
			}
		}
		rng.Shuffle(len(list), func(i, j int) { list[i], list[j] = list[j], list[i] })
		slices.Sort(singles)
		if !slices.Equal(FindTwoSingles(list), singles) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("2000 seeded random shuffled arrays match the planted singles | Mismatches: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
