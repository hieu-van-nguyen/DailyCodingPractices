//go:build ignore

// This problem was asked by Oracle.
//
// We say a number is sparse if there are no adjacent ones in its binary
// representation. For example, 21 (10101) is sparse, but 22 (10110) is not.
// For a given input N, find the smallest sparse number greater than or equal
// to N.
//
// Do this in faster than O(N log N) time

package main

import (
	"errors"
	"fmt"
	"math/big"
	"math/bits"
	"os"
	"strconv"
	"strings"
)

// ErrNegative is returned for a negative n (Java's IllegalArgumentException).
var ErrNegative = errors.New("n must be non-negative")

// ErrOverflow is returned when the answer does not fit in an int64 (Java's ArithmeticException).
var ErrOverflow = errors.New("the next sparse number does not fit in an int64")

// NextSparse finds the highest pair of adjacent 1s, at bits i + 1 and i. Every number from n up to the next
// multiple of 2^(i + 2) still contains that pair (the bits above are unchanged and the pair itself can only be
// cleared by carrying out of bit i + 1), so nothing in that range can be sparse; jump straight to the multiple
// by clearing all bits below i + 2 and adding 1 at bit i + 2. The carry may create a new adjacent pair higher
// up, so repeat. Each round moves the highest violation up by at least one bit, so there are at most about
// log2(n) rounds, each O(log n): O(log^2 n) overall, far faster than testing every number.
//
// A negative n returns ErrNegative. The largest sparse int64 is 0x5555555555555555, so for n above that the
// answer (2^63) does not fit and ErrOverflow is returned; NextSparseBig has no such limit.
//
// Time Complexity: O(log^2 n)
// Space Complexity: O(1)
func NextSparse(n int64) (int64, error) {
	if n < 0 {
		return 0, ErrNegative
	}

	for {
		pair := n & (n >> 1) // bit i is set where bits i and i + 1 are both 1
		if pair == 0 {
			return n, nil
		}
		i := 63 - bits.LeadingZeros64(uint64(pair)) // highest such position
		shift := uint(i + 2)
		next := ((n >> shift) + 1) << shift
		if next < 0 {
			return 0, ErrOverflow
		}
		n = next
	}
}

// NextSparseBig is the same algorithm for arbitrarily large non-negative integers.
func NextSparseBig(n *big.Int) (*big.Int, error) {
	if n.Sign() < 0 {
		return nil, ErrNegative
	}

	n = new(big.Int).Set(n)
	for {
		pair := new(big.Int).And(n, new(big.Int).Rsh(n, 1))
		if pair.Sign() == 0 {
			return n, nil
		}
		shift := uint(pair.BitLen() + 1) // highest position i is BitLen - 1, shift = i + 2
		n.Rsh(n, shift)
		n.Add(n, big.NewInt(1))
		n.Lsh(n, shift)
	}
}

// IsSparse reports whether n has no two adjacent 1 bits.
func IsSparse(n int64) bool {
	return n&(n>>1) == 0
}

// IsSparseBig reports whether n has no two adjacent 1 bits.
func IsSparseBig(n *big.Int) bool {
	return new(big.Int).And(n, new(big.Int).Rsh(n, 1)).Sign() == 0
}

// NextSparseBruteForce is an independent oracle: test n, n + 1, ... in turn (the slow way the prompt wants to
// avoid).
func NextSparseBruteForce(n int64) int64 {
	for strings.Contains(strconv.FormatInt(n, 2), "11") { // "11" occurs in the text of the binary form
		n++
	}
	return n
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

// mustNext returns NextSparse(n) and panics on an unexpected error.
func mustNext(n int64) int64 {
	r, err := NextSparse(n)
	if err != nil {
		panic(err)
	}
	return r
}

func mustNextBig(n int64) *big.Int {
	r, err := NextSparseBig(big.NewInt(n))
	if err != nil {
		panic(err)
	}
	return r
}

func main() {
	testCases := [][2]int64{
		{21, 21}, // 10101 already sparse
		{22, 32}, // 10110 -> next sparse is 100000
		{0, 0},
		{1, 1},
		{2, 2},
		{3, 4},   // 11 -> 100
		{6, 8},   // 110 -> 1000
		{11, 16}, // 1011
		{12, 16}, // 1100
		{38, 40}, // 100110 -> 101000
		{44, 64}, // 101100 -> 1000000 (the carry makes a new 11 on the way)
		{1 << 40, 1 << 40},
		{(1 << 40) - 1, 1 << 40}, // forty 1s
	}

	number := 0
	for _, testCase := range testCases {
		number++
		result := mustNext(testCase[0])
		bigResult := mustNextBig(testCase[0])
		check(number, result == testCase[1] && IsSparse(result) && bigResult.Cmp(big.NewInt(testCase[1])) == 0,
			fmt.Sprintf("n=%d | Expected: %d, Got: %d", testCase[0], testCase[1], result))
	}

	number++
	var bad []int64
	for n := int64(0); n < 40000; n++ {
		if mustNext(n) != NextSparseBruteForce(n) || mustNextBig(n).Cmp(big.NewInt(NextSparseBruteForce(n))) != 0 {
			bad = append(bad, n)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("0..39999 match the incrementing oracle | Bad: %v", bad[:min(3, len(bad))]))

	number++
	one := big.NewInt(1)
	bigIn := new(big.Int).Sub(new(big.Int).Lsh(one, 200), one)
	bigOut, _ := NextSparseBig(bigIn)
	check(number, bigOut.Cmp(new(big.Int).Lsh(one, 200)) == 0 && IsSparseBig(bigOut),
		"a 200-bit input is handled instantly without scanning")

	number++
	_, errLong := NextSparse(-1)
	_, errBig := NextSparseBig(big.NewInt(-1))
	check(number, errors.Is(errLong, ErrNegative) && errors.Is(errBig, ErrNegative),
		"negative input returns an error (Java: IllegalArgumentException)")

	// The int64 version stops at the largest sparse int64 and reports overflow beyond it.
	number++
	var largestSparse int64 = 0x5555555555555555
	_, errOverflow := NextSparse(largestSparse + 1)
	beyond := mustNextBig(largestSparse + 1)
	atLargest, _ := NextSparse(largestSparse)
	check(number, atLargest == largestSparse && errors.Is(errOverflow, ErrOverflow) && beyond.Cmp(new(big.Int).Lsh(one, 63)) == 0,
		"0x5555555555555555 is its own answer; one more needs 2^63, which returns ErrOverflow for int64")

	if failures > 0 {
		os.Exit(1)
	}
}
