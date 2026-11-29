//go:build ignore

// This problem was asked by Twitter.
//
// A permutation can be specified by an array P, where P[i] represents the
// location of the element at i in the permutation. For example, [2, 1, 0]
// represents the permutation where elements at the index 0 and 2 are
// swapped.
//
// Given an array and a permutation, apply the permutation to the array. For
// example, given the array ["a", "b", "c"] and the permutation [2, 1, 0],
// return ["c", "b", "a"]

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
)

var errInvalidPermutation = errors.New("permutation must contain each index 0..n-1 exactly once")

// ApplyPermutation applies the permutation to the items and returns a new slice.
//
// Reading: permutation[i] is the NEW position of the element currently at index i, so
// result[permutation[i]] = items[i]. (The prompt's example [2, 1, 0] is its own inverse, so it cannot
// distinguish this from the opposite reading "result[i] = items[permutation[i]]". They differ for cycles:
// with ["a", "b", "c"] and [1, 2, 0] this reading gives ["c", "a", "b"], the other gives ["b", "c", "a"].
// The wording "location of the element at i" supports the reading used here.)
//
// The input slice is not modified. Returns an error if the lengths differ or the
// permutation is not a rearrangement of 0..n-1.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func ApplyPermutation[T any](items []T, permutation []int) ([]T, error) {
	n := len(items)
	if len(permutation) != n || !isRearrangement(permutation) {
		return nil, errInvalidPermutation
	}

	result := make([]T, n)
	for i := 0; i < n; i++ {
		result[permutation[i]] = items[i]
	}
	return result, nil
}

func isRearrangement(permutation []int) bool {
	seen := make([]bool, len(permutation))
	for _, destination := range permutation {
		if destination < 0 || destination >= len(permutation) || seen[destination] {
			return false
		}
		seen[destination] = true
	}
	return true
}

// InvertPermutation returns the permutation that undoes permutation: inverse[permutation[i]] = i.
func InvertPermutation(permutation []int) []int {
	inverse := make([]int, len(permutation))
	for i := 0; i < len(permutation); i++ {
		inverse[permutation[i]] = i
	}
	return inverse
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
	result, _ := ApplyPermutation([]string{"a", "b", "c"}, []int{2, 1, 0})
	check(1, slices.Equal(result, []string{"c", "b", "a"}), fmt.Sprintf("prompt example | Expected: [c b a], Got: %v", result))

	result, _ = ApplyPermutation([]string{"a", "b", "c"}, []int{1, 2, 0})
	check(2, slices.Equal(result, []string{"c", "a", "b"}),
		fmt.Sprintf("a 3-cycle: a -> 1, b -> 2, c -> 0 | Expected: [c a b], Got: %v", result))

	empty, err := ApplyPermutation([]string{}, []int{})
	check(3, err == nil && len(empty) == 0, "empty")
	identity, _ := ApplyPermutation([]int{5, 6, 7}, []int{0, 1, 2})
	check(4, slices.Equal(identity, []int{5, 6, 7}), "identity permutation")

	letters := []string{"w", "x", "y", "z"}
	permutation := []int{3, 0, 2, 1}
	placed0, _ := ApplyPermutation(letters, permutation)
	restored, _ := ApplyPermutation(placed0, InvertPermutation(permutation))
	check(5, slices.Equal(restored, letters), "the inverse permutation restores the original")

	source := []string{"a", "b", "c"}
	_, _ = ApplyPermutation(source, []int{2, 1, 0})
	check(6, slices.Equal(source, []string{"a", "b", "c"}), "input is not modified")

	badItems := [][]int{{1, 2, 3}, {1, 2, 3}, {1, 2}}
	badPermutations := [][]int{{0, 0, 1}, {0, 1}, {1, 2}}
	for c := 0; c < len(badItems); c++ {
		number := 7 + c
		_, err := ApplyPermutation(badItems[c], badPermutations[c])
		bad := fmt.Sprint(badPermutations[c])
		if err != nil {
			check(number, true, "invalid permutation "+bad+" raises an error")
		} else {
			check(number, false, "invalid permutation "+bad+" | Expected: error")
		}
	}

	rng := rand.New(rand.NewSource(32))
	bad := 0
	firstBad := "[]"
	for round := 0; round < 200; round++ {
		n := rng.Intn(10)
		items := make([]int, n)
		order := make([]int, n)
		for i := 0; i < n; i++ {
			items[i] = rng.Intn(100)
			order[i] = i
		}
		rng.Shuffle(len(order), func(i, j int) { order[i], order[j] = order[j], order[i] })
		p := order
		placed, err := ApplyPermutation(items, p)
		good := err == nil
		for i := 0; good && i < n; i++ {
			if placed[p[i]] != items[i] {
				good = false
			}
		}
		if !good {
			if bad == 0 {
				firstBad = fmt.Sprintf("%v with %v", items, p)
			}
			bad++
		}
	}
	if bad == 0 {
		firstBad = "[]"
	}
	check(10, bad == 0, "200 seeded random permutations place every element where P says | Bad: "+firstBad)

	if failures > 0 {
		os.Exit(1)
	}
}
