//go:build ignore

// This problem was asked by Google.
//
// The power set of a set is the set of all its subsets. Write a function
// that, given a set, generates its power set.
//
// For example, given the set {1, 2, 3}, it should return
// {{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}}.
//
// You may also use a list or array to represent a set.

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
)

// PowerSet uses iterative doubling: starting from just the empty subset, each new element doubles the
// collection of subsets built so far by adding a copy of every existing subset with that element appended.
// The input is read in order and is not modified; each subset keeps that order.
//
// Time Complexity: O(n * 2^n) (2^n subsets, each up to size n)
// Space Complexity: O(n * 2^n) for the output
func PowerSet[T any](elements []T) [][]T {
	subsets := [][]T{{}}
	for _, elem := range elements {
		size := len(subsets)
		for i := 0; i < size; i++ {
			extended := make([]T, len(subsets[i]), len(subsets[i])+1)
			copy(extended, subsets[i])
			extended = append(extended, elem)
			subsets = append(subsets, extended)
		}
	}
	return subsets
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

// subsetKey is a canonical text form of a subset of ints (sorted, so it behaves like a Java Set).
func subsetKey(subset []int) string {
	sorted := slices.Clone(subset)
	slices.Sort(sorted)
	return fmt.Sprint(sorted)
}

// keySet collects the canonical keys of the given subsets into a set.
func keySet(subsets [][]int) map[string]struct{} {
	keys := map[string]struct{}{}
	for _, s := range subsets {
		keys[subsetKey(s)] = struct{}{}
	}
	return keys
}

func sameKeys(a, b map[string]struct{}) bool {
	if len(a) != len(b) {
		return false
	}
	for k := range a {
		if _, ok := b[k]; !ok {
			return false
		}
	}
	return true
}

func main() {
	inputs := [][]int{{1, 2, 3}, {}, {1}}
	expected := [][][]int{
		{{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}},
		{{}},
		{{}, {1}},
	}
	for i, elements := range inputs {
		result := PowerSet(elements)
		got := keySet(result)
		countOk := len(result) == 1<<len(elements)
		var parts []string
		for _, e := range elements {
			parts = append(parts, fmt.Sprint(e))
		}
		check(i+1, sameKeys(got, keySet(expected[i])) && countOk,
			fmt.Sprintf("Input: [%s] | Expected %d subsets, Got %d", strings.Join(parts, ", "), 1<<len(elements), len(result)))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
