//go:build ignore

// This problem was asked by Microsoft.
//
// Given a number in the form of a list of digits, return all possible
// permutations.
//
// For example, given [1,2,3], return [[1,2,3],[1,3,2],[2,1,3],[2,3,1],
// [3,1,2],[3,2,1]].

package main

import (
	"fmt"
	"os"
	"slices"
)

// Permutations backtracks: build each permutation one position at a time, at
// each step choosing an unused digit (tracked by a used slice rather than
// removing from the input, so the original order is preserved for choosing
// digits in input order) and recursing into the remaining positions. Choosing
// digits in their original left-to-right order at every step produces the
// permutations in lexicographic order for free when the input itself is
// already sorted. An empty input yields a slice holding one empty permutation.
//
// Time Complexity: O(n * n!) -- n! permutations, each O(n) to build
// Space Complexity: O(n) recursion depth, plus O(n * n!) for the output
func Permutations[T any](digits []T) [][]T {
	result := [][]T{}
	permBacktrack(digits, make([]T, 0, len(digits)), make([]bool, len(digits)), &result)
	return result
}

func permBacktrack[T any](digits []T, current []T, used []bool, result *[][]T) {
	if len(current) == len(digits) {
		perm := make([]T, len(current))
		copy(perm, current)
		*result = append(*result, perm)
		return
	}
	for i := range digits {
		if !used[i] {
			used[i] = true
			permBacktrack(digits, append(current, digits[i]), used, result)
			used[i] = false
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

func equalNested(a, b [][]int) bool {
	return slices.EqualFunc(a, b, slices.Equal[[]int])
}

func main() {
	result1 := Permutations([]int{1, 2, 3})
	expected1 := [][]int{{1, 2, 3}, {1, 3, 2}, {2, 1, 3}, {2, 3, 1}, {3, 1, 2}, {3, 2, 1}}
	check(1, equalNested(result1, expected1), fmt.Sprintf("permutations([1,2,3]) | Expected: %v, Got: %v", expected1, result1))

	result2 := Permutations([]int{})
	check(2, equalNested(result2, [][]int{{}}), fmt.Sprintf("permutations([]) | Expected: [[]], Got: %v", result2))

	result3 := Permutations([]int{7})
	check(3, equalNested(result3, [][]int{{7}}), fmt.Sprintf("permutations([7]) | Expected: [[7]], Got: %v", result3))

	result4 := Permutations([]int{1, 2})
	expected4 := [][]int{{1, 2}, {2, 1}}
	check(4, equalNested(result4, expected4), fmt.Sprintf("permutations([1,2]) | Expected: %v, Got: %v", expected4, result4))

	if failures > 0 {
		os.Exit(1)
	}
}
