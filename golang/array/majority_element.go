//go:build ignore

// This problem was asked by MongoDB.
//
// Given a list of elements, find the majority element, which appears more
// than half the time (> floor(len(lst) / 2.0)).
//
// You can assume that such element exists.
//
// For example, given [1, 2, 1, 1, 3, 4, 0], return 1.
//
// Erratum: the prompt's own example has no majority element under its own
// definition -- 1 appears 3 times in 7 elements, and 3 is not > floor(7 /
// 2) = 3. It is the most frequent element (a plurality), which is why the
// expected answer is 1. Two functions are provided: `most_frequent`
// reproduces the prompt's example (and equals the majority element
// whenever one exists), and `majority_element` is the O(1)-space
// Boyer-Moore solution for inputs that really do have a majority.
// (In this Go port the two functions are MostFrequent and MajorityElement.)

package main

import (
	"fmt"
	"os"
	"slices"
)

// MostFrequent returns the element with the highest count. When a true majority exists this is that element; on
// the prompt's example (no strict majority) it still returns the intended answer, 1. Ties go to the element that
// appears first in the list. Returns ok=false for an empty list.
//
// Time Complexity: O(n)
// Space Complexity: O(k), where k is the number of distinct elements
func MostFrequent[T comparable](lst []T) (result T, ok bool) {
	if len(lst) == 0 {
		return result, false
	}
	counts := make(map[T]int)
	top := 0
	for _, item := range lst {
		counts[item]++
		top = max(top, counts[item])
	}
	for _, item := range lst {
		if counts[item] == top {
			return item, true
		}
	}
	return result, false // unreachable: some element always has the top count
}

// MajorityElement is Boyer-Moore voting. Keep a candidate and a counter: a matching element increments the
// counter, a different one decrements it, and when the counter hits zero the next element becomes the candidate.
// Every decrement cancels one occurrence of the candidate against one occurrence of something else; since a strict
// majority outnumbers all other elements combined, it is the one left standing.
//
// Only valid when a strict majority really exists, as the prompt promises; no verification pass is made,
// so on input without one the result is just whatever candidate survives. (That is exactly why it cannot be
// used on the prompt's example -- see the erratum above.) Returns ok=false for an empty list.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func MajorityElement[T comparable](lst []T) (candidate T, ok bool) {
	count := 0
	for _, item := range lst {
		if count == 0 {
			candidate = item
			ok = true
		}
		if item == candidate {
			count++
		} else {
			count--
		}
	}
	return candidate, ok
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

func checkMajority[T comparable](number int, lst []T, expected T) {
	snapshot := slices.Clone(lst)
	boyerMoore, bmOk := MajorityElement(lst)
	frequent, mfOk := MostFrequent(lst)
	ok := bmOk && mfOk && boyerMoore == expected && frequent == expected && slices.Equal(lst, snapshot)
	check(number, ok, fmt.Sprintf("lst=%v | Expected: %v, Boyer-Moore: %v, mostFrequent: %v",
		lst, expected, boyerMoore, frequent))
}

func main() {
	promptExample := []int{1, 2, 1, 1, 3, 4, 0}
	result, found := MostFrequent(promptExample)
	check(1, found && result == 1, fmt.Sprintf("mostFrequent on the prompt's example | Expected: 1, Got: %d", result))

	// Inputs that genuinely have a strict majority: both functions must agree.
	testNumber := 1
	next := func() int { testNumber++; return testNumber }
	checkMajority(next(), []int{5}, 5)
	checkMajority(next(), []int{2, 2}, 2)
	checkMajority(next(), []int{3, 3, 4}, 3)
	checkMajority(next(), []int{4, 3, 3}, 3)                      // majority at the end
	checkMajority(next(), []int{1, 2, 2, 1, 1}, 1)                // candidate flips before settling
	checkMajority(next(), []string{"a", "b", "a", "c", "a"}, "a") // non-numeric elements
	checkMajority(next(), []int{7, 7, 7, 7}, 7)
	checkMajority(next(), []int{1, 2, 3, 3, 3, 3, 2, 1, 3}, 3)
	checkMajority(next(), []int{0, 0, 1, 1, 0}, 0) // zero as the majority

	testNumber++
	_, nonEmpty := MostFrequent([]int{})
	check(testNumber, !nonEmpty, "mostFrequent on an empty list | Expected: nil (ok=false)")

	if failures > 0 {
		os.Exit(1)
	}
}
