//go:build ignore

// This problem was asked by Goldman Sachs.
//
// Given a list of numbers L, implement a method sum(i, j) which returns
// the sum from the sublist L[i:j] (including i, excluding j).
//
// For example, given L = [1, 2, 3, 4, 5], sum(1, 3) should return
// sum([2, 3]), which is 5.
//
// You can assume that you can do some pre-processing. sum() should be
// optimized over the pre-processing step.

package main

import (
	"fmt"
	"os"
)

// RangeSum answers range-sum queries. Pre-processing builds prefix sums:
// prefix[k] is the sum of the first k elements (prefix[0] = 0). Then
// Sum(i, j) = prefix[j] - prefix[i], a constant-time lookup no matter how long
// the range is.
//
// Bounds follow Python slice semantics (not panics): indices are clamped to
// [0, len(L)] and an empty or reversed range sums to 0. The original slice is
// not kept (the prefix sums are a copy of the information), so later changes to
// it don't affect results. Sums are int64.
//
// Time Complexity: O(n) pre-processing, O(1) per Sum()
// Space Complexity: O(n)
type RangeSum struct {
	prefix []int64
}

// NewRangeSum pre-processes values into prefix sums.
func NewRangeSum(values []int) *RangeSum {
	prefix := make([]int64, len(values)+1)
	for k, v := range values {
		prefix[k+1] = prefix[k] + int64(v)
	}
	return &RangeSum{prefix: prefix}
}

// Sum returns the sum of L[i:j] (including i, excluding j), with i and j
// clamped to [0, len(L)]; empty/reversed gives 0.
func (r *RangeSum) Sum(i, j int) int64 {
	n := len(r.prefix) - 1
	i = max(0, min(i, n))
	j = max(0, min(j, n))
	if i >= j {
		return 0
	}
	return r.prefix[j] - r.prefix[i]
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
	values := []int{1, 2, 3, 4, 5}
	rs := NewRangeSum(values)

	cases := []struct {
		i, j int
		want int64
		desc string
	}{
		{1, 3, 5, "prompt example sum([2, 3])"},
		{0, 5, 15, "full range"},
		{0, 0, 0, "empty range"},
		{2, 2, 0, "empty range in the middle"},
		{4, 5, 5, "last element"},
		{0, 1, 1, "first element"},
		{3, 1, 0, "reversed range"},
		{-2, 2, 3, "negative start clamps to 0, like a slice"},
		{3, 99, 9, "end beyond the list clamps to len(L)"},
	}
	number := 0
	for _, c := range cases {
		number++
		result := rs.Sum(c.i, c.j)
		check(number, result == c.want,
			fmt.Sprintf("sum(%d, %d) %s | Expected: %d, Got: %d", c.i, c.j, c.desc, c.want, result))
	}

	number++
	empty := NewRangeSum([]int{})
	check(number, empty.Sum(0, 0) == 0 && empty.Sum(0, 5) == 0, "empty list")

	number++
	neg := NewRangeSum([]int{5, -3, 2, -8, 4})
	ok := neg.Sum(0, 5) == 0 && neg.Sum(1, 4) == -9 && neg.Sum(3, 4) == -8
	check(number, ok, "negative values")

	number++
	source := []int{1, 2, 3}
	snapshotRs := NewRangeSum(source)
	source[0] = 100
	check(number, snapshotRs.Sum(0, 3) == 6, "later edits to the source list don't change results")

	if failures > 0 {
		os.Exit(1)
	}
}
