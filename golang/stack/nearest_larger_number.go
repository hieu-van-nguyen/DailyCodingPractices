//go:build ignore

// This problem was asked by Google.
//
// Given an array of numbers and an index i, return the index of the
// nearest larger number of the number at index i, where distance is
// measured in array indices.
//
// For example, given [4, 1, 3, 5, 6] and index 0, you should return 3.
//
// If two distances to larger numbers are the equal, then return any one of
// them. If the array at i doesn't have a nearest larger integer, then
// return nil.
//
// Follow-up: If you can preprocess the array, can you do this in constant
// time?

package main

import (
	"fmt"
	"os"
)

// NearestLargerScan is the single-query version: expand outward from i one step at
// a time and return the first index holding a larger value. On a tie in distance
// the left index is returned. Returns nil when no larger number exists; an index
// outside the array returns an error.
//
// Time Complexity: O(n) per query
// Space Complexity: O(1)
func NearestLargerScan(nums []int, i int) (*int, error) {
	if i < 0 || i >= len(nums) {
		return nil, fmt.Errorf("index %d out of range for length %d", i, len(nums))
	}
	for distance := 1; distance < len(nums); distance++ {
		left := i - distance
		right := i + distance
		if left >= 0 && nums[left] > nums[i] {
			return &left, nil
		}
		if right < len(nums) && nums[right] > nums[i] {
			return &right, nil
		}
	}
	return nil, nil
}

// nearestLargerOneSide returns the index of the nearest larger value on one side
// (visiting indices in the given order), via a monotonic stack.
func nearestLargerOneSide(nums []int, leftToRight bool) []*int {
	n := len(nums)
	result := make([]*int, n)
	var stack []int
	for step := 0; step < n; step++ {
		j := n - 1 - step
		if leftToRight {
			j = step
		}
		for len(stack) > 0 && nums[stack[len(stack)-1]] <= nums[j] {
			stack = stack[:len(stack)-1]
		}
		if len(stack) > 0 {
			top := stack[len(stack)-1]
			result[j] = &top
		}
		stack = append(stack, j)
	}
	return result
}

// PreprocessNearestLarger is the follow-up: with O(n) preprocessing every query
// becomes an O(1) table lookup. Two monotonic-stack sweeps find, for each index, the
// nearest larger value to its left and to its right; the closer of the two (left on
// a tie) is stored as the answer (nil where there is none).
//
// Time Complexity: O(n) preprocessing, O(1) per query afterwards
// Space Complexity: O(n)
func PreprocessNearestLarger(nums []int) []*int {
	n := len(nums)
	left := nearestLargerOneSide(nums, true)
	right := nearestLargerOneSide(nums, false)

	answers := make([]*int, n)
	for i := 0; i < n; i++ {
		l := left[i]
		r := right[i]
		if l == nil {
			answers[i] = r
		} else if r == nil {
			answers[i] = l
		} else if i-*l <= *r-i {
			answers[i] = l
		} else {
			answers[i] = r
		}
	}
	return answers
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

func ptr(v int) *int { return &v }

func eqOpt(a, b *int) bool {
	if a == nil || b == nil {
		return a == b
	}
	return *a == *b
}

func showOpt(p *int) string {
	if p == nil {
		return "nil"
	}
	return fmt.Sprint(*p)
}

func abs(x int) int {
	if x < 0 {
		return -x
	}
	return x
}

func main() {
	nums := []int{4, 1, 3, 5, 6}
	arrays := [][]int{nums, nums, nums, nums, {5}}
	indices := []int{0, 1, 2, 4, 0}
	// 6 (the maximum) and 5 (the single element) have no larger element.
	expecteds := []*int{ptr(3), ptr(0), ptr(3), nil, nil}
	// Tie: equal distance on both sides -> either answer is acceptable.
	tie := []int{9, 1, 9}

	testNumber := 0
	for c := range arrays {
		testNumber++
		scan, _ := NearestLargerScan(arrays[c], indices[c])
		table := PreprocessNearestLarger(arrays[c])[indices[c]]
		ok := eqOpt(scan, expecteds[c]) && eqOpt(table, expecteds[c])
		check(testNumber, ok, fmt.Sprintf("nums=%v, i=%d | Expected: %s, scan: %s, preprocessed: %s",
			arrays[c], indices[c], showOpt(expecteds[c]), showOpt(scan), showOpt(table)))
	}

	testNumber++
	tieScan, _ := NearestLargerScan(tie, 1)
	tieTable := PreprocessNearestLarger(tie)[1]
	tieOk := tieScan != nil && tieTable != nil && (*tieScan == 0 || *tieScan == 2) && (*tieTable == 0 || *tieTable == 2)
	check(testNumber, tieOk, fmt.Sprintf("tie at equal distance -> either index | scan: %s, preprocessed: %s",
		showOpt(tieScan), showOpt(tieTable)))

	// The two strategies must agree (up to ties) on every index of varied arrays.
	testNumber++
	samples := [][]int{{4, 1, 3, 5, 6}, {6, 5, 4, 3}, {1, 2, 3, 4}, {3, 1, 4, 1, 5, 9, 2, 6}, {2, 2, 2}}
	var mismatches []string
	for _, arr := range samples {
		table := PreprocessNearestLarger(arr)
		for i := range arr {
			scan, _ := NearestLargerScan(arr, i)
			if scan == nil || table[i] == nil {
				if !eqOpt(scan, table[i]) {
					mismatches = append(mismatches, fmt.Sprintf("%v@%d", arr, i))
				}
			} else if abs(*scan-i) != abs(*table[i]-i) || arr[*table[i]] <= arr[i] {
				mismatches = append(mismatches, fmt.Sprintf("%v@%d", arr, i))
			}
		}
	}
	check(testNumber, len(mismatches) == 0, fmt.Sprintf("scan and preprocessed table agree on every index | Mismatches: %v",
		mismatches[:min(3, len(mismatches))]))

	testNumber++
	check(testNumber, len(PreprocessNearestLarger([]int{})) == 0, "empty array")

	if failures > 0 {
		os.Exit(1)
	}
}
