//go:build ignore

// This problem was asked by Apple.
//
// Suppose you have a multiplication table that is N by N. That is, a 2D
// array where the value at the i-th row and j-th column is (i + 1) *
// (j + 1) (if 0-indexed) or i * j (if 1-indexed).
//
// Given integers N and X, write a function that returns the number of
// times X appears as a value in an N by N multiplication table.
//
// For example, given N = 6 and X = 12, you should return 4, since the
// multiplication table looks like this:
//
// 1  2  3  4  5  6
// 2  4  6  8  10 12
// 3  6  9  12 15 18
// 4  8  12 16 20 24
// 5  10 15 20 25 30
// 6  12 18 24 30 36
//
// And there are 4 12's in the table.

package main

import (
	"fmt"
	"os"
)

// CountOccurrences: a cell (i, j) with 1 <= i, j <= n holds value i * j. X appears once for every divisor pair
// (i, j) of X where both i and j are at most n -- so instead of scanning the whole n*n table, scan only the
// divisors i of X in [1, n] and check whether the matching co-divisor X / i also fits within n. A non-positive x
// (or n) gives 0.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func CountOccurrences(n, x int64) int64 {
	if x <= 0 {
		return 0
	}

	var count int64
	for i := int64(1); i <= n; i++ {
		if x%i == 0 {
			j := x / i
			if j <= n {
				count++
			}
		}
	}
	return count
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
	testCases := [][3]int64{
		{6, 12, 4},
		{6, 1, 1},  // only (1,1)
		{6, 36, 1}, // only (6,6)
		{6, 37, 0}, // not achievable within a 6x6 table
		{1, 1, 1},  // trivial 1x1 table
		{10, 0, 0}, // X <= 0 can never appear (table values start at 1)
	}

	for i, testCase := range testCases {
		n, x, expected := testCase[0], testCase[1], testCase[2]
		result := CountOccurrences(n, x)
		check(i+1, result == expected, fmt.Sprintf("CountOccurrences(n=%d, x=%d) | Expected: %d, Got: %d", n, x, expected, result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
