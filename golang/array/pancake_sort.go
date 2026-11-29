//go:build ignore

// Good morning! Here's your coding interview problem for today.
//
// Given a list, sort it using this method: reverse(lst, i, j), which
// reverses lst from i to j

package main

import (
	"fmt"
	"os"
	"slices"
)

// Reverser is the reversal primitive, as a pluggable operation so callers can
// count or inspect the calls.
type Reverser func(lst []int, i, j int)

// Reverse is the one allowed primitive: it reverses lst[i..j] (inclusive) in
// place.
func Reverse(lst []int, i, j int) {
	for i < j {
		lst[i], lst[j] = lst[j], lst[i]
		i++
		j--
	}
}

// SortWithReverse sorts using the default Reverse primitive; see
// SortWithReverseFn.
func SortWithReverse(lst []int) []int {
	return SortWithReverseFn(lst, Reverse)
}

// SortWithReverseFn is a selection sort driven only by reversals (pancake
// sorting). For each position end from the back of the array down to 1: find
// the index of the largest element in lst[0..end], reverse lst[0..index] to
// bring it to the front, then reverse lst[0..end] to drop it into its final
// place at end. All mutation goes through reverseFn, so a caller can count or
// inspect the operations. If the maximum is already in place no reversals are
// made for that position.
//
// Mutates lst in place and returns it. Uses at most 2(n - 1) reversals.
//
// Time Complexity: O(n^2)
// Space Complexity: O(1)
func SortWithReverseFn(lst []int, reverseFn Reverser) []int {
	for end := len(lst) - 1; end > 0; end-- {
		maxIndex := 0
		for k := 1; k <= end; k++ {
			if lst[k] > lst[maxIndex] {
				maxIndex = k
			}
		}
		if maxIndex == end {
			continue
		}
		if maxIndex != 0 {
			reverseFn(lst, 0, maxIndex)
		}
		reverseFn(lst, 0, end)
	}
	return lst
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
	testCases := [][]int{
		{3, 1, 2},
		{5, 4, 3, 2, 1},
		{1, 2, 3, 4, 5},
		{},
		{7},
		{2, 2, 1, 1},
		{9, -3, 5, 0, -3, 12},
		{4, 3, 5, 1, 2},
	}

	number := 0
	for _, lst := range testCases {
		number++
		original := slices.Clone(lst)
		sortedCopy := slices.Clone(lst)
		slices.Sort(sortedCopy)
		result := SortWithReverse(lst)
		// Same backing array as the input (Java: result == lst).
		sameSlice := len(result) == len(lst) && (len(lst) == 0 || &result[0] == &lst[0])
		ok := sameSlice && slices.Equal(result, sortedCopy)
		check(number, ok, fmt.Sprintf("%v | Expected: %v, Got: %v", original, sortedCopy, result))
	}

	// Every mutation must route through Reverse(): a spy that records the
	// calls and applies them to a shadow array must reproduce the result.
	number++
	var calls [][2]int
	spy := func(lst []int, i, j int) {
		calls = append(calls, [2]int{i, j})
		Reverse(lst, i, j)
	}

	data := []int{4, 3, 5, 1, 2}
	SortWithReverseFn(data, spy)
	replay := []int{4, 3, 5, 1, 2}
	for _, call := range calls {
		Reverse(replay, call[0], call[1])
	}
	ok := slices.Equal(replay, data) && slices.Equal(data, []int{1, 2, 3, 4, 5}) &&
		len(calls) > 0 && len(calls) <= 2*(len(data)-1)
	check(number, ok, fmt.Sprintf("replaying only the recorded reverse() calls reproduces the sort (%d calls, limit 2(n-1)=%d)",
		len(calls), 2*(len(data)-1)))

	number++
	calls = calls[:0]
	SortWithReverseFn([]int{1, 2, 3}, spy)
	check(number, len(calls) == 0, fmt.Sprintf("already-sorted input makes no reversals | Got: %d calls", len(calls)))

	if failures > 0 {
		os.Exit(1)
	}
}
