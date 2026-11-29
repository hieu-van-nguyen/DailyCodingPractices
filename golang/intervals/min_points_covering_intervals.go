//go:build ignore

// This problem was asked by Google.
//
// Given a set of closed intervals, find the smallest set of numbers that
// covers all the intervals. If there are multiple smallest sets, return
// any of them.
//
// For example, given the intervals [0, 3], [2, 6], [3, 4], [6, 9], one set
// of numbers that covers all these intervals is {3, 6}
//
// This problem was asked by Microsoft.
//
// Let X be a set of n intervals on the real line. We say that a set of
// points P "stabs" X if every interval in X contains at least one point in
// P. Compute the smallest set of points that stabs X.
//
// For example, given the intervals [(1, 4), (4, 5), (7, 9), (9, 12)], you
// should return [4, 9]
//
// (Same problem as above, so the same function solves it. Here the answer
// is unique: (1, 4) and (4, 5) share only the point 4, and (7, 9) and
// (9, 12) share only the point 9.)

package main

import (
	"cmp"
	"fmt"
	"math/bits"
	"math/rand"
	"os"
	"reflect"
	"slices"
)

// MinCoverPoints finds a smallest set of points covering every closed interval.
//
// Greedy by right endpoint. Sort intervals by end; walk through them, and whenever an interval isn't already
// covered by the last chosen point, choose that interval's end. The end is the furthest-right point
// that still covers the current interval, so it covers as many of the following intervals as any choice
// could. Intervals are closed, so an interval starting exactly at the last chosen point is covered.
//
// Each interval is a {start, end} pair. Returns a sorted slice of points. The input is not modified. Any
// smallest set is acceptable, and this one may differ from the prompt's {3, 6} while having the same size.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func MinCoverPoints(intervals [][]int64) []int64 {
	sorted := slices.Clone(intervals)
	slices.SortStableFunc(sorted, func(a, b []int64) int { return cmp.Compare(a[1], b[1]) })
	points := []int64{}
	for _, interval := range sorted {
		if len(points) == 0 || interval[0] > points[len(points)-1] {
			points = append(points, interval[1])
		}
	}
	return points
}

// Covers is an independent validity check: does every interval contain some point?
func Covers(points []int64, intervals [][]int64) bool {
	for _, interval := range intervals {
		hit := false
		for _, p := range points {
			if interval[0] <= p && p <= interval[1] {
				hit = true
				break
			}
		}
		if !hit {
			return false
		}
	}
	return true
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

func deepCopy(intervals [][]int64) [][]int64 {
	cp := make([][]int64, len(intervals))
	for i := range intervals {
		cp[i] = slices.Clone(intervals[i])
	}
	return cp
}

func main() {
	names := []string{"prompt example", "disjoint intervals need one point each", "nested intervals",
		"single interval", "empty input", "all share a common point", "closed intervals touching at an endpoint"}
	inputs := [][][]int64{
		{{0, 3}, {2, 6}, {3, 4}, {6, 9}},
		{{1, 2}, {3, 4}, {5, 6}},
		{{1, 10}, {2, 3}, {4, 5}},
		{{4, 8}},
		{},
		{{1, 5}, {2, 6}, {3, 7}},
		{{1, 2}, {2, 3}},
	}
	expectedSizes := []int{2, 3, 2, 1, 0, 1, 1}
	for i := range names {
		snapshot := deepCopy(inputs[i])
		points := MinCoverPoints(inputs[i])
		ok := len(points) == expectedSizes[i] && Covers(points, inputs[i]) &&
			reflect.DeepEqual(inputs[i], snapshot)
		check(i+1, ok, fmt.Sprintf("%s | Expected size: %d, Got: %v", names[i], expectedSizes[i], points))
	}

	stabbing := [][]int64{{1, 4}, {4, 5}, {7, 9}, {9, 12}}
	points := MinCoverPoints(stabbing)
	check(len(names)+1, slices.Equal(points, []int64{4, 9}) && Covers(points, stabbing),
		fmt.Sprintf("stabbing prompt example | Expected: [4, 9], Got: %v", points))

	// Exhaustive oracle: try every subset of the candidate points 0..12 and keep the smallest that covers.
	rng := rand.New(rand.NewSource(30))
	var bad [][][]int64
	for round := 0; round < 300; round++ {
		intervals := make([][]int64, rng.Intn(7))
		for i := range intervals {
			start := int64(rng.Intn(9))
			intervals[i] = []int64{start, start + int64(rng.Intn(5))}
		}
		smallest := int(^uint(0) >> 1)
		for mask := 0; mask < (1 << 13); mask++ {
			size := bits.OnesCount(uint(mask))
			if size >= smallest {
				continue
			}
			combo := make([]int64, 0, size)
			for p := 0; p < 13; p++ {
				if mask>>p&1 != 0 {
					combo = append(combo, int64(p))
				}
			}
			if Covers(combo, intervals) {
				smallest = size
			}
		}
		if len(MinCoverPoints(intervals)) != smallest {
			bad = append(bad, intervals)
		}
	}
	badDesc := "[]"
	if len(bad) > 0 {
		badDesc = fmt.Sprint(bad[0])
	}
	check(len(names)+2, len(bad) == 0, "300 seeded random sets: size equals the exhaustive minimum | Bad: "+badDesc)

	if failures > 0 {
		os.Exit(1)
	}
}
