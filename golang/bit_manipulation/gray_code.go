//go:build ignore

// This problem was asked by Apple.
//
// Gray code is a binary code where each successive value differ in only
// one bit, as well as when wrapping around. Gray code is common in
// hardware so that we don't see temporary spurious values during
// transitions.
//
// Given a number of bits n, generate a possible gray code for it.
//
// For example, for n = 2, one gray code would be [00, 01, 11, 10].

package main

import (
	"errors"
	"fmt"
	"math/bits"
	"os"
	"slices"
	"strconv"
	"strings"
)

// ErrInvalidN is returned for an n outside 0..30 (Java's IllegalArgumentException).
var ErrInvalidN = errors.New("invalid n")

// GrayCode returns the i-th Gray code as i ^ (i >> 1): flipping the bit that changes between i and i + 1 in
// the binary counter turns every step into a single-bit change, and the last value (100..0 -> 10..0 pattern)
// differs from the first (0) in exactly one bit, so it wraps too.
//
// Returns the 2^n codes as ints (format them with ToBitStrings for n-bit strings).
// n = 0 gives [0]. A negative n returns ErrInvalidN, and so does n above 30 (kept from the Java version,
// where the 2^n codes would not fit in an int array).
//
// Time Complexity: O(2^n)
// Space Complexity: O(2^n)
func GrayCode(n int) ([]int, error) {
	if n < 0 {
		return nil, fmt.Errorf("%w: n must be non-negative", ErrInvalidN)
	}
	if n > 30 {
		return nil, fmt.Errorf("%w: n must be at most 30", ErrInvalidN)
	}
	codes := make([]int, 1<<n)
	for i := range codes {
		codes[i] = i ^ (i >> 1)
	}
	return codes, nil
}

// ToBitStrings formats each code as a zero-padded n-bit binary string (the empty string when n = 0).
func ToBitStrings(codes []int, n int) []string {
	result := make([]string, len(codes))
	for i, code := range codes {
		if n > 0 {
			bitString := strconv.FormatInt(int64(code), 2)
			result[i] = strings.Repeat("0", max(0, n-len(bitString))) + bitString
		} else {
			result[i] = ""
		}
	}
	return result
}

// IsValidGrayCode is an independent check of the defining properties, including wrap-around.
func IsValidGrayCode(codes []int, n int) bool {
	if n < 0 || n > 30 || len(codes) != 1<<n {
		return false
	}
	distinct := make(map[int]struct{})
	for _, c := range codes {
		distinct[c] = struct{}{}
	}
	if len(distinct) != len(codes) {
		return false
	}
	for _, c := range codes {
		if c < 0 || c >= 1<<n {
			return false
		}
	}
	for i := range codes {
		next := codes[(i+1)%len(codes)]
		differingBits := bits.OnesCount(uint(codes[i] ^ next))
		if len(codes) > 1 && differingBits != 1 {
			return false
		}
	}
	return true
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

// mustGray is a test helper for inputs known to be valid.
func mustGray(n int) []int {
	codes, _ := GrayCode(n)
	return codes
}

func main() {
	result := ToBitStrings(mustGray(2), 2)
	check(1, slices.Equal(result, []string{"00", "01", "11", "10"}),
		fmt.Sprintf("n=2 matches the prompt | Expected: [00, 01, 11, 10], Got: %v", result))

	result = ToBitStrings(mustGray(3), 3)
	expected := []string{"000", "001", "011", "010", "110", "111", "101", "100"}
	check(2, slices.Equal(result, expected), fmt.Sprintf("n=3 | Expected: %v, Got: %v", expected, result))

	check(3, slices.Equal(mustGray(1), []int{0, 1}), fmt.Sprintf("n=1 | Got: %v", mustGray(1)))
	check(4, slices.Equal(mustGray(0), []int{0}), fmt.Sprintf("n=0 | Got: %v", mustGray(0)))

	ok := true
	for n := 0; n <= 10; n++ {
		ok = ok && IsValidGrayCode(mustGray(n), n)
	}
	check(5, ok, "n=0..10 are valid Gray codes: all distinct, one-bit steps, wraps around")

	// The validator itself must reject a bad sequence (plain binary counting).
	check(6, !IsValidGrayCode([]int{0, 1, 2, 3}, 2), "validator rejects plain binary 0,1,2,3")

	_, err := GrayCode(-1)
	check(7, errors.Is(err, ErrInvalidN), "n=-1 raises IllegalArgumentException")

	// Java-specific: the codes live in an int[], so n is capped (the same cap is kept here).
	_, err = GrayCode(31)
	check(8, errors.Is(err, ErrInvalidN), "n=31 (more codes than a Java array can hold) raises IllegalArgumentException")

	if failures > 0 {
		os.Exit(1)
	}
}
