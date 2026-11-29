//go:build ignore

// This problem was asked by Google.
//
// Given an integer n and a list of integers l, write a function that
// randomly generates a number from 0 to n-1 that isn't in l (uniform).

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// RandExcluding uses the default generator drawing uniformly from [0, n - 1].
func RandExcluding(n int, excluded []int) (int, error) {
	return RandExcludingWith(n, excluded, nil)
}

// RandExcludingWith does rejection sampling: draw uniformly from [0, n - 1] and retry whenever the draw lands
// in the excluded set. Every allowed value has equal probability of being accepted on each try, so the
// conditional distribution over accepted draws is exactly uniform over the allowed values.
//
// Requires at least one value in [0, n - 1] to not be excluded, or the retry loop would never terminate.
// As in the Python version the check is on the number of distinct excluded values: if it is at least n,
// an error is returned (even if some excluded values lie outside [0, n - 1]).
// randFn (may be nil) replaces the default uniform draw, for deterministic tests.
//
// Time Complexity: O(1) expected (amortized over the n / (n - |excluded|) expected tries), after an
// O(|excluded|) set conversion
// Space Complexity: O(|excluded|)
func RandExcludingWith(n int, excluded []int, randFn func() int) (int, error) {
	excludedSet := make(map[int]struct{}, len(excluded))
	for _, v := range excluded {
		excludedSet[v] = struct{}{}
	}
	if len(excludedSet) >= n {
		return 0, errors.New("every value in [0, n - 1] is excluded; no valid draw exists")
	}

	draw := randFn
	if draw == nil {
		draw = func() int { return rand.Intn(n) }
	}

	for {
		candidate := draw()
		if _, bad := excludedSet[candidate]; !bad {
			return candidate, nil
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

// sequence returns a func replaying the given values in order (panics once they run out).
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
	// Deterministic trace: the fixture must START with an excluded value so the rejection/retry branch is
	// actually exercised.
	result1, _ := RandExcludingWith(5, []int{2, 4}, sequence(2, 4, 1))
	check(1, result1 == 1, fmt.Sprintf("Rejects 2, 4, then accepts 1 | Expected: 1, Got: %d", result1))

	// No rejection needed.
	result2, _ := RandExcludingWith(5, []int{0, 1}, sequence(3))
	check(2, result2 == 3, fmt.Sprintf("No rejection needed | Expected: 3, Got: %d", result2))

	// Live-random path: only assert hard invariants -- range, never in the excluded list, and every allowed
	// value eventually appears (the latter with a seeded generator).
	excluded := []int{1, 3}
	inRange := true
	neverExcluded := true
	for i := 0; i < 2000; i++ {
		v, _ := RandExcluding(5, excluded)
		inRange = inRange && 0 <= v && v < 5
		neverExcluded = neverExcluded && !slices.Contains(excluded, v)
	}
	rng := rand.New(rand.NewSource(2024))
	results := map[int]struct{}{}
	for i := 0; i < 2000; i++ {
		v, _ := RandExcludingWith(5, excluded, func() int { return rng.Intn(5) })
		results[v] = struct{}{}
	}
	got := make([]int, 0, len(results))
	for v := range results {
		got = append(got, v)
	}
	slices.Sort(got)
	check(3, inRange, "All results within [0, n-1]")
	check(4, neverExcluded, "No result is ever in the excluded list")
	check(5, slices.Equal(got, []int{0, 2, 4}), fmt.Sprintf("All allowed values appeared at least once | Got: %v", got))

	// Every value excluded -> no valid draw exists, should return an error.
	_, err := RandExcluding(3, []int{0, 1, 2})
	check(6, err != nil, "All values excluded returns an error (Java: IllegalArgumentException)")

	// Extra: duplicates in the list count once; n <= 0 has no valid draw either.
	dup, dupErr := RandExcludingWith(3, []int{0, 0, 0, 1, 1}, sequence(0, 1, 2))
	duplicatesOk := dupErr == nil && dup == 2
	_, zeroErr := RandExcluding(0, nil)
	zeroRaises := zeroErr != nil
	check(7, duplicatesOk && zeroRaises, "duplicate excluded values count once; n = 0 returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
