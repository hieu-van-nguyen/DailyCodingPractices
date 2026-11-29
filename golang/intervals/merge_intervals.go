//go:build ignore

// This problem was asked by Snapchat.
//
// Given a list of possibly overlapping intervals, return a new list of
// intervals where all overlapping intervals have been merged.
//
// The input list is not necessarily ordered in any way.
//
// For example, given [(1, 3), (5, 8), (4, 10), (20, 25)], you should
// return [(1, 3), (4, 10), (20, 25)].

package main

import (
	"cmp"
	"fmt"
	"os"
	"slices"
)

// MergeIntervals sorts by start so any intervals that overlap become adjacent in the list. Walk through once,
// extending the current merged interval's end whenever the next interval starts at or before it; otherwise the
// current merged interval is final and a new one begins. Each interval is a {start, end} pair; the input (and
// the pairs in it) is not modified.
//
// Time Complexity: O(n log n), dominated by the sort
// Space Complexity: O(n) for the output
func MergeIntervals(intervals [][]int64) [][]int64 {
	if len(intervals) == 0 {
		return [][]int64{}
	}

	sorted := slices.Clone(intervals)
	slices.SortStableFunc(sorted, func(a, b []int64) int { return cmp.Compare(a[0], b[0]) })
	merged := [][]int64{{sorted[0][0], sorted[0][1]}}

	for _, interval := range sorted[1:] {
		start, end := interval[0], interval[1]
		last := merged[len(merged)-1]
		if start <= last[1] {
			last[1] = max(last[1], end)
		} else {
			merged = append(merged, []int64{start, end})
		}
	}

	return merged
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

// equalPairs compares two lists of pairs by value (an empty and a nil list are equal).
func equalPairs(a, b [][]int64) bool {
	return slices.EqualFunc(a, b, func(x, y []int64) bool { return slices.Equal(x, y) })
}

func main() {
	inputs := [][][]int64{
		{{1, 3}, {5, 8}, {4, 10}, {20, 25}},
		{},
		{{1, 5}},
		{{1, 4}, {4, 5}},          // touching endpoints merge
		{{1, 10}, {2, 3}, {4, 5}}, // fully nested intervals
		{{5, 6}, {1, 2}},          // unordered input, no overlap
	}
	expecteds := [][][]int64{
		{{1, 3}, {4, 10}, {20, 25}},
		{},
		{{1, 5}},
		{{1, 5}},
		{{1, 10}},
		{{1, 2}, {5, 6}},
	}
	for i, input := range inputs {
		result := MergeIntervals(input)
		check(i+1, equalPairs(result, expecteds[i]),
			fmt.Sprintf("intervals=%v | Expected: %v, Got: %v", input, expecteds[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
