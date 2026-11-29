//go:build ignore

// This problem was asked by Facebook.
//
// There is an N by M matrix of zeroes. Given N and M, write a function to
// count the number of ways of starting at the top-left corner and getting
// to the bottom-right corner. You can only move right or down.
//
// For example, given a 2 by 2 matrix, you should return 2, since there are
// two ways to get to the bottom-right:
//
// Right, then down
// Down, then right
// Given a 5 by 5 matrix, there are 70 ways to get to the bottom-right.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"os"
)

// Sentinel errors so the tests can tell the failure kinds apart (Java: ArithmeticException vs
// IllegalArgumentException).
var (
	errOverflow = errors.New("result exceeds the int64 range")
	errInvalid  = errors.New("n and m must be at least 1")
)

// UniquePaths: the number of ways to reach cell (r, c) is the number of ways to reach the cell above it plus the
// number of ways to reach the cell to its left (those are the only two moves that lead here). Row 0 and column 0
// can only be reached one way each (a straight line of rights or downs), seeding the DP.
//
// Only the previous row is ever needed, so the table collapses to a single rolling row of width m.
//
// The answer is C(n + m - 2, n - 1); it is an int64, and an overflow check turns a result beyond the int64 range
// into errOverflow instead of a silent wrap. n and m must be at least 1 (errInvalid otherwise; the Python
// version returns 1 for n = 0 and raises IndexError for m = 0, neither of which is a meaningful grid).
//
// Time Complexity: O(n * m)
// Space Complexity: O(m)
func UniquePaths(n, m int) (int64, error) {
	if n < 1 || m < 1 {
		return 0, errInvalid
	}
	row := make([]int64, m)
	for i := range row {
		row[i] = 1
	}
	for r := 1; r < n; r++ {
		for c := 1; c < m; c++ {
			if row[c] > math.MaxInt64-row[c-1] {
				return 0, errOverflow
			}
			row[c] += row[c-1]
		}
	}
	return row[m-1], nil
}

// UniquePathsBinomial is an independent oracle: the closed form C(n + m - 2, n - 1) with exact big integers.
func UniquePathsBinomial(n, m int) *big.Int {
	result := big.NewInt(1)
	k := min(n, m) - 1
	top := n + m - 2
	for i := 1; i <= k; i++ {
		result.Mul(result, big.NewInt(int64(top-k+i)))
		result.Quo(result, big.NewInt(int64(i)))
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
	cases := [][]int{
		{2, 2, 2},
		{5, 5, 70},
		{1, 1, 1},  // single cell, already at destination
		{1, 5, 1},  // single row -- only one path (all rights)
		{5, 1, 1},  // single column -- only one path (all downs)
		{3, 7, 28}, // C(8,2) = 28
	}
	number := 0
	for _, c := range cases {
		number++
		result, err := UniquePaths(c[0], c[1])
		check(number, err == nil && result == int64(c[2]), fmt.Sprintf("UniquePaths(%d, %d) | Expected: %d, Got: %d",
			c[0], c[1], c[2], result))
	}

	number++
	mismatches := 0
	for n := 1; n <= 30; n++ {
		for m := 1; m <= 30; m++ {
			got, err := UniquePaths(n, m)
			if err != nil || big.NewInt(got).Cmp(UniquePathsBinomial(n, m)) != 0 {
				mismatches++
			}
		}
	}
	check(number, mismatches == 0, fmt.Sprintf("every n, m in 1..30 matches the closed form C(n + m - 2, n - 1) | "+
		"Mismatches: %d", mismatches))

	number++
	_, err := UniquePaths(70, 70)
	overflowDetected := errors.Is(err, errOverflow)
	_, err = UniquePaths(0, 3)
	invalidRejected := errors.Is(err, errInvalid)
	got, err := UniquePaths(34, 34)
	binomial := UniquePathsBinomial(34, 34)
	largestFits := err == nil && binomial.IsInt64() && got == binomial.Int64()
	check(number, overflowDetected && invalidRejected && largestFits,
		"a result beyond the int64 range returns an overflow error, C(66, 33) still fits, "+
			"and n < 1 returns an invalid-argument error")

	if failures > 0 {
		os.Exit(1)
	}
}
