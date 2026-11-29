//go:build ignore

// This problem was asked by Facebook.
//
// Given three 32-bit integers x, y, and b, return x if b is 1 and y if b is
// 0, using only mathematical or bit operations. You can assume b can only
// be 1 or 0.

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
)

// Select returns x if b is 1 and y if b is 0, without any conditional branch. (Named Select with a capital
// letter because select is a Go keyword.)
//
// Build a mask that is all 1-bits when b == 1 and all 0-bits when b == 0, by negating b (0 -> 0, 1 -> -1, which
// is all 1-bits in two's complement). ANDing x with the mask and y with its complement, then ORing the two
// together, selects x or y.
//
// Works for every 32-bit int32 value (the result is the same 32 bits as the input, so values with the top bit
// set come back negative; no extra 32-bit mask is needed because int32 already is 32 bits wide). b must be 0 or
// 1; any other value gives an unspecified mix of the bits of x and y.
//
// Time Complexity: O(1)
// Space Complexity: O(1)
func Select(x, y, b int32) int32 {
	mask := -b
	return (x & mask) | (y & ^mask)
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
	cases := [][4]int32{
		{5, 10, 1, 5},
		{5, 10, 0, 10},
		{0, 0, 1, 0},
		{123456789, 987654321, 1, 123456789},
		{123456789, 987654321, 0, 987654321},
	}

	number := 0
	for _, c := range cases {
		number++
		result := Select(c[0], c[1], c[2])
		check(number, result == c[3], fmt.Sprintf("select(x=%d, y=%d, b=%d) | Expected: %d, Got: %d", c[0], c[1], c[2], c[3], result))
	}

	number++
	var f0f0 uint32 = 0xF0F0F0F0 // int32 view of 0xF0F0F0F0 is negative (as in Java)
	edges := []int32{math.MinInt32, math.MaxInt32, -1, 0, 1, int32(f0f0)}
	ok := true
	for _, x := range edges {
		for _, y := range edges {
			ok = ok && Select(x, y, 1) == x && Select(x, y, 0) == y
		}
	}
	check(number, ok, "extreme and negative 32-bit values (top bit set) are selected unchanged")

	number++
	rng := rand.New(rand.NewSource(32))
	bad := 0
	for round := 0; round < 5000; round++ {
		x := int32(rng.Uint32())
		y := int32(rng.Uint32())
		b := int32(rng.Intn(2))
		want := y
		if b == 1 {
			want = x
		}
		if Select(x, y, b) != want {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("5000 seeded random (x, y, b) triples match the ternary oracle | Mismatches: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
