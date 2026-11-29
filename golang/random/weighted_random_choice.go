//go:build ignore

// This problem was asked by Triplebyte.
//
// You are given n numbers as well as n probabilities that sum up to 1.
// Write a function to generate one of the numbers with its corresponding
// probability.
//
// For example, given the numbers [1, 2, 3, 4] and probabilities
// [0.1, 0.5, 0.2, 0.2], your function should return 1 10% of the time, 2
// 50% of the time, and 3 and 4 20% of the time.
//
// You can generate random numbers between 0 and 1 uniformly

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// MakeWeightedChooser builds a chooser driven by the package-level uniform generator (rand.Float64).
func MakeWeightedChooser[T any](numbers []T, probabilities []float64) (func() T, error) {
	return MakeWeightedChooserWith(numbers, probabilities, rand.Float64)
}

// MakeWeightedChooserWith builds the cumulative distribution once, so each draw is a binary search: with
// probabilities [0.1, 0.5, 0.2, 0.2] the cumulative sums are [0.1, 0.6, 0.8, 1.0], and a uniform draw u in
// [0, 1) belongs to the first bucket whose cumulative sum is greater than u.
//
// Boundary rule: an upper-bound search (Python's bisect_right) means a draw landing exactly on a cumulative
// value belongs to the NEXT bucket, so each bucket is the half-open interval [previous_sum, sum). That matches
// the uniform generator's own [0, 1) range and gives every bucket exactly its probability. The final index is
// clamped in case floating-point error leaves the last cumulative sum a hair below 1.0.
//
// uniform is injectable so tests can supply exact draws.
//
// Returns an error if the lengths differ (or are empty), a probability is negative, or the probabilities
// don't sum to 1 (within 1e-9).
//
// Time Complexity: O(n) to build, O(log n) per draw
// Space Complexity: O(n)
func MakeWeightedChooserWith[T any](numbers []T, probabilities []float64, uniform func() float64) (func() T, error) {
	if len(numbers) != len(probabilities) || len(numbers) == 0 {
		return nil, errors.New("numbers and probabilities must be non-empty and the same length")
	}
	total := 0.0
	for _, p := range probabilities {
		if p < 0 {
			return nil, errors.New("probabilities must be non-negative")
		}
		total += p
	}
	if math.Abs(total-1.0) > 1e-9 {
		return nil, errors.New("probabilities must sum to 1")
	}

	cumulative := make([]float64, len(probabilities))
	running := 0.0
	for i, p := range probabilities {
		running += p
		cumulative[i] = running
	}
	values := slices.Clone(numbers)
	last := len(values) - 1

	return func() T {
		u := uniform()
		lo, hi := 0, len(cumulative)
		for lo < hi { // first index whose cumulative sum is greater than u
			mid := int(uint(lo+hi) >> 1)
			if cumulative[mid] > u {
				hi = mid
			} else {
				lo = mid + 1
			}
		}
		return values[min(lo, last)]
	}, nil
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

func draws(values ...float64) func() float64 {
	position := 0
	return func() float64 {
		v := values[position]
		position++
		return v
	}
}

func main() {
	numbers := []int{1, 2, 3, 4}
	probabilities := []float64{0.1, 0.5, 0.2, 0.2}

	// Exact bucket edges: [0, .1)->1, [.1, .6)->2, [.6, .8)->3, [.8, 1)->4.
	edgeDraws := []float64{0.0, 0.05, 0.0999, 0.1, 0.3, 0.5999, 0.6, 0.7, 0.8, 0.95, 0.999999}
	expected := []int{1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4}
	choose, _ := MakeWeightedChooserWith(numbers, probabilities, draws(edgeDraws...))
	got := make([]int, len(edgeDraws))
	for i := range got {
		got[i] = choose()
	}
	check(1, slices.Equal(got, expected), fmt.Sprintf("bucket edges incl. exact 0.1 -> 2 | Expected: %v, Got: %v", expected, got))

	// Floating point: 0.1 + 0.2 + 0.7 may sum to slightly off 1.0; a draw just under 1 must still land in the
	// last bucket, not overflow.
	sloppy, _ := MakeWeightedChooserWith([]string{"a", "b", "c"}, []float64{0.1, 0.2, 0.7},
		func() float64 { return 0.9999999999999999 })
	check(2, sloppy() == "c", "draw just below 1.0 resolves to the last bucket")

	single, _ := MakeWeightedChooserWith([]string{"only"}, []float64{1.0}, func() float64 { return 0.5 })
	check(3, single() == "only", "single outcome")

	zeroWeight, _ := MakeWeightedChooserWith([]string{"x", "y", "z"}, []float64{0.5, 0.0, 0.5},
		draws(0.0, 0.49, 0.5, 0.99))
	zeroGot := make([]string, 4)
	for i := range zeroGot {
		zeroGot[i] = zeroWeight()
	}
	check(4, slices.Equal(zeroGot, []string{"x", "x", "z", "z"}),
		fmt.Sprintf("zero-probability outcome is never chosen | Got: %v", zeroGot))

	badNames := []string{"lengths differ", "does not sum to 1", "negative probability", "empty"}
	badCalls := []func() error{
		func() error { _, err := MakeWeightedChooser([]int{1, 2}, []float64{1.0}); return err },
		func() error { _, err := MakeWeightedChooser([]int{1, 2}, []float64{0.5, 0.6}); return err },
		func() error { _, err := MakeWeightedChooser([]int{1, 2}, []float64{1.5, -0.5}); return err },
		func() error { _, err := MakeWeightedChooser([]int{}, []float64{}); return err },
	}
	number := 4
	for i, call := range badCalls {
		number++
		check(number, call() != nil, badNames[i]+" returns an error (Java: IllegalArgumentException)")
	}

	// Live-random sanity with a seeded generator: only hard invariants (every result is one of the numbers,
	// and all four appear) -- no frequency assertions.
	number++
	rng := rand.New(rand.NewSource(99))
	live, _ := MakeWeightedChooserWith(numbers, probabilities, rng.Float64)
	results := map[int]struct{}{}
	for i := 0; i < 2000; i++ {
		results[live()] = struct{}{}
	}
	allMatch := len(results) == len(numbers)
	for _, n := range numbers {
		if _, ok := results[n]; !ok {
			allMatch = false
		}
	}
	check(number, allMatch, "seeded live draws only produce the given numbers, all of them appear")

	if failures > 0 {
		os.Exit(1)
	}
}
