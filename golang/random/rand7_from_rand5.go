//go:build ignore

// This problem was asked by Two Sigma.
//
// Using a function rand5() that returns an integer from 1 to 5 (inclusive)
// with uniform probability, implement a function rand7() that returns an
// integer from 1 to 7 (inclusive).

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// Rand5 is the given primitive: a uniform integer from 1 to 5 (inclusive).
func Rand5() int {
	return rand.Intn(5) + 1
}

// Rand7 is Rand7With on top of the built-in Rand5.
func Rand7() int {
	return Rand7With(Rand5)
}

// Rand7With combines two independent rand5() calls into a uniformly random integer in [1, 25]:
// (rand5() - 1) * 5 + rand5() covers 1..25 with each value equally likely. Reject values above 21 (the
// largest multiple of 7 that fits in the range) and resample, so the remaining 1..21 values map onto 1..7
// with exactly uniform probability -- no bias, just an unbounded (but geometrically fast-terminating)
// number of retries.
//
// Time Complexity: O(1) expected (rejection probability 4/25 per try)
// Space Complexity: O(1)
func Rand7With(rand5Fn func() int) int {
	for {
		num := (rand5Fn()-1)*5 + rand5Fn()
		if num <= 21 {
			return (num-1)%7 + 1
		}
	}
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

// sequence returns a supplier replaying the given values in order (panics once they run out).
func sequence(values ...int) func() int {
	position := 0
	return func() int {
		if position >= len(values) {
			panic("no more values")
		}
		v := values[position]
		position++
		return v
	}
}

func main() {
	trials := 10000
	rng := rand.New(rand.NewSource(75))
	inRange := true
	seen := make([]bool, 8)
	for i := 0; i < trials; i++ {
		v := Rand7With(func() int { return rng.Intn(5) + 1 })
		inRange = inRange && 1 <= v && v <= 7
		if v >= 1 && v <= 7 {
			seen[v] = true
		}
	}
	allSeen := true
	for v := 1; v <= 7; v++ {
		allSeen = allSeen && seen[v]
	}
	check(1, inRange, fmt.Sprintf("All %d results within [1, 7]", trials))
	check(2, allSeen, "All values 1-7 appeared at least once")

	// Deterministic check: feed a fixed cycle of rand5() outputs and confirm the mapping/rejection logic
	// behaves as designed. The first pair produces a value above the rejection threshold, forcing a retry;
	// the second pair is then the one actually mapped to a result.
	result := Rand7With(sequence(5, 5, // (5-1)*5+5 = 25 -> rejected (>21), retry
		5, 1)) // (5-1)*5+1 = 21 -> maps to (21-1)%7+1 = 7
	check(3, result == 7, fmt.Sprintf("Deterministic sequence | Expected: 7, Got: %d", result))

	// Extra: exhaustively enumerate all 25 equally likely pairs; the 21 accepted ones must hit each of
	// 1..7 exactly three times (exact uniformity), and the 4 others are rejected.
	hits := make([]int, 8)
	rejected := 0
	for a := 1; a <= 5; a++ {
		for b := 1; b <= 5; b++ {
			num := (a-1)*5 + b
			if num <= 21 {
				hits[Rand7With(sequence(a, b))]++
			} else {
				rejected++
			}
		}
	}
	uniform := rejected == 4
	for v := 1; v <= 7; v++ {
		uniform = uniform && hits[v] == 3
	}
	check(4, uniform, "enumerating all 25 pairs: 21 accepted, each of 1-7 exactly 3 times, 4 rejected")

	defaultInRange := true
	for i := 0; i < 2000; i++ {
		v := Rand7()
		defaultInRange = defaultInRange && 1 <= v && v <= 7
	}
	check(5, defaultInRange, "default rand5() source yields values in [1, 7]")

	if failures > 0 {
		os.Exit(1)
	}
}
