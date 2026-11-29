//go:build ignore

// This problem was asked by Uber.
//
// Suppose an array sorted in ascending order is rotated at some pivot
// unknown to you beforehand. Find the minimum element in O(log N) time. You
// may assume the array does not contain duplicates.
//
// For example, given [5, 7, 10, 3, 4], return 3

package main

import (
	"errors"
	"fmt"
	"os"
	"strings"
)

// errEmpty is returned when the array is empty.
var errEmpty = errors.New("array is empty")

// FindMinimum does a binary search for the rotation point. Compare the middle element with the right end: if
// nums[mid] > nums[hi], the drop (and so the minimum) lies strictly to the right of mid; otherwise the minimum is
// at mid or to its left, so hi = mid. The range shrinks until lo == hi. Without duplicates the comparison is
// always decisive. (With duplicates it would not be, and the worst case degrades to O(n).)
//
// An array that was not rotated (or rotated by a full turn) returns its first element. An empty array returns
// an error.
//
// Time Complexity: O(log n)
// Space Complexity: O(1)
func FindMinimum(nums []int) (int, error) {
	return FindMinimumFunc(len(nums), func(i int) int { return nums[i] })
}

// FindMinimumFunc is the same search over any random-access source: read(i) returns the i-th element of an
// array of the given size. It lets the tests count how many elements are read.
func FindMinimumFunc(size int, read func(int) int) (int, error) {
	if size == 0 {
		return 0, errEmpty
	}
	lo := 0
	hi := size - 1
	for lo < hi {
		mid := lo + (hi-lo)/2
		if read(mid) > read(hi) {
			lo = mid + 1
		} else {
			hi = mid
		}
	}
	return read(lo), nil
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

// listString formats a slice like Java's Arrays.toString ("[1, 2]").
func listString(values []int) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	inputs := [][]int{
		{5, 7, 10, 3, 4},
		{1, 2, 3, 4, 5}, // not rotated
		{2, 1},
		{9},
		{3, 4, 5, 1, 2},
		{4, 5, 6, 7, 0, 1, 2},
		{2, 3, 4, 5, 1}, // pivot at the very end
		{5, 1, 2, 3, 4}, // pivot right after the first element
		{-3, -2, -9, -8, -5},
	}
	expecteds := []int{3, 1, 1, 9, 1, 0, 1, 1, -9}

	number := 0
	for i := range inputs {
		number++
		result, _ := FindMinimum(inputs[i])
		check(number, result == expecteds[i], fmt.Sprintf("nums=%s | Expected: %d, Got: %d",
			listString(inputs[i]), expecteds[i], result))
	}

	number++
	bad := []string{}
	for n := 1; n < 40; n++ {
		base := make([]int, n)
		for i := 0; i < n; i++ {
			base[i] = 10 + 3*i
		}
		for r := 0; r < n; r++ {
			rotated := make([]int, n)
			for i := 0; i < n; i++ {
				rotated[i] = base[(i+r)%n]
			}
			if got, _ := FindMinimum(rotated); got != base[0] {
				bad = append(bad, listString(rotated))
			}
		}
	}
	badFirst := "[]"
	if len(bad) > 0 {
		badFirst = bad[0]
	}
	check(number, len(bad) == 0, "every rotation of sorted arrays of length 1..39 | Bad: "+badFirst)

	number++
	// Count element reads through a wrapper to confirm logarithmic behaviour.
	big := make([]int, 1_000_000)
	for i := 0; i < 500_000; i++ {
		big[i] = 500_000 + i
		big[500_000+i] = i
	}
	reads := 0
	result, _ := FindMinimumFunc(len(big), func(i int) int {
		reads++
		return big[i]
	})
	check(number, result == 0 && reads < 100, fmt.Sprintf("1,000,000 elements read in O(log n) | Reads: %d", reads))

	number++
	_, err := FindMinimum([]int{})
	check(number, err != nil, "empty array returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
