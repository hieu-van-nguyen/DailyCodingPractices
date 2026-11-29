//go:build ignore

// This problem was asked by Google.
//
// The area of a circle is defined as pi*r^2. Estimate pi to 3 decimal places
// using a Monte Carlo method.
//
// Hint: The basic equation of a circle is x^2 + y^2 = r^2.
//
// Note on precision: Monte Carlo error shrinks with roughly 1/sqrt(n), so
// reliably nailing pi to 3 decimal places (error < 0.0005) needs on the order
// of 1e7-1e8 samples, which is too slow for a quick inline test. The test
// below uses a seeded RNG and a looser tolerance (~0.01) at a smaller, fast
// sample size, which is enough to confirm the method converges correctly.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
)

// ErrZeroSamples is returned for numSamples == 0 (division by zero, as in Python).
var ErrZeroSamples = errors.New("numSamples must not be zero")

// ErrNegativeSamples is returned for a negative sample count (Python would quietly return 0.0).
var ErrNegativeSamples = errors.New("numSamples must not be negative")

// EstimatePi throws random (x, y) points into the square [-1, 1] x [-1, 1] and counts how many land inside the
// inscribed unit circle. The ratio of hits to total samples approximates (pi * r^2) / (2r)^2 = pi / 4.
//
// A nil rng means the package-level (default) generator. Zero samples return ErrZeroSamples; a negative count
// returns ErrNegativeSamples.
//
// Time Complexity: O(numSamples)
// Space Complexity: O(1)
func EstimatePi(numSamples int64, rng *rand.Rand) (float64, error) {
	if numSamples == 0 {
		return 0, ErrZeroSamples
	}
	if numSamples < 0 {
		return 0, ErrNegativeSamples
	}
	next := rand.Float64
	if rng != nil {
		next = rng.Float64
	}
	var inside int64

	for i := int64(0); i < numSamples; i++ {
		x := -1 + 2*next() // uniform in [-1, 1)
		y := -1 + 2*next()
		if x*x+y*y <= 1 {
			inside++
		}
	}

	return 4.0 * float64(inside) / float64(numSamples), nil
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
	rng := rand.New(rand.NewSource(42)) // seeded for a deterministic, reproducible test
	estimate, _ := EstimatePi(1_000_000, rng)

	tolerance := 0.01
	passed := math.Abs(estimate-3.14159) < tolerance
	check(1, passed, fmt.Sprintf("Estimate: %.4f | Expected: ~3.14159 (+/- %v)", estimate, tolerance))

	// Sanity check: a small sample should still land in a plausible range (loose regression guard, not a
	// strict convergence proof).
	smallEstimate, _ := EstimatePi(1_000, rng)
	reasonable := 2.5 < smallEstimate && smallEstimate < 3.8
	check(2, reasonable, fmt.Sprintf("Small-sample estimate in plausible range: %.4f", smallEstimate))

	// Extra checks: the default generator path, and the invalid sample counts.
	defaultEstimate, _ := EstimatePi(200_000, nil)
	check(3, math.Abs(defaultEstimate-math.Pi) < 0.05,
		fmt.Sprintf("default (package-level) generator also converges | Estimate: %.4f", defaultEstimate))

	_, errZero := EstimatePi(0, rng)
	_, errNeg := EstimatePi(-5, rng)
	check(4, errors.Is(errZero, ErrZeroSamples) && errors.Is(errNeg, ErrNegativeSamples),
		"zero samples return ErrZeroSamples, negative samples ErrNegativeSamples")

	if failures > 0 {
		os.Exit(1)
	}
}
