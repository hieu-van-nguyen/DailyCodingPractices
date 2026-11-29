//go:build ignore

// This problem was asked by Jane Street.
//
// Given integers M and N, write a program that counts how many positive
// integer pairs (a, b) satisfy the following conditions:
//
// a + b = M
// a XOR b = N

package main

import (
	"errors"
	"fmt"
	"math"
	"math/bits"
	"os"
)

// ErrNegativeInput is returned when M or N is negative (Java's IllegalArgumentException).
var ErrNegativeInput = errors.New("M and N must not be negative")

// CountPairs counts the ordered pairs of positive integers (a, b) with a + b = M and a XOR b = N.
//
// Uses the identity a + b = (a XOR b) + 2 * (a AND b): XOR is addition without carries, and the AND bits are
// exactly the carries, each worth double. So a valid pair needs
//
//	andPart = (M - N) / 2, a non-negative whole number, with
//	andPart AND N == 0   (a bit cannot be both "same" and "different").
//
// Then a and b are determined bit by bit: every bit of andPart is set in both numbers, and every bit of N is
// set in exactly one of them. Each of the popcount(N) bits of N can go to a or to b, giving 2^popcount(N)
// ordered pairs (a, b) -- (1, 2) and (2, 1) count separately. These include the pair where a or b is 0, which
// is not positive; that happens only when andPart = 0 (then a = 0, b = N and a = N, b = 0), so two are removed
// in that case.
//
// M and N must be non-negative (ErrNegativeInput otherwise). Returns the number of ordered pairs of positive
// integers (0 if there are none). Supported range: any non-negative int64; the count is always representable
// as an int64 (at most 2^63 - 2, reached for M = N = MaxInt64).
//
// Time Complexity: O(log M)
// Space Complexity: O(1)
func CountPairs(m, n int64) (int64, error) {
	if m < 0 || n < 0 {
		return 0, ErrNegativeInput
	}
	difference := m - n
	if difference < 0 || difference%2 != 0 {
		return 0, nil
	}
	andPart := difference / 2
	if andPart&n != 0 {
		return 0, nil
	}
	popcount := bits.OnesCount64(uint64(n))
	if andPart != 0 {
		// andPart and N are disjoint non-negative int64s, so N has at most 62 set bits here.
		return int64(1) << popcount, nil
	}
	if popcount == 63 {
		return math.MaxInt64 - 1, nil // 2^63 - 2 does not need the overflowing 1 << 63
	}
	return max((int64(1)<<popcount)-2, 0), nil // drop (0, N) and (N, 0)
}

// CountPairsByEnumeration is an independent oracle: try every a from 1 to M - 1.
func CountPairsByEnumeration(m, n int64) int64 {
	var count int64
	for a := int64(1); a < m; a++ {
		if a^(m-a) == n {
			count++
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

// mustCount returns CountPairs(m, n) and panics on an unexpected error.
func mustCount(m, n int64) int64 {
	r, err := CountPairs(m, n)
	if err != nil {
		panic(err)
	}
	return r
}

func main() {
	cases := [][3]int64{
		{4, 2, 2},  // (1, 3) and (3, 1)
		{10, 4, 2}, // (3, 7) and (7, 3)
		{3, 3, 2},  // (1, 2) and (2, 1)
		{2, 0, 1},  // (1, 1)
		{0, 0, 0},
		{5, 6, 0},  // M < N
		{7, 2, 0},  // odd difference
		{6, 6, 2},  // (2, 4) and (4, 2)
		{12, 4, 0}, // difference 8 -> and part 4 collides with N = 4
	}
	number := 0
	for _, c := range cases {
		number++
		result := mustCount(c[0], c[1])
		oracle := CountPairsByEnumeration(c[0], c[1])
		check(number, result == c[2] && c[2] == oracle,
			fmt.Sprintf("M=%d, N=%d | Expected: %d, Got: %d, enumeration: %d", c[0], c[1], c[2], result, oracle))
	}

	number++
	firstBad := "<nil>"
search:
	for m := int64(0); m < 160; m++ {
		for n := int64(0); n < 160; n++ {
			if mustCount(m, n) != CountPairsByEnumeration(m, n) {
				firstBad = fmt.Sprintf("(%d, %d)", m, n)
				break search
			}
		}
	}
	check(number, firstBad == "<nil>", "every 0 <= M, N < 160 matches enumerating a | Bad: "+firstBad)

	number++
	check(number, mustCount((1<<60)+12, 1<<60) == 2 && mustCount(1_000_000_000_000_000_000, 0) == 1,
		"huge values need no loop (N = 2^60 with M = N + 12 gives 2 pairs; M = 10^18, N = 0 gives the single pair (5*10^17, 5*10^17))")

	number++
	if _, err := CountPairs(-1, 0); err == nil {
		check(number, false, "negative M | Expected: error")
	} else {
		check(number, errors.Is(err, ErrNegativeInput), "negative input returns an error (Java: IllegalArgumentException)")
	}

	number++
	check(number, mustCount(math.MaxInt64, math.MaxInt64) == math.MaxInt64-1 &&
		mustCount(math.MaxInt64, 0) == 0 &&
		mustCount(math.MaxInt64-1, 0) == 1 &&
		mustCount(math.MaxInt64, 1<<62) == 0,
		"int64 extremes: M = N = MaxInt64 gives 2^63 - 2 pairs without overflow")

	if failures > 0 {
		os.Exit(1)
	}
}
