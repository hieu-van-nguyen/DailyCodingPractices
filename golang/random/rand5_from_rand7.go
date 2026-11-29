//go:build ignore

// This problem was asked by Two Sigma.
//
// Using a function rand7() that returns an integer from 1 to 7 (inclusive)
// with uniform probability, implement a function rand5() that returns an
// integer from 1 to 5 (inclusive).

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// Rand7 is the given primitive: a uniform integer from 1 to 7 (inclusive).
func Rand7() int {
	return rand.Intn(7) + 1
}

// Rand5 is Rand5With on top of the built-in Rand7.
func Rand5() int {
	return Rand5With(Rand7)
}

// Rand5With uses rejection sampling: 1..7 doesn't divide evenly into 5 equal buckets, so reject any draw above
// 5 and retry -- the remaining 1..5 values are exactly uniform.
//
// Time Complexity: O(1) expected (rejection probability 2/7 per try)
// Space Complexity: O(1)
func Rand5With(rand7Fn func() int) int {
	for {
		num := rand7Fn()
		if num <= 5 {
			return num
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
	// Deterministic trace: the sequence must START with a rejected value (6 or 7) so the retry branch is
	// actually exercised, not skipped.
	result := Rand5With(sequence(7, 6, 3))
	check(1, result == 3, fmt.Sprintf("Deterministic sequence (7, 6 rejected, then 3) | Expected: 3, Got: %d", result))

	// A sequence with no rejections at all.
	result2 := Rand5With(sequence(5))
	check(2, result2 == 5, fmt.Sprintf("No rejection needed | Expected: 5, Got: %d", result2))

	// Live-random path (seeded here): only assert hard invariants -- range and that every value 1-5 is
	// eventually seen -- never a distribution claim.
	rng := rand.New(rand.NewSource(57))
	seen := make([]int, 6)
	inRange := true
	for i := 0; i < 5000; i++ {
		v := Rand5With(func() int { return rng.Intn(7) + 1 })
		inRange = inRange && 1 <= v && v <= 5
		if v >= 1 && v <= 5 {
			seen[v]++
		}
	}
	allSeen := true
	for v := 1; v <= 5; v++ {
		allSeen = allSeen && seen[v] > 0
	}
	check(3, inRange, "All results within [1, 5]")
	check(4, allSeen, "All values 1-5 appeared at least once")

	// Extra: the default Rand7 source stays in range, and every accepted input maps to itself.
	defaultInRange := true
	for i := 0; i < 2000; i++ {
		v := Rand5()
		defaultInRange = defaultInRange && 1 <= v && v <= 5
	}
	identity := true
	for v := 1; v <= 5; v++ {
		identity = identity && Rand5With(sequence(v)) == v
	}
	check(5, defaultInRange && identity, "default rand7() source yields values in [1, 5]; inputs 1-5 are accepted unchanged")

	if failures > 0 {
		os.Exit(1)
	}
}
