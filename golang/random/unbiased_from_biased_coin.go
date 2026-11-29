//go:build ignore

// This problem was asked by Square.
//
// Assume you have access to a function TossBiased() which returns 0 or 1
// with a probability that's not 50-50 (but also not 0-100 or 100-0). You
// do not know the bias of the coin.
//
// Write a function to simulate an unbiased coin toss.

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// TossBiased is a biased coin: returns 1 with probability 0.7, 0 with probability 0.3.
func TossBiased() int {
	if rand.Float64() < 0.7 {
		return 1
	}
	return 0
}

// TossBiasedWith is the same biased coin driven by a caller-supplied (e.g. seeded) generator.
func TossBiasedWith(rng *rand.Rand) int {
	if rng.Float64() < 0.7 {
		return 1
	}
	return 0
}

// UnbiasedToss is an unbiased toss from the default biased coin.
func UnbiasedToss() int {
	return UnbiasedTossWith(TossBiased)
}

// UnbiasedTossWith uses Von Neumann's trick: toss the biased coin twice. P(0,1) and P(1,0) are both p*(1-p) --
// exactly equal regardless of the bias p -- so treat (0,1) as "unbiased 0" and (1,0) as "unbiased 1". A (0,0)
// or (1,1) pair is uninformative (it doesn't distinguish the coin's two faces), so discard it and retry.
//
// Time Complexity: O(1) expected (retry probability < 1 as long as the coin isn't deterministic)
// Space Complexity: O(1)
func UnbiasedTossWith(tossBiasedFn func() int) int {
	for {
		first := tossBiasedFn()
		second := tossBiasedFn()
		if first == 0 && second == 1 {
			return 0
		}
		if first == 1 && second == 0 {
			return 1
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

func sequence(values ...int) func() int {
	position := 0
	return func() int {
		v := values[position]
		position++
		return v
	}
}

func main() {
	// Deterministic trace: (1,1) is discarded (uninformative), then (0,1) maps to 0.
	result1 := UnbiasedTossWith(sequence(1, 1, 0, 1))
	check(1, result1 == 0, fmt.Sprintf("(1,1) discarded, then (0,1) -> 0 | Expected: 0, Got: %d", result1))

	// Second deterministic trace: (0,0) discarded, then (1,0) -> 1.
	result2 := UnbiasedTossWith(sequence(0, 0, 1, 0))
	check(2, result2 == 1, fmt.Sprintf("(0,0) discarded, then (1,0) -> 1 | Expected: 1, Got: %d", result2))

	// Live-random path with the actual biased coin (seeded for determinism): only assert the hard invariants.
	rng := rand.New(rand.NewSource(2024))
	seen := map[int]struct{}{}
	inRange := true
	for i := 0; i < 2000; i++ {
		v := UnbiasedTossWith(func() int { return TossBiasedWith(rng) })
		inRange = inRange && (v == 0 || v == 1)
		seen[v] = struct{}{}
	}
	_, has0 := seen[0]
	_, has1 := seen[1]
	check(3, inRange, "All results are 0 or 1")
	check(4, len(seen) == 2 && has0 && has1, "Both outcomes occur over 2000 trials")

	if failures > 0 {
		os.Exit(1)
	}
}
