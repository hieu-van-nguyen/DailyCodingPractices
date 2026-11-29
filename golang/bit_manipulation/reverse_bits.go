//go:build ignore

// This problem was asked by Facebook.
//
// Given a 32-bit integer, return the number with its bits reversed.
//
// For example, given the binary number 1111 0000 1111 0000 1111 0000 1111
// 0000, return 0000 1111 0000 1111 0000 1111 0000 1111

package main

import (
	"errors"
	"fmt"
	"math/bits"
	"math/rand"
	"os"
	"strconv"
	"strings"
)

// ErrNotUint32 is returned for a value outside [0, 2^32) (Java's IllegalArgumentException).
var ErrNotUint32 = errors.New("n must be an unsigned 32-bit integer")

// ReverseBits reverses the 32 bits of an unsigned 32-bit value.
//
// Repeats 32 times: shift the result left to make room, copy n's lowest bit into it, then shift n right to
// expose the next bit. The first bit read (n's least significant) ends up as the result's most significant bit.
//
// The value is passed and returned as an int64 holding an unsigned 32-bit value, so that the top bit does not
// turn into a sign bit (an int32 such as 0xF0F0F0F0 is negative). Use int64(uint32(x)) to convert an int32.
// Returns ErrNotUint32 if n is not in [0, 2^32).
//
// Time Complexity: O(32) = O(1)
// Space Complexity: O(1)
func ReverseBits(n int64) (int64, error) {
	if n < 0 || n >= 1<<32 {
		return 0, ErrNotUint32
	}

	var result int64
	for i := 0; i < 32; i++ {
		result = (result << 1) | (n & 1)
		n >>= 1 // n is non-negative here, so the arithmetic shift equals Java's >>>
	}
	return result, nil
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

func bin32(v int64) string {
	s := strconv.FormatInt(v, 2)
	if len(s) < 32 {
		s = strings.Repeat("0", 32-len(s)) + s
	}
	return s
}

func reverseString(s string) string {
	b := []byte(s)
	for i, j := 0, len(b)-1; i < j; i, j = i+1, j-1 {
		b[i], b[j] = b[j], b[i]
	}
	return string(b)
}

func mustReverse(n int64) int64 {
	r, err := ReverseBits(n)
	if err != nil {
		panic(err)
	}
	return r
}

func main() {
	cases := [][2]int64{
		{0xF0F0F0F0, 0x0F0F0F0F}, // the prompt's example
		{0x00000000, 0x00000000},
		{0xFFFFFFFF, 0xFFFFFFFF},
		{0x00000001, 0x80000000},
		{0x80000000, 0x00000001},
		{0x00000002, 0x40000000},
		{0b1011, 0b11010000000000000000000000000000}, // 1011 -> 1101 followed by 28 zeros
	}

	number := 0
	for _, c := range cases {
		number++
		result := mustReverse(c[0])
		check(number, result == c[1], fmt.Sprintf("n=%s | Expected: %s, Got: %s", bin32(c[0]), bin32(c[1]), bin32(result)))
	}

	// Reversing twice must return the original, for a spread of values.
	number++
	samples := []int64{0, 1, 12345, 0xDEADBEEF, 0x12345678, 0xFFFFFFFE, (1 << 31) + 1}
	ok := true
	for _, n := range samples {
		ok = ok && mustReverse(mustReverse(n)) == n
	}
	check(number, ok, "reversing twice restores the original")

	// Cross-check against the string-reversal formulation.
	number++
	ok = true
	for _, n := range samples {
		want, _ := strconv.ParseInt(reverseString(bin32(n)), 2, 64)
		ok = ok && mustReverse(n) == want
	}
	check(number, ok, "matches reversing the 32-character binary string")

	for _, badInput := range []int64{-1, 1 << 32} {
		number++
		if _, err := ReverseBits(badInput); err == nil {
			check(number, false, fmt.Sprintf("n=%d | Expected: error, Got: no error", badInput))
		} else {
			check(number, errors.Is(err, ErrNotUint32), fmt.Sprintf("n=%d returns an error (Java: IllegalArgumentException)", badInput))
		}
	}

	// Extra check: agrees with the standard library's bits.Reverse32 on the unsigned view of random values.
	number++
	rng := rand.New(rand.NewSource(32))
	mismatches := 0
	for round := 0; round < 5000; round++ {
		x := rng.Uint32()
		if mustReverse(int64(x)) != int64(bits.Reverse32(x)) {
			mismatches++
		}
	}
	check(number, mismatches == 0, fmt.Sprintf("5000 seeded random uint32 values match bits.Reverse32 | Mismatches: %d", mismatches))

	if failures > 0 {
		os.Exit(1)
	}
}
