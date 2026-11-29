//go:build ignore

// This problem was asked by Alibaba.
//
// Given an even number (greater than 2), return two prime numbers whose sum
// will be equal to the given number.
//
// A solution will always exist. See Goldbach's conjecture.
//
// Example:
//
// Input: 4
// Output: 2 + 2 = 4
//
// If there are more than one solution possible, return the
// lexicographically smaller solution.
//
// If [a, b] is one solution with a <= b, and [c, d] is another solution
// with c <= d, then
//
// [a, b] < [c, d]
//
// If a < c OR a==c AND b < d.

package main

import (
	"errors"
	"fmt"
	"os"
	"slices"
)

// IsPrime is a trial-division primality test (odd divisors up to the square root).
//
// Time Complexity: O(sqrt(n))
// Space Complexity: O(1)
func IsPrime(n int64) bool {
	if n < 2 {
		return false
	}
	if n%2 == 0 {
		return n == 2
	}
	for divisor := int64(3); divisor*divisor <= n; divisor += 2 {
		if n%divisor == 0 {
			return false
		}
	}
	return true
}

// GoldbachPair iterates the smaller addend a upward from 2; the first a for
// which both a and n - a are prime is, by construction, the lexicographically
// smallest pair (smallest a wins, and b = n - a is then forced).
//
// Returns {a, n - a}, or a nil slice (and nil error) if no pair exists
// (unreachable if Goldbach's conjecture holds for n). Returns an error if n is
// not an even number greater than 2.
//
// Time Complexity: O(n * sqrt(n)) worst case (trial-division primality)
// Space Complexity: O(1)
func GoldbachPair(n int64) ([]int64, error) {
	if n <= 2 || n%2 != 0 {
		return nil, errors.New("n must be an even number greater than 2")
	}

	for a := int64(2); a <= n/2; a++ {
		if IsPrime(a) && IsPrime(n-a) {
			return []int64{a, n - a}, nil
		}
	}

	return nil, nil // unreachable if Goldbach's conjecture holds for n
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

// pairStr formats a slice like Java's Arrays.toString ("[2, 2]", or "null" for nil).
func pairStr(p []int64) string {
	if p == nil {
		return "null"
	}
	return fmt.Sprintf("[%d, %d]", p[0], p[1])
}

func main() {
	testCases := [][]int64{
		{4, 2, 2},
		{6, 3, 3},
		{10, 3, 7}, // lexicographically smaller than (5, 5)
		{28, 5, 23},
		{98, 19, 79},
		{100, 3, 97},
	}

	number := 0
	for _, testCase := range testCases {
		number++
		expected := []int64{testCase[1], testCase[2]}
		result, _ := GoldbachPair(testCase[0])
		check(number, slices.Equal(result, expected), fmt.Sprintf("goldbachPair(%d) | Expected: %s, Got: %s",
			testCase[0], pairStr(expected), pairStr(result)))
	}

	for _, bad := range []int64{2, 7} {
		number++
		_, err := GoldbachPair(bad)
		check(number, err != nil, fmt.Sprintf("goldbachPair(%d) returns an error", bad))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
