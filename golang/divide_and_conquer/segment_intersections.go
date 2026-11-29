//go:build ignore

// This problem was asked by Facebook.
//
// Suppose you are given two lists of n points, one list p1, p2, ..., pn on
// the line y = 0 and the other list q1, q2, ..., qn on the line y = 1.
// Imagine a set of n line segments connecting each point pi to qi. Write an
// algorithm to determine how many pairs of the line segments intersect.

package main

import (
	"cmp"
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

var errLengthMismatch = errors.New("p and q must have the same length")

// CountIntersections: segments i and j cross exactly when their endpoints are
// in opposite order on the two lines: (p[i] - p[j]) * (q[i] - q[j]) < 0. Sort
// the segments by their bottom point p; then a crossing pair is precisely a
// pair whose top points q appear out of order, i.e. an inversion in the
// resulting q sequence. Count inversions with merge sort (the same technique
// as CountInversions in count_inversions.go).
//
// Segments that share an endpoint (equal p or equal q) touch at that point;
// this is not counted as a crossing. Ties in p are sorted by q so they never
// register as inversions, and the inversion count is strict, so equal q's are
// not inversions either.
//
// Returns an error if the slices have different lengths.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func CountIntersections(p, q []int) (int64, error) {
	if len(p) != len(q) {
		return 0, errLengthMismatch
	}
	n := len(p)
	segments := make([][2]int, n)
	for i := 0; i < n; i++ {
		segments[i] = [2]int{p[i], q[i]}
	}
	slices.SortFunc(segments, func(a, b [2]int) int {
		if a[0] != b[0] {
			return cmp.Compare(a[0], b[0])
		}
		return cmp.Compare(a[1], b[1])
	})
	tops := make([]int, n)
	for i := 0; i < n; i++ {
		tops[i] = segments[i][1]
	}
	return sortAndCount(tops, make([]int, n), 0, n), nil
}

// sortAndCount sorts values[from:to] using buffer as scratch space and returns
// the number of strict inversions inside it.
func sortAndCount(values, buffer []int, from, to int) int64 {
	if to-from <= 1 {
		return 0
	}
	mid := from + (to-from)/2
	crossings := sortAndCount(values, buffer, from, mid) + sortAndCount(values, buffer, mid, to)
	i, j, k := from, mid, from
	for i < mid && j < to {
		if values[i] <= values[j] {
			buffer[k] = values[i]
			k++
			i++
		} else {
			buffer[k] = values[j]
			k++
			j++
			crossings += int64(mid - i) // values[j] is below every remaining left value
		}
	}
	for i < mid {
		buffer[k] = values[i]
		k++
		i++
	}
	for j < to {
		buffer[k] = values[j]
		k++
		j++
	}
	copy(values[from:to], buffer[from:to])
	return crossings
}

// CountIntersectionsBruteForce is an independent oracle: test every pair of
// segments with the opposite-order condition (using signs, never a product).
func CountIntersectionsBruteForce(p, q []int) int64 {
	n := len(p)
	var count int64
	for i := 0; i < n; i++ {
		for j := i + 1; j < n; j++ {
			if cmp.Compare(p[i], p[j])*cmp.Compare(q[i], q[j]) < 0 {
				count++
			}
		}
	}
	return count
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

// count ignores the error; used where the lengths are known to match.
func count(p, q []int) int64 {
	r, _ := CountIntersections(p, q)
	return r
}

func main() {
	// p = 1, 2, 3 and q = 3, 2, 1: every pair crosses (an X pattern and a third segment).
	result := count([]int{1, 2, 3}, []int{3, 2, 1})
	check(1, result == 3, fmt.Sprintf("fully reversed, all 3 pairs cross | Expected: 3, Got: %d", result))

	result = count([]int{1, 2, 3}, []int{1, 2, 3})
	check(2, result == 0, fmt.Sprintf("parallel segments | Expected: 0, Got: %d", result))

	result = count([]int{1, 2}, []int{2, 1})
	check(3, result == 1, fmt.Sprintf("a single X | Expected: 1, Got: %d", result))

	// Unsorted p: segments are (3 -> 1), (1 -> 2), (2 -> 3).
	// Pairs: (3,1)&(1,2) cross, (3,1)&(2,3) cross, (1,2)&(2,3) don't.
	result = count([]int{3, 1, 2}, []int{1, 2, 3})
	check(4, result == 2, fmt.Sprintf("unsorted bottom points | Expected: 2, Got: %d", result))

	check(5, count([]int{}, []int{}) == 0 && count([]int{4}, []int{9}) == 0,
		"zero or one segment | Expected: 0")

	// Shared endpoints: (1 -> 5), (1 -> 7) share the bottom point; (2 -> 7) shares the top with the second.
	result = count([]int{1, 1, 2}, []int{5, 7, 7})
	check(6, result == 0, fmt.Sprintf("segments that only meet at a shared endpoint do not count | Expected: 0, Got: %d", result))

	_, err := CountIntersections([]int{1, 2}, []int{1})
	check(7, err != nil, "mismatched lengths return an error")

	rng := rand.New(rand.NewSource(14))
	bad := 0
	for round := 0; round < 500; round++ {
		n := rng.Intn(13)
		p := make([]int, n)
		q := make([]int, n)
		for i := 0; i < n; i++ {
			p[i] = rng.Intn(10)
		}
		for i := 0; i < n; i++ {
			q[i] = rng.Intn(10)
		}
		if count(p, q) != CountIntersectionsBruteForce(p, q) {
			bad++
		}
	}
	check(8, bad == 0, fmt.Sprintf("500 seeded random inputs (ties included) match the O(n^2) oracle | Bad: %d", bad))

	// Extreme 32-bit values (Java int MIN/MAX) must not break the pair comparison or the sort.
	extremeP := []int{math.MinInt32, math.MaxInt32, 0}
	extremeQ := []int{math.MaxInt32, math.MinInt32, 0}
	extreme := count(extremeP, extremeQ)
	check(9, extreme == 3 && extreme == CountIntersectionsBruteForce(extremeP, extremeQ),
		fmt.Sprintf("extreme int endpoints (MIN_VALUE / MAX_VALUE) do not overflow | Expected: 3, Got: %d", extreme))

	if failures > 0 {
		os.Exit(1)
	}
}
