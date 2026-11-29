//go:build ignore

// This problem was asked by Yelp.
//
// You are given an array of integers, where each element represents the
// maximum number of steps that can be jumped going forward from that
// element. Write a function to return the minimum number of jumps you must
// take in order to get from the start to the end of the array.
//
// For example, given [6, 2, 4, 0, 5, 1, 1, 4, 2, 9], you should return 2,
// as the optimal solution involves jumping from 6 to 5, and then from 5 to 9

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
)

// MinJumps is a greedy, a breadth-first search in disguise. The indices reachable in exactly j jumps form a
// contiguous range. Scan once while tracking currentEnd, the last index reachable with the jumps used so
// far, and farthest, the furthest index reachable with one more jump from anything seen. On arriving at
// currentEnd (and not yet at the last index) one more jump is unavoidable, and the new range ends at
// farthest. If the scan reaches an index beyond what any earlier index could reach, the end is
// unreachable.
//
// Returns ok=false (the Python None) when the last index cannot be reached. Slices of length 0 or 1
// need 0 jumps.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func MinJumps(nums []int) (jumps int, ok bool) {
	last := len(nums) - 1
	if last <= 0 {
		return 0, true
	}

	currentEnd := 0
	farthest := 0
	for i := 0; i < len(nums); i++ {
		if i > farthest {
			return 0, false
		}
		farthest = max(farthest, i+nums[i])
		if i == currentEnd && i < last {
			jumps++
			currentEnd = farthest
			if currentEnd >= last {
				return jumps, true
			}
		}
	}
	if currentEnd >= last {
		return jumps, true
	}
	return 0, false
}

// MinJumpsDp is an independent oracle: dp[i] = fewest jumps to reach index i, relaxing every earlier
// index. Returns ok=false when the last index is unreachable.
func MinJumpsDp(nums []int) (int, bool) {
	n := len(nums)
	if n <= 1 {
		return 0, true
	}
	const unreachable = math.MaxInt32
	best := make([]int, n)
	for i := range best {
		best[i] = unreachable
	}
	best[0] = 0
	for i := 0; i < n; i++ {
		if best[i] == unreachable {
			continue
		}
		limit := min(n, i+nums[i]+1)
		for j := i + 1; j < limit; j++ {
			best[j] = min(best[j], best[i]+1)
		}
	}
	if best[n-1] == unreachable {
		return 0, false
	}
	return best[n-1], true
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

// jumpsString renders a result the way Java prints an Integer (null for unreachable).
func jumpsString(jumps int, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprint(jumps)
}

func main() {
	type expectation struct {
		jumps int
		ok    bool
	}
	inputs := [][]int{
		{6, 2, 4, 0, 5, 1, 1, 4, 2, 9},
		{},
		{0},
		{5},
		{1, 1, 1, 1},
		{2, 3, 1, 1, 4},
		{0, 1},    // stuck at the start
		{1, 0, 1}, // blocked by a zero
		{3, 2, 1, 0, 4},
		{10, 0, 0, 0, 0}, // one big jump
		{1, 2, 3, 4, 5},
	}
	expected := []expectation{{2, true}, {0, true}, {0, true}, {0, true}, {3, true}, {2, true}, {}, {}, {},
		{1, true}, {3, true}}

	testNumber := 0
	for i := range inputs {
		testNumber++
		jumps, ok := MinJumps(inputs[i])
		check(testNumber, jumps == expected[i].jumps && ok == expected[i].ok,
			fmt.Sprintf("nums=%v | Expected: %s, Got: %s", inputs[i],
				jumpsString(expected[i].jumps, expected[i].ok), jumpsString(jumps, ok)))
	}

	testNumber++
	rng := rand.New(rand.NewSource(64))
	var bad []string
	sawUnreachable := false
	sawReachable := false
	for round := 0; round < 600; round++ {
		nums := make([]int, rng.Intn(13))
		for i := range nums {
			nums[i] = rng.Intn(5)
		}
		jumps, ok := MinJumps(nums)
		if !ok {
			sawUnreachable = true
		} else {
			sawReachable = true
		}
		dpJumps, dpOk := MinJumpsDp(nums)
		if jumps != dpJumps || ok != dpOk {
			bad = append(bad, fmt.Sprint(nums))
		}
	}
	allOk := len(bad) == 0 && sawUnreachable && sawReachable
	check(testNumber, allOk,
		fmt.Sprintf("600 seeded random arrays match the O(n^2) DP (reachable and unreachable both occur) | Bad: %v",
			bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
