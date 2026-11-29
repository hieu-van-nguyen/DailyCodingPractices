//go:build ignore

// This problem was asked by Google.
//
// Given an array of integers where every integer occurs three times except
// for one integer, which only occurs once, find and return the
// non-duplicated integer.
//
// For example, given [6, 1, 3, 3, 3, 6, 6], return 1. Given
// [13, 19, 13, 13], return 19.
//
// Do this in O(N) time and O(1) space.
//
// Note: the Python implementation assumes non-negative integers, because Python integers are
// arbitrary-precision and the bitwise trick below relies on a fixed-width two's-complement representation. The
// Go port uses 32-bit int32, which is exactly that fixed-width representation, so it also handles negative
// numbers.

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
)

// SingleNumber finds the integer that occurs once when every other integer occurs three times.
//
// Tracks, per bit position, how many numbers seen so far have that bit set -- but only modulo 3, using two
// accumulators instead of 32 separate counters. ones holds bits that have appeared exactly once (mod 3) since
// being last cleared; twos holds bits that have appeared exactly twice (mod 3). A bit cycles ones -> twos ->
// cleared as it's seen a 1st, 2nd, and 3rd time, so any bit still set in ones after processing every number
// belongs to the singleton.
//
// Supported range: any int32, negative values included. An empty slice returns 0 (as in the Python version);
// input that does not follow the three-times rule gives an unspecified result.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func SingleNumber(nums []int32) int32 {
	var ones, twos int32

	for _, num := range nums {
		ones = (ones ^ num) & ^twos
		twos = (twos ^ num) & ^ones
	}

	return ones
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
		{6, 1, 3, 3, 3, 6, 6},
		{13, 19, 13, 13},
		{0, 0, 0, 5},
		{42},
		{2, 2, 2, 7, 7, 7, 9},
	}
	expected := []int32{1, 19, 5, 42, 9}

	number := 0
	for i := range inputs {
		number++
		result := SingleNumber(inputs[i])
		check(number, result == expected[i],
			fmt.Sprintf("Input: %v | Expected: %d, Got: %d", inputs[i], expected[i], result))
	}

	number++
	check(number, SingleNumber([]int32{-7, -7, 4, -7}) == 4 &&
		SingleNumber([]int32{-3, 5, 5, 5, -3, -3, -2}) == -2 &&
		SingleNumber([]int32{math.MinInt32, 9, 9, 9}) == math.MinInt32 &&
		SingleNumber([]int32{math.MaxInt32, math.MaxInt32, -1, math.MaxInt32}) == -1 &&
		SingleNumber([]int32{}) == 0,
		"negative numbers, math.MinInt32 and the empty slice (a Go/Java extension of the non-negative Python version)")

	number++
	rng := rand.New(rand.NewSource(33))
	bad := 0
	for round := 0; round < 2000; round++ {
		var list []int32
		counts := map[int32]int{}
		single := int32(rng.Uint32())
		list = append(list, single)
		counts[single] = 1
		groups := rng.Intn(8)
		for g := 0; g < groups; g++ {
			var v int32
			if rng.Intn(4) == 0 {
				v = int32(rng.Intn(7) - 3)
			} else {
				v = int32(rng.Uint32())
			}
			if _, seen := counts[v]; seen {
				continue
			}
			counts[v] = 3
			list = append(list, v, v, v)
		}
		rng.Shuffle(len(list), func(i, j int) { list[i], list[j] = list[j], list[i] })
		var oracle int32
		for value, count := range counts {
			if count == 1 {
				oracle = value
			}
		}
		if SingleNumber(list) != oracle {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("2000 seeded random shuffled arrays match a frequency-map oracle | Mismatches: %d", bad))

	number++
	big := make([]int32, 3*50000+1)
	for i := 0; i < 50000; i++ {
		big[3*i] = int32(i)
		big[3*i+1] = int32(i)
		big[3*i+2] = int32(i)
	}
	big[len(big)-1] = 123456789
	check(number, SingleNumber(big) == 123456789, "150001 elements in one linear pass finds the single number")

	if failures > 0 {
		os.Exit(1)
	}
}
