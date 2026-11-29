//go:build ignore

// This problem was asked by Stripe.
//
// Given an integer n, return the length of the longest consecutive run of
// 1s in its binary representation.
//
// For example, given 156, you should return 3

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"os"
	"strconv"
)

// ErrNegative is returned for a negative n (Java's IllegalArgumentException).
var ErrNegative = errors.New("n must be non-negative")

// LongestRunOfOnes: 156 is 10011100 in binary. The trick: n & (n << 1) shortens every run of 1s by one,
// because each 1 survives only if the bit to its right (after the shift) is also 1. Repeating until n is 0
// therefore takes as many rounds as the longest run is long, with no per-bit scanning.
//
// Supports every non-negative int64. A negative n returns ErrNegative (Python integers
// have no fixed width, so a negative number's binary form is infinite; the two's complement form would
// give a different, width-dependent answer). Use LongestRunOfOnesBig for larger values.
//
// Time Complexity: O(L) for a longest run of length L, at most O(log n)
// Space Complexity: O(1)
func LongestRunOfOnes(n int64) (int, error) {
	if n < 0 {
		return 0, ErrNegative
	}

	rounds := 0
	for n != 0 {
		n &= n << 1
		rounds++
	}
	return rounds, nil
}

// LongestRunOfOnesBig is the same algorithm for arbitrarily large non-negative integers.
func LongestRunOfOnesBig(n *big.Int) (int, error) {
	if n.Sign() < 0 {
		return 0, ErrNegative
	}

	cur := new(big.Int).Set(n)
	rounds := 0
	for cur.Sign() != 0 {
		cur.And(cur, new(big.Int).Lsh(cur, 1))
		rounds++
	}
	return rounds, nil
}

// LongestRunOfOnesByScanning is an independent oracle: walk the bits, tracking the current and best run
// (n must be non-negative).
func LongestRunOfOnesByScanning(n int64) int {
	best := 0
	current := 0
	for u := uint64(n); u != 0; u >>= 1 {
		if u&1 != 0 {
			current++
			best = max(best, current)
		} else {
			current = 0
		}
	}
	return best
}

// LongestRunOfOnesByScanningBig is an independent oracle for *big.Int values (n must be non-negative).
func LongestRunOfOnesByScanningBig(n *big.Int) int {
	best := 0
	current := 0
	for bit := 0; bit < n.BitLen(); bit++ {
		if n.Bit(bit) == 1 {
			current++
			best = max(best, current)
		} else {
			current = 0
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

func mustRun(n int64) int {
	r, _ := LongestRunOfOnes(n)
	return r
}

func mustRunBig(n *big.Int) int {
	r, _ := LongestRunOfOnesBig(n)
	return r
}

func main() {
	testCases := [][2]int64{
		{156, 3}, // 10011100
		{0, 0},
		{1, 1},
		{2, 1}, // 10
		{7, 3},
		{8, 1},
		{255, 8},
		{256, 1},
		{0b1011101111, 4},
		{0b110111011111, 5},
	}

	number := 0
	for _, testCase := range testCases {
		number++
		n := testCase[0]
		result := mustRun(n)
		check(number, int64(result) == testCase[1] && mustRunBig(big.NewInt(n)) == result,
			fmt.Sprintf("n=%d (%s) | Expected: %d, Got: %d", n, strconv.FormatInt(n, 2), testCase[1], result))
	}

	number++
	one := big.NewInt(1)
	hundredOnes := new(big.Int).Sub(new(big.Int).Lsh(one, 100), one) // one hundred 1s
	hundredResult := mustRunBig(hundredOnes)
	check(number, hundredResult == 100 && LongestRunOfOnesByScanningBig(hundredOnes) == 100,
		fmt.Sprintf("n=2^100-1 (one hundred 1s, BigInteger overload) | Expected: 100, Got: %d", hundredResult))

	number++
	var bad []int64
	for n := int64(0); n < 50000; n++ {
		if mustRun(n) != LongestRunOfOnesByScanning(n) ||
			mustRunBig(big.NewInt(n)) != LongestRunOfOnesByScanningBig(big.NewInt(n)) {
			bad = append(bad, n)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("0..49999 match the bit-scanning oracle | Bad: %v", bad[:min(3, len(bad))]))

	number++
	_, errLong := LongestRunOfOnes(-1)
	_, errBig := LongestRunOfOnesBig(big.NewInt(-1))
	check(number, errors.Is(errLong, ErrNegative) && errors.Is(errBig, ErrNegative),
		"negative input raises IllegalArgumentException")

	// Java-specific: the full 63-bit range of a signed 64-bit integer, where a naive left shift could lose the top bit.
	number++
	check(number, mustRun(math.MaxInt64) == 63 && mustRun(1<<62) == 1 &&
		mustRun(math.MaxInt64-(1<<31)) == 31,
		"Long.MAX_VALUE has a run of 63; a hole at bit 31 leaves 31")

	if failures > 0 {
		os.Exit(1)
	}
}
