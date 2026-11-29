//go:build ignore

// This problem was asked by Facebook.
//
// Given a positive integer n, find the smallest number of squared integers
// which sum to n.
//
// For example, given n = 13, return 2 since 13 = 3^2 + 2^2 = 9 + 4.
//
// Given n = 27, return 3 since 27 = 3^2 + 3^2 + 3^2 = 9 + 9 + 9.
//
// This problem was asked by Uber.
//
// Write a program that determines the smallest number of perfect squares that
// sum up to N.
//
// Here are a few examples:
//
// Given N = 4, return 1 (4)
// Given N = 17, return 2 (16 + 1)
// Given N = 18, return 2 (9 + 9)

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
)

// ErrNegative is returned when n is negative.
var ErrNegative = errors.New("n must be non-negative")

// isqrt is the integer square root: the largest r with r * r <= n (n must be non-negative).
func isqrt(n int64) int64 {
	r := int64(math.Sqrt(float64(n)))
	for r*r > n {
		r--
	}
	for (r+1)*(r+1) <= n {
		r++
	}
	return r
}

// MinSquares: best[k] is the fewest perfect squares summing to k:
// best[k] = 1 + min(best[k - s*s]) over squares s*s <= k. (Lagrange's
// four-square theorem guarantees the answer is never more than 4.)
//
// Returns ErrNegative for n < 0; n = 0 needs zero squares.
//
// Time Complexity: O(n * sqrt(n))
// Space Complexity: O(n)
func MinSquares(n int) (int, error) {
	if n < 0 {
		return 0, ErrNegative
	}
	best := make([]int, n+1)
	for k := 1; k <= n; k++ {
		m := math.MaxInt32
		for s := 1; s*s <= k; s++ {
			m = min(m, best[k-s*s])
		}
		best[k] = 1 + m
	}
	return best[n], nil
}

// MinSquaresFast uses number theory instead of a table (Lagrange's four-square theorem plus
// Legendre's three-square theorem), O(sqrt(n)) time and O(1) space:
//   - 0 if n = 0;
//   - 1 if n is itself a perfect square;
//   - 4 if n has the form 4^a * (8b + 7): strip factors of 4, and if the
//     remainder is 7 mod 8 it is NOT a sum of three squares, so it needs four;
//   - 2 if n = x^2 + y^2 for some x (try each x up to sqrt(n));
//   - otherwise 3.
//
// Returns ErrNegative for n < 0. Works for any non-negative int64.
//
// Time Complexity: O(sqrt(n))
// Space Complexity: O(1)
func MinSquaresFast(n int64) (int, error) {
	if n < 0 {
		return 0, ErrNegative
	}
	if n == 0 {
		return 0, nil
	}
	root := isqrt(n)
	if root*root == n {
		return 1, nil
	}
	rest := n
	for rest%4 == 0 {
		rest /= 4
	}
	if rest%8 == 7 {
		return 4, nil
	}
	for x := int64(1); x <= root; x++ {
		remainder := n - x*x
		r := isqrt(remainder)
		if r*r == remainder {
			return 2, nil
		}
	}
	return 3, nil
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
	testCases := [][2]int{
		{13, 2},
		{27, 3},
		{0, 0},
		{1, 1},
		{2, 2},  // 1 + 1
		{4, 1},  // a perfect square
		{7, 4},  // 4 + 1 + 1 + 1 -- needs the full four
		{12, 3}, // 4 + 4 + 4
		{100, 1},
		{99, 3},   // 81 + 9 + 9
		{6175, 4}, // of the form 4^a (8b + 7) -> needs four
	}

	testNumber := 0
	for _, tc := range testCases {
		testNumber++
		result, _ := MinSquares(tc[0])
		check(testNumber, result == tc[1], fmt.Sprintf("minSquares(%d) | Expected: %d, Got: %d", tc[0], tc[1], result))
	}

	// Lagrange: nothing needs more than 4.
	testNumber++
	worst := 0
	for n := 0; n < 300; n++ {
		v, _ := MinSquares(n)
		worst = max(worst, v)
	}
	check(testNumber, worst == 4, fmt.Sprintf("no n below 300 needs more than 4 squares | Max: %d", worst))

	second := [][2]int{{4, 1}, {17, 2}, {18, 2}} // the second prompt's examples
	for _, tc := range second {
		testNumber++
		result, _ := MinSquares(tc[0])
		fast, _ := MinSquaresFast(int64(tc[0]))
		check(testNumber, result == tc[1] && tc[1] == fast, fmt.Sprintf("second prompt: N = %d | Expected: %d, Got: %d, number theory: %d",
			tc[0], tc[1], result, fast))
	}

	testNumber++
	var bad []int
	for n := 0; n < 3000; n++ {
		a, _ := MinSquares(n)
		b, _ := MinSquaresFast(int64(n))
		if a != b {
			bad = append(bad, n)
		}
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("the O(sqrt n) number-theory version equals the DP for every n below 3000 | Bad: %v",
		bad[:min(3, len(bad))]))

	testNumber++
	pow4 := int64(1) << 40 // 4^20
	hugeA, _ := MinSquaresFast(1_000_000_000_000 + 7)
	hugeB, _ := MinSquaresFast(pow4 * 7)
	hugeC, _ := MinSquaresFast(100_000_000_000_000)
	check(testNumber, hugeA >= 1 && hugeA <= 4 && hugeB == 4 && hugeC == 1,
		"huge n (10^12 + 7, 7 * 4^20, 10^14) need no table")

	testNumber++
	_, err := MinSquaresFast(-1)
	check(testNumber, err != nil, "n=-1 returns an error (fast version; Java: IllegalArgumentException)")

	testNumber++
	_, err = MinSquares(-1)
	check(testNumber, err != nil, "n=-1 returns an error (Java: IllegalArgumentException)")

	if failures > 0 {
		os.Exit(1)
	}
}
