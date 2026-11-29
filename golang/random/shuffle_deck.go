//go:build ignore

// This problem was asked by Facebook.
//
// Given a function that generates perfectly random numbers between 1 and k
// (inclusive), where k is an input, write a function that shuffles a deck
// of cards represented as a slice using only swaps.
//
// It should run in O(N) time.
//
// Hint: Make sure each one of the 52! permutations of the deck is equally
// likely.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// RandK returns a perfectly random integer in [1, k], inclusive.
func RandK(k int) int {
	return rand.Intn(k) + 1
}

// Shuffle shuffles the deck in place using the default RandK; returns the same slice.
func Shuffle[T any](deck []T) []T {
	return ShuffleWith(deck, RandK)
}

// ShuffleWith does a Fisher-Yates shuffle, in place. Walking from the last index down to 1, pick a uniformly
// random index in [0, i] (via randKFn(i + 1), which returns 1..i+1) and swap it into position i. Each of the
// n! orderings is reached by exactly one sequence of choices, so every permutation is equally likely.
//
// Time Complexity: O(n)
// Space Complexity: O(1) extra (shuffles in place)
func ShuffleWith[T any](deck []T, randKFn func(int) int) []T {
	n := len(deck)
	for i := n - 1; i > 0; i-- {
		j := randKFn(i+1) - 1
		deck[i], deck[j] = deck[j], deck[i]
	}
	return deck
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
	// Deterministic trace on deck=[1,2,3,4]:
	//   i=3: randK(4) -> 4 -> j=3 -> swap(3,3) no-op -> [1,2,3,4]
	//   i=2: randK(3) -> 1 -> j=0 -> swap(2,0)        -> [3,2,1,4]
	//   i=1: randK(2) -> 2 -> j=1 -> swap(1,1) no-op  -> [3,2,1,4]
	fixedSequence := []int{4, 1, 2}
	position := 0
	fakeRandK := func(k int) int {
		v := fixedSequence[position]
		position++
		return v
	}
	deck := []int{1, 2, 3, 4}
	result := ShuffleWith(deck, fakeRandK)
	expected := []int{3, 2, 1, 4}
	check(1, slices.Equal(result, expected), fmt.Sprintf("Deterministic sequence | Expected: %v, Got: %v", expected, result))

	// Live-random path: only assert the hard invariant (it's still a permutation of the original deck).
	original := make([]int, 0, 52)
	for i := 1; i <= 52; i++ {
		original = append(original, i)
	}
	shuffled := Shuffle(slices.Clone(original))
	sorted := slices.Clone(shuffled)
	slices.Sort(sorted)
	check(2, slices.Equal(sorted, original), "52-card shuffle is a permutation of the original deck")

	// Edge cases: empty and single-element decks are no-ops.
	emptyResult := Shuffle([]int{})
	check(3, len(emptyResult) == 0, fmt.Sprintf("Empty deck | Expected: [], Got: %v", emptyResult))

	singleResult := Shuffle([]int{7})
	check(4, slices.Equal(singleResult, []int{7}), fmt.Sprintf("Single-card deck | Expected: [7], Got: %v", singleResult))

	if failures > 0 {
		os.Exit(1)
	}
}
