//go:build ignore

// This problem was asked by Goldman Sachs.
//
// You are given N identical eggs and access to a building with k floors.
// Your task is to find the lowest floor that will cause an egg to break, if
// dropped from that floor. Once an egg breaks, it cannot be dropped again.
// If an egg breaks when dropped from the xth floor, you can assume it will
// also break when dropped from any floor greater than x.
//
// Write an algorithm that finds the minimum number of trial drops it will
// take, in the worst case, to identify this floor.
//
// For example, if N = 1 and k = 5, we will need to try dropping the egg at
// every floor, beginning with the first, until we reach the fifth floor, so
// our solution will be 5.

package main

import (
	"errors"
	"fmt"
	"os"
)

// MinTrials turns the question around: with m drops and e eggs, how many floors can be resolved? Let f(m, e) be
// that number. Drop an egg from some floor: if it breaks, the floors below are still to be settled with m - 1
// drops and e - 1 eggs; if it survives, the floors above with m - 1 drops and e eggs; and the floor dropped
// from is settled by this very drop:
//
//	f(m, e) = f(m - 1, e - 1) + f(m - 1, e) + 1
//
// The answer is the smallest m with f(m, eggs) >= floors. The count grows quickly, so m stays small: at most
// floors, and about log2(floors) for plenty of eggs. Only one row of f is kept, updated for
// increasing m. (Having more eggs than floors never helps, so the row length is capped at floors;
// this only avoids allocating a huge array for absurd egg counts.)
//
// Returns 0 for 0 floors. Returns an error if eggs < 1 or floors < 0.
//
// Time Complexity: O(eggs * m) where m is the answer (m <= floors)
// Space Complexity: O(eggs)
func MinTrials(eggs, floors int) (int, error) {
	if eggs < 1 || floors < 0 {
		return 0, errors.New("need at least one egg and a non-negative number of floors")
	}

	usable := max(1, min(eggs, floors))
	covered := make([]int64, usable+1) // covered[e] = floors resolvable with the current m drops and e eggs
	drops := 0
	for covered[usable] < int64(floors) {
		drops++
		for e := usable; e > 0; e-- {
			covered[e] = covered[e-1] + covered[e] + 1
		}
	}
	return drops, nil
}

// MinTrialsClassic is an independent oracle: the textbook O(eggs * floors^2) DP, choosing the floor to drop
// from and taking the worse of (egg breaks, egg survives).
func MinTrialsClassic(eggs, floors int) int {
	table := make([][]int, eggs+1)
	for i := range table {
		table[i] = make([]int, floors+1)
	}
	for f := 1; f <= floors; f++ {
		table[1][f] = f
	}
	for e := 2; e <= eggs; e++ {
		for f := 1; f <= floors; f++ {
			best := int(^uint(0) >> 1)
			for x := 1; x <= f; x++ {
				best = min(best, max(table[e-1][x-1], table[e][f-x]))
			}
			table[e][f] = 1 + best
		}
	}
	if eggs >= 1 {
		return table[eggs][floors]
	}
	return 0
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
	cases := [][3]int{
		{1, 5, 5}, // prompt example: linear search
		{1, 1, 1},
		{1, 100, 100},
		{2, 36, 8},   // 1 + 2 + ... + 8 = 36
		{2, 100, 14}, // the well-known answer
		{3, 14, 4},
		{2, 1, 1},
		{5, 0, 0},
		{10, 100, 7},    // enough eggs for plain binary search: ceil(log2(101)) = 7
		{100, 1000, 10}, // still binary search: ceil(log2(1001)) = 10
	}

	number := 0
	for _, c := range cases {
		number++
		result, _ := MinTrials(c[0], c[1])
		check(number, result == c[2], fmt.Sprintf("eggs=%d, floors=%d | Expected: %d, Got: %d", c[0], c[1], c[2], result))
	}

	number++
	bad := ""
	for e := 1; e <= 5; e++ {
		for f := 0; f <= 30; f++ {
			got, _ := MinTrials(e, f)
			if got != MinTrialsClassic(e, f) {
				bad += fmt.Sprintf("(%d, %d) ", e, f)
			}
		}
	}
	check(number, bad == "", "eggs 1..5, floors 0..30 match the O(N k^2) textbook DP | Bad: "+bad)

	number++
	r, _ := MinTrials(2, 1_000_000_000)
	result := int64(r)
	ok := result*(result+1)/2 >= 1_000_000_000 && 1_000_000_000 > (result-1)*result/2
	check(number, ok, fmt.Sprintf("two eggs, a billion floors: smallest m with m(m+1)/2 >= k | Got: %d", result))

	invalid := [][2]int{{0, 5}, {2, -1}}
	for _, c := range invalid {
		number++
		if _, err := MinTrials(c[0], c[1]); err == nil {
			check(number, false, fmt.Sprintf("eggs=%d, floors=%d | Expected: error", c[0], c[1]))
		} else {
			check(number, true, fmt.Sprintf("eggs=%d, floors=%d returns an error", c[0], c[1]))
		}
	}

	if failures > 0 {
		os.Exit(1)
	}
}
