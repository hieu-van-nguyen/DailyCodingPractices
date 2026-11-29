//go:build ignore

// This problem was asked by Sumo Logic.
//
// Given an unsorted array, in which all elements are distinct, find a "peak"
// element in O(log N) time.
//
// An element is considered a peak if it is greater than both its left and
// right neighbors. It is guaranteed that the first and last elements are
// lower than all others

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// ErrInvalidInput is returned when the array is too short or breaks the stated guarantees.
var ErrInvalidInput = errors.New("invalid input")

// FindPeakIndex does a binary search on the slope. Look at the middle element:
//   - if it is greater than both neighbours, it is a peak;
//   - if it is smaller than its right neighbour, the sequence is rising there. Since the last element is
//     lower than everything else, it must come back down somewhere to the right, so a peak exists in the
//     right half;
//   - otherwise it is falling to the right (and not a peak, so its left neighbour is higher): the first
//     element is lower than everything, so the sequence climbs from there to a peak somewhere in the left
//     half.
//
// Each step discards half of the candidates. The first and last elements are never candidates (they cannot
// exceed a neighbour they lack).
//
// Returns the index of a peak (there may be several; any one is correct). Needs at least 3 elements
// (ErrInvalidInput otherwise). If the promised guarantees do not hold and the search runs out of
// candidates, ErrInvalidInput is returned.
//
// Time Complexity: O(log N)
// Space Complexity: O(1)
func FindPeakIndex(values []int) (int, error) {
	return FindPeakIndexView(len(values), func(i int) int { return values[i] })
}

// FindPeakIndexView is the same search over a read-only view: at returns the element at an index in
// [0, length). It lets the tests count how many elements are read.
func FindPeakIndexView(length int, at func(int) int) (int, error) {
	if length < 3 {
		return 0, fmt.Errorf("%w: need at least three elements", ErrInvalidInput)
	}
	low := 1
	high := length - 2
	for low <= high {
		mid := low + (high-low)/2
		left := at(mid - 1)
		middle := at(mid)
		right := at(mid + 1)
		if left < middle && middle > right {
			return mid, nil
		}
		if middle < right {
			low = mid + 1
		} else {
			high = mid - 1
		}
	}
	return 0, fmt.Errorf("%w: no peak found: the array breaks the stated guarantees", ErrInvalidInput)
}

// FindPeak returns the peak element itself rather than its index.
func FindPeak(values []int) (int, error) {
	index, err := FindPeakIndex(values)
	if err != nil {
		return 0, err
	}
	return values[index], nil
}

// AllPeakIndices is an independent oracle: every index that beats both neighbours, by a plain scan.
func AllPeakIndices(values []int) []int {
	var peaks []int
	for i := 1; i < len(values)-1; i++ {
		if values[i-1] < values[i] && values[i] > values[i+1] {
			peaks = append(peaks, i)
		}
	}
	return peaks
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

func throwsInvalidInput(values []int) bool {
	_, err := FindPeakIndex(values)
	return errors.Is(err, ErrInvalidInput)
}

// isPeak reports whether the search on values returns an index that really is a peak.
func isPeak(values []int) bool {
	index, err := FindPeakIndex(values)
	return err == nil && slices.Contains(AllPeakIndices(values), index)
}

var permutationBad = 0
var permutationChecked = 0

// permute fills values[position..] with every ordering of the unused values from [2, n), testing each full array.
func permute(values []int, used []bool, position, n, end0, end1 int) {
	if position == n-1 {
		values[0] = end0
		values[n-1] = end1
		permutationChecked++
		if !isPeak(values) {
			permutationBad++
		}
		return
	}
	for v := 2; v < n; v++ {
		if !used[v] {
			used[v] = true
			values[position] = v
			permute(values, used, position+1, n, end0, end1)
			used[v] = false
		}
	}
}

func main() {
	values := []int{1, 3, 5, 4, 2, 0}
	result, _ := FindPeakIndex(values)
	peak, _ := FindPeak(values)
	check(1, result == 2 && peak == 5, fmt.Sprintf("a single mountain | Expected index 2 (value 5), Got: %d", result))

	values = []int{0, 5, 2, 8, 3, 1}
	result, _ = FindPeakIndex(values)
	check(2, result == 1 || result == 3, fmt.Sprintf("two peaks: either is acceptable | Got index %d, value %d", result, values[result]))

	smallest, _ := FindPeakIndex([]int{0, 9, 1})
	check(3, smallest == 1, "the smallest valid array")
	rising, _ := FindPeak([]int{0, 1, 2, 3, 4, 5, 6, 2, 1})
	check(4, rising == 6, "strictly rising then falling")

	accepted := 0
	invalid := [][]int{{}, {1}, {1, 2}, {5, 4, 3, 2, 1}, {1, 2, 3, 4, 5}}
	for _, bad := range invalid {
		if !throwsInvalidInput(bad) {
			accepted++
		}
	}
	check(5, accepted == 0, fmt.Sprintf("too short, or breaking the end-point guarantee (monotone), returns "+
		"ErrInvalidInput | Accepted: %d", accepted))

	for n := 3; n < 8; n++ {
		permute(make([]int, n), make([]bool, n), 1, n, 0, 1)
		permute(make([]int, n), make([]bool, n), 1, n, 1, 0)
	}
	check(6, permutationBad == 0, fmt.Sprintf("every valid array of 3 to 7 elements (%d of them): the index returned really is a peak | Bad: %d",
		permutationChecked, permutationBad))

	rng := rand.New(rand.NewSource(125))
	bad := 0
	for round := 0; round < 1000; round++ {
		n := 3 + rng.Intn(58)
		chosen := map[int]struct{}{}
		arr := make([]int, n)
		arr[0] = rng.Intn(2)
		for i := 1; i < n-1; i++ {
			var v int
			for {
				v = 10 + rng.Intn(5*n) // distinct, values spread out
				if _, dup := chosen[v]; !dup {
					chosen[v] = struct{}{}
					break
				}
			}
			arr[i] = v
		}
		arr[n-1] = 1 - arr[0]
		if !isPeak(arr) {
			bad++
		}
	}
	check(7, bad == 0, fmt.Sprintf("1000 seeded random valid arrays (up to 60 elements, values spread out) | Bad: %d", bad))

	n := 1_000_000
	big := make([]int, n)
	chosen := make(map[int]struct{}, n)
	big[0] = 0
	for i := 1; i < n-1; i++ {
		var v int
		for {
			v = 2 + rng.Intn(10*n-2)
			if _, dup := chosen[v]; !dup {
				chosen[v] = struct{}{}
				break
			}
		}
		big[i] = v
	}
	big[n-1] = 1
	reads := 0
	index, err := FindPeakIndexView(n, func(i int) int {
		reads++
		return big[i]
	})
	limit := 3*int(math.Ceil(math.Log(float64(n))/math.Log(2))) + 6
	ok := err == nil && slices.Contains(AllPeakIndices(big), index) && reads <= limit
	check(8, ok, fmt.Sprintf("a random array of a million elements: only %d reads (limit %d, a scan would need %d)", reads, limit, n))

	if failures > 0 {
		os.Exit(1)
	}
}
