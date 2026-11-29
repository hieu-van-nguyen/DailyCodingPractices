//go:build ignore

// This problem was asked by Stripe.
//
// Given a collection of intervals, find the minimum number of intervals you
// need to remove to make the rest of the intervals non-overlapping.
//
// Intervals can "touch", such as [0, 1] and [1, 2], but they won't be
// considered overlapping.
//
// For example, given the intervals (7, 9), (2, 4), (5, 8), return 1 as the
// last interval can be removed and the first two won't overlap.
//
// The intervals are not necessarily sorted in any order.

package main

import (
	"cmp"
	"fmt"
	"math"
	"math/rand"
	"os"
	"reflect"
	"slices"
)

// MinRemovals returns the minimum number of intervals to remove so the rest do not overlap.
//
// Classic activity selection. Keeping the maximum number of mutually compatible intervals is the same as
// removing the minimum, so sort by END time and greedily keep every interval that starts at or after the end
// of the last one kept. Finishing earliest leaves the most room for what follows. An interval starting
// exactly where the last one ended just touches it and is kept. Answer = total - kept.
//
// Each interval is a {start, end} pair. The input is not modified. Duplicates count as overlapping each
// other.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n) for the sorted copy
func MinRemovals(intervals [][]int64) int {
	sorted := slices.Clone(intervals)
	slices.SortStableFunc(sorted, func(a, b []int64) int { return cmp.Compare(a[1], b[1]) })
	kept := 0
	lastEnd := int64(math.MinInt64)
	for _, interval := range sorted {
		if interval[0] >= lastEnd {
			kept++
			lastEnd = interval[1]
		}
	}
	return len(intervals) - kept
}

// MinRemovalsBruteForce is an independent oracle: find the largest subset (by bitmask) with no overlapping pair.
func MinRemovalsBruteForce(intervals [][]int64) int {
	n := len(intervals)
	bestKept := 0
	for mask := 0; mask < (1 << n); mask++ {
		var chosen [][]int64
		for i := 0; i < n; i++ {
			if mask>>i&1 != 0 {
				chosen = append(chosen, intervals[i])
			}
		}
		disjoint := true
		for i := 0; i < len(chosen) && disjoint; i++ {
			for j := i + 1; j < len(chosen); j++ {
				a := chosen[i]
				b := chosen[j]
				if !(a[1] <= b[0] || b[1] <= a[0]) {
					disjoint = false
					break
				}
			}
		}
		if disjoint {
			bestKept = max(bestKept, len(chosen))
		}
	}
	return n - bestKept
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
	inputs := [][][]int64{
		{{7, 9}, {2, 4}, {5, 8}},
		{},
		{{1, 5}},
		{{0, 1}, {1, 2}, {2, 3}},          // touching intervals are fine
		{{1, 3}, {1, 3}, {1, 3}},          // identical intervals
		{{1, 10}, {2, 3}, {4, 5}, {6, 7}}, // drop the long one, keep three
		{{1, 4}, {2, 5}, {3, 6}},
		{{1, 2}, {2, 3}, {3, 4}, {1, 3}},
		{{5, 6}, {1, 2}, {3, 4}}, // unsorted but already disjoint
	}
	expecteds := []int{1, 0, 0, 0, 2, 1, 2, 1, 0}

	testNumber := 0
	for i := range inputs {
		testNumber++
		result := MinRemovals(inputs[i])
		check(testNumber, result == expecteds[i],
			fmt.Sprintf("%v | Expected: %d, Got: %d", inputs[i], expecteds[i], result))
	}

	testNumber++
	original := [][]int64{{7, 9}, {2, 4}, {5, 8}}
	snapshot := [][]int64{{7, 9}, {2, 4}, {5, 8}}
	MinRemovals(original)
	check(testNumber, reflect.DeepEqual(original, snapshot), "input is not modified")

	testNumber++
	rng := rand.New(rand.NewSource(10))
	var bad [][][]int64
	for round := 0; round < 400; round++ {
		intervals := make([][]int64, rng.Intn(9))
		for i := range intervals {
			start := int64(rng.Intn(9))
			intervals[i] = []int64{start, start + int64(rng.Intn(4)) + 1}
		}
		if MinRemovals(intervals) != MinRemovalsBruteForce(intervals) {
			bad = append(bad, intervals)
		}
	}
	badDesc := "[]"
	if len(bad) > 0 {
		badDesc = fmt.Sprint(bad[0])
	}
	check(testNumber, len(bad) == 0, "400 seeded random sets match the subset oracle | Bad: "+badDesc)

	if failures > 0 {
		os.Exit(1)
	}
}
