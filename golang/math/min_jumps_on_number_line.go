//go:build ignore

// This problem was asked by Flipkart.
//
// Starting from 0 on a number line, you would like to make a series of jumps that lead to the integer N.
//
// On the ith jump, you may move exactly i places to the left or right.
//
// Find a path with the fewest number of jumps required to get from 0 to N.

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
)

// MinJumpPath returns the signed jumps, e.g. [+1, +2, -3, +4] (jump i has size i and a direction), of a shortest
// path from 0 to n.
//
//  1. Reaching the distance |n| in k jumps, all to the right, covers 1 + 2 + ... + k = k(k+1)/2. Flipping
//     the direction of jump j changes the total by 2j, so with k jumps the reachable totals are exactly the
//     values k(k+1)/2 - 2 * (a subset sum of 1..k), which means: at least |n|, and with the same parity as |n|.
//  2. So take the smallest k with k(k+1)/2 >= |n| and (k(k+1)/2 - |n|) even. This needs at most two more
//     jumps than the first k that reaches |n|, and no smaller k can work (fewer jumps cannot reach |n| at all,
//     and a k with the wrong parity cannot hit it exactly).
//  3. The excess d = (k(k+1)/2 - |n|) / 2 must be formed as a subset of 1..k to flip: go from k down, taking
//     j whenever j <= what is still needed. For consecutive integers this greedy always lands exactly on d
//     (every value from 0 to the full sum is a subset sum).
//
// A negative n is the mirror image (all directions reversed); n = 0 needs no jumps. math.MinInt64 is
// rejected with an error (its absolute value does not fit in an int64). The returned path has about sqrt(2|n|)
// entries, so |n| must be small enough for that slice to fit in memory.
//
// Time Complexity: O(sqrt(|n|))
// Space Complexity: O(sqrt(|n|)) for the path
func MinJumpPath(n int64) ([]int64, error) {
	if n == math.MinInt64 {
		return nil, errors.New("n must be an integer with a representable absolute value")
	}
	target := abs64(n)
	k := 0
	var total int64
	for total < target || (total-target)%2 != 0 {
		k++
		total += int64(k)
	}
	flip := (total - target) / 2
	jumps := make([]int64, k) // jumps[i] is jump number i + 1
	for size := k; size >= 1; size-- {
		if int64(size) <= flip {
			flip -= int64(size)
			jumps[size-1] = -int64(size)
		} else {
			jumps[size-1] = int64(size)
		}
	}
	if n < 0 {
		for i := 0; i < k; i++ {
			jumps[i] = -jumps[i]
		}
	}
	return jumps, nil
}

func abs64(v int64) int64 {
	if v < 0 {
		return -v
	}
	return v
}

// MinJumpCountByBfs is an independent oracle: breadth-first over the set of reachable positions after
// 1, 2, 3, ... jumps.
func MinJumpCountByBfs(n int64) int {
	positions := map[int64]struct{}{0: {}}
	jumps := 0
	for {
		if _, ok := positions[n]; ok {
			return jumps
		}
		jumps++
		next := map[int64]struct{}{}
		for p := range positions {
			next[p+int64(jumps)] = struct{}{}
			next[p-int64(jumps)] = struct{}{}
		}
		positions = next
	}
}

func isValidPath(path []int64, n int64) bool {
	var sum int64
	for i, step := range path {
		if abs64(step) != int64(i+1) {
			return false
		}
		sum += step
	}
	return sum == n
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
	testCases := [][2]int64{{0, 0}, {1, 1}, {2, 3}, {3, 2}, {4, 3}, {5, 5}, {6, 3}, {7, 5}, {8, 4}, {9, 5}, {10, 4},
		{-3, 2}, {-7, 5}}
	number := 0
	for _, testCase := range testCases {
		number++
		n := testCase[0]
		path, _ := MinJumpPath(n)
		valid := isValidPath(path, n)
		check(number, int64(len(path)) == testCase[1] && len(path) == MinJumpCountByBfs(abs64(n)) && valid,
			fmt.Sprintf("N=%d | Expected %d jumps, Got: %v", n, testCase[1], path))
	}

	number++
	bad := []int64{}
	for n := int64(-120); n <= 120; n++ {
		path, _ := MinJumpPath(n)
		if !isValidPath(path, n) || len(path) != MinJumpCountByBfs(abs64(n)) {
			bad = append(bad, n)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("every N from -120 to 120: a valid path (jump i has size i, total is N) with the "+
		"fewest jumps found by breadth-first search | Bad: %v", bad[:min(5, len(bad))]))

	number++
	big := int64(1_000_000_000_000 + 7)
	bigPath, _ := MinJumpPath(big)
	check(number, isValidPath(bigPath, big) && len(bigPath) < 1_500_000,
		fmt.Sprintf("N = 10^12 + 7 in O(sqrt N) steps: %d jumps, valid", len(bigPath)))

	// Python checks that non-integers (2.5, "3", None, True) raise ValueError; Go's type system rules those
	// out, so the nearest meaningful check is the one unrepresentable int64 value.
	number++
	_, err := MinJumpPath(math.MinInt64)
	check(number, err != nil, "math.MinInt64 (absolute value not representable) returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
