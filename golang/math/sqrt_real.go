//go:build ignore

// Given a real number n, find the square root of n. For example, given
// n = 9, return 3

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"strconv"
	"strings"
)

// SqrtReal does a binary search on the answer. For n >= 1 the root lies in [0, n]; for 0 <= n < 1 the root is
// larger than n (sqrt(0.25) = 0.5), so the upper bound must be 1, not n. Starting from
// hi = max(1, n) covers both cases. A fixed iteration count (200 halvings, far more than the ~60 needed to
// exhaust double precision for moderate n) avoids the infinite loops an epsilon-based stop condition can
// hit on floats. (For astronomically large n, beyond about 1e60, 200 halvings are no longer enough to
// reach full precision.)
//
// Returns an error for negative or non-finite input (NaN, infinities).
//
// Time Complexity: O(1) -- a fixed number of iterations
// Space Complexity: O(1)
func SqrtReal(n float64) (float64, error) {
	if math.IsNaN(n) || math.IsInf(n, 0) || n < 0 {
		return 0, errors.New("n must be a non-negative finite number")
	}
	if n == 0 {
		return 0.0, nil
	}

	lo := 0.0
	hi := math.Max(1.0, n)
	for i := 0; i < 200; i++ {
		mid := (lo + hi) / 2
		if mid*mid > n {
			hi = mid
		} else {
			lo = mid
		}
	}
	return (lo + hi) / 2, nil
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

// jf formats a float64 the way Java's Double.toString does for the values used here (1.0, not 1).
func jf(f float64) string {
	s := strconv.FormatFloat(f, 'g', -1, 64)
	if math.IsInf(f, 1) {
		return "Infinity"
	}
	if math.IsInf(f, -1) {
		return "-Infinity"
	}
	if !strings.ContainsAny(s, ".eN") {
		s += ".0"
	}
	return s
}

func main() {
	testCases := [][2]float64{
		{9, 3.0},
		{2, 1.4142135623730951},
		{0.25, 0.5}, // n < 1: the root is larger than n
		{0.01, 0.1},
		{0, 0.0},
		{1, 1.0},
		{1e12, 1e6},
		{1e-8, 1e-4},
		{16.0, 4.0},
	}

	number := 0
	for _, testCase := range testCases {
		number++
		result, err := SqrtReal(testCase[0])
		ok := err == nil && math.Abs(result-testCase[1]) <= 1e-12*math.Max(testCase[1], 1e-300)
		check(number, ok, fmt.Sprintf("sqrtReal(%s) | Expected: %s, Got: %s", jf(testCase[0]), jf(testCase[1]), jf(result)))
	}

	for _, bad := range []float64{-4, math.Inf(1)} {
		number++
		if _, err := SqrtReal(bad); err == nil {
			check(number, false, fmt.Sprintf("sqrtReal(%s) | Expected: error, Got: no error", jf(bad)))
		} else {
			check(number, true, fmt.Sprintf("sqrtReal(%s) returns an error", jf(bad)))
		}
	}

	// Extras: NaN is non-finite too, and the result agrees with math.Sqrt over a range of inputs.
	number++
	_, err := SqrtReal(math.NaN())
	check(number, err != nil, "sqrtReal(NaN) returns an error")

	number++
	rng := rand.New(rand.NewSource(7))
	bad := 0
	for round := 0; round < 2000; round++ {
		n := math.Pow(10, rng.Float64()*24-12)
		expected := math.Sqrt(n)
		got, _ := SqrtReal(n)
		if math.Abs(got-expected) > 1e-12*expected {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("2000 seeded random inputs between 1e-12 and 1e12 agree with math.Sqrt | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
