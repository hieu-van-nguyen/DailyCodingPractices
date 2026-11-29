//go:build ignore

// This problem was asked by Facebook.
//
// Given an integer n, find the next biggest integer with the same number of
// 1-bits on. For example, given the number 6 (0110 in binary), return 9
// (1001)

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"math/bits"
	"os"
	"strconv"
)

// ErrNegative is returned for a negative n (Java's IllegalArgumentException).
var ErrNegative = errors.New("n must not be negative")

// ErrOverflow is returned when the answer does not fit in an int64 (Java's ArithmeticException).
var ErrOverflow = errors.New("the next number with the same bit count does not fit in an int64")

// NextWithSameBitCount is Gosper's hack. Look at the lowest block of consecutive 1s in n; the next larger
// number with the same number of 1s moves the top bit of that block one position up (turning the 0 above it
// into a 1) and slides the block's remaining 1s down to the very bottom:
//
//	rightmost = n & -n                  // lowest set bit
//	ripple    = n + rightmost           // the lowest block of 1s becomes 0s, carrying a 1 above it
//	ones      = ((n ^ ripple) >>> 2) / rightmost   // the leftover 1s of the block, pushed to the bottom
//	result    = ripple | ones
//
// For 6 = 0110: rightmost = 0010, ripple = 1000, n ^ ripple = 1110, >> 2 = 0011, / rightmost = 0001,
// result = 1001 = 9.
//
// For n = 0 there is no number with zero 1-bits above it: ok=false is returned. A negative n returns
// ErrNegative. An int64 cannot grow without bound, so when the answer needs more than 63
// bits ErrOverflow is returned; NextWithSameBitCountBig never overflows.
//
// Time Complexity: O(1) word operations
// Space Complexity: O(1)
func NextWithSameBitCount(n int64) (next int64, ok bool, err error) {
	if n < 0 {
		return 0, false, ErrNegative
	}
	if n == 0 {
		return 0, false, nil
	}
	rightmost := n & -n
	ripple := n + rightmost
	if ripple < 0 {
		return 0, false, ErrOverflow
	}
	ones := int64(uint64(n^ripple)>>2) / rightmost
	return ripple | ones, true, nil
}

// NextWithSameBitCountBig is the same algorithm for arbitrarily large non-negative integers; a larger number
// always exists for n > 0. Returns ok=false for n = 0 and ErrNegative for negative n.
//
// Time Complexity: O(1) word operations (O(bits) for the big-integer arithmetic)
// Space Complexity: O(1) extra big integers
func NextWithSameBitCountBig(n *big.Int) (next *big.Int, ok bool, err error) {
	if n.Sign() < 0 {
		return nil, false, ErrNegative
	}
	if n.Sign() == 0 {
		return nil, false, nil
	}
	rightmost := new(big.Int).And(n, new(big.Int).Neg(n))
	ripple := new(big.Int).Add(n, rightmost)
	ones := new(big.Int).Xor(n, ripple)
	ones.Rsh(ones, 2)
	ones.Quo(ones, rightmost)
	return ripple.Or(ripple, ones), true, nil
}

// NextWithSameBitCountBySearch is an independent oracle: count up from n + 1 until the number of 1-bits
// matches (n must be non-negative).
func NextWithSameBitCountBySearch(n int64) int64 {
	target := bits.OnesCount64(uint64(n))
	candidate := n + 1
	for bits.OnesCount64(uint64(candidate)) != target {
		candidate++
	}
	return candidate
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

func bigBitCount(x *big.Int) int {
	count := 0
	for _, w := range x.Bits() {
		count += bits.OnesCount(uint(w))
	}
	return count
}

func main() {
	testCases := [][2]int64{{6, 9}, {1, 2}, {2, 4}, {3, 5}, {5, 6}, {7, 11}, {9, 10}, {12, 17}, {8, 16}, {14, 19}, {0b1011, 0b1101}}
	number := 0
	for _, testCase := range testCases {
		number++
		n := testCase[0]
		result, found, _ := NextWithSameBitCount(n)
		bigResult, bigFound, _ := NextWithSameBitCountBig(big.NewInt(n))
		ok := found && result == testCase[1] && result == NextWithSameBitCountBySearch(n) &&
			bigFound && big.NewInt(testCase[1]).Cmp(bigResult) == 0
		got := "null"
		if found {
			got = strconv.FormatInt(result, 10)
		}
		check(number, ok, fmt.Sprintf("n=%d (%s) | Expected: %d, Got: %s", n, strconv.FormatInt(n, 2), testCase[1], got))
	}

	number++
	_, zeroFound, _ := NextWithSameBitCount(0)
	_, zeroBigFound, _ := NextWithSameBitCountBig(new(big.Int))
	check(number, !zeroFound && !zeroBigFound, "zero has no larger number with zero 1-bits | Expected: null")

	number++
	var bad []int64
	for n := int64(1); n < 20_000; n++ {
		got, _, _ := NextWithSameBitCount(n)
		bigGot, _, _ := NextWithSameBitCountBig(big.NewInt(n))
		want := NextWithSameBitCountBySearch(n)
		if got != want || bigGot.Cmp(big.NewInt(want)) != 0 {
			bad = append(bad, n)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("every n from 1 to 19999 matches counting upwards | Bad: %v", bad[:min(3, len(bad))]))

	number++
	two := big.NewInt(2)
	bigIn := new(big.Int).Exp(two, big.NewInt(200), nil)
	bigIn.Add(bigIn, new(big.Int).Exp(two, big.NewInt(100), nil))
	bigIn.Add(bigIn, big.NewInt(7))
	bigResult, _, _ := NextWithSameBitCountBig(bigIn)
	check(number, bigResult.Cmp(bigIn) > 0 && bigBitCount(bigResult) == bigBitCount(bigIn),
		fmt.Sprintf("a 201-bit number keeps its bit count and grows | Got bit count %d", bigBitCount(bigResult)))

	number++
	_, _, errLong := NextWithSameBitCount(-1)
	_, _, errBig := NextWithSameBitCountBig(big.NewInt(-1))
	check(number, errors.Is(errLong, ErrNegative) && errors.Is(errBig, ErrNegative), "negative n raises IllegalArgumentException")

	// Java-specific: the int64 version reports overflow instead of wrapping around.
	number++
	_, _, errMax := NextWithSameBitCount(math.MaxInt64)
	overflowed := errors.Is(errMax, ErrOverflow)
	nearTop := int64(0b11) << 61 // bits 62 and 61: next is 2^63 + 1 ... too big for an int64
	_, _, errTop := NextWithSameBitCount(nearTop)
	nearTopOverflow := errors.Is(errTop, ErrOverflow)
	bigNearTop, _, _ := NextWithSameBitCountBig(big.NewInt(math.MaxInt64))
	check(number, overflowed && nearTopOverflow && bigBitCount(bigNearTop) == 63,
		"answers beyond 63 bits return ErrOverflow for int64s, while big.Int keeps the bit count (63)")

	if failures > 0 {
		os.Exit(1)
	}
}
