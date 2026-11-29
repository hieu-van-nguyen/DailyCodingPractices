//go:build ignore

// This problem was asked by Cisco.
//
// Given an unsigned 8-bit integer, swap its even and odd bits. The 1st and
// 2nd bit should be swapped, the 3rd and 4th bit should be swapped, and so
// on.
//
// For example, 10101010 should be 01010101. 11100010 should be 11010001.
//
// Bonus: Can you do this in one line?

package main

import (
	"errors"
	"fmt"
	"os"
	"strconv"
	"strings"
)

// ErrNotUint8 is returned when n is outside 0..255 (Java's IllegalArgumentException).
var ErrNotUint8 = errors.New("n must be an unsigned 8-bit integer (0..255)")

// SwapEvenOddBits swaps the even and odd bits of an unsigned 8-bit integer.
//
// 0xAA (10101010) selects the odd-position bits and 0x55 (01010101) the even-position ones. Shifting the
// first group right by one and the second left by one swaps each adjacent pair; OR-ing recombines them.
// Masking before shifting keeps the result inside 8 bits. (The return expression is the one-line bonus
// solution.)
//
// The value is passed as an int in 0..255 (mirroring the Java signature); ErrNotUint8 is returned if n is
// outside that range.
//
// Time Complexity: O(1)
// Space Complexity: O(1)
func SwapEvenOddBits(n int) (int, error) {
	if n < 0 || n > 0xFF {
		return 0, ErrNotUint8
	}
	return ((n & 0xAA) >> 1) | ((n & 0x55) << 1), nil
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

func bin8(v int) string {
	s := strconv.FormatInt(int64(v), 2)
	if len(s) < 8 {
		s = strings.Repeat("0", 8-len(s)) + s
	}
	return s
}

func main() {
	cases := [][2]int{
		{0b10101010, 0b01010101},
		{0b11100010, 0b11010001},
		{0b00000000, 0b00000000},
		{0b11111111, 0b11111111},
		{0b00000001, 0b00000010},
		{0b00000010, 0b00000001},
		{0b01000000, 0b10000000},
		{0b00001111, 0b00001111},
	}

	number := 0
	for _, c := range cases {
		number++
		result, err := SwapEvenOddBits(c[0])
		check(number, err == nil && result == c[1],
			fmt.Sprintf("n=%s | Expected: %s, Got: %s", bin8(c[0]), bin8(c[1]), bin8(result)))
	}

	for _, bad := range []int{256, -1} {
		number++
		_, err := SwapEvenOddBits(bad)
		if err == nil {
			check(number, false, fmt.Sprintf("n=%d | Expected: error, Got: no error", bad))
		} else {
			check(number, errors.Is(err, ErrNotUint8), fmt.Sprintf("n=%d returns an error (Java: IllegalArgumentException)", bad))
		}
	}

	// Extra check: exhaustive over all 256 inputs against a bit-by-bit swap.
	number++
	mismatches := 0
	for n := 0; n < 256; n++ {
		expected := 0
		for pair := 0; pair < 4; pair++ {
			low := (n >> (2 * pair)) & 1
			high := (n >> (2*pair + 1)) & 1
			expected |= (low << (2*pair + 1)) | (high << (2 * pair))
		}
		got, err := SwapEvenOddBits(n)
		if err != nil || got != expected {
			mismatches++
		}
	}
	check(number, mismatches == 0, fmt.Sprintf("all 256 inputs match a pair-by-pair swap | Mismatches: %d", mismatches))

	if failures > 0 {
		os.Exit(1)
	}
}
