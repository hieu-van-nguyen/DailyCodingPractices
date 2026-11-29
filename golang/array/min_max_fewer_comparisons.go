//go:build ignore

// This problem was asked by Facebook.
//
// Given an array of numbers of length N, find both the minimum and maximum
// using less than 2 * (N - 2) comparisons

package main

import (
	"cmp"
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// MinMax holds the smallest and the largest element found.
type MinMax[T any] struct {
	Min T
	Max T
}

var errEmpty = errors.New("array is empty")

// FindMinMax finds the minimum and maximum of a slice, processing the elements in PAIRS. Comparing the two
// members of a pair first tells which is the smaller and which the larger; only the smaller can set a new
// minimum and only the larger a new maximum, so a pair costs 3 comparisons instead of the 4 that testing
// each element against both extremes would take. (An odd length starts from the first element as both
// extremes; an even length starts from the first pair's single comparison.) The total is ceil(3N / 2) - 2
// comparisons.
//
// Only "less than" (compare(a, b) < 0) is used, so every comparison made is counted by a caller who wraps
// the comparison function in a counting one (see the tests).
//
// About the prompt's bound: ceil(3N/2) - 2 is below 2(N - 2) only from N = 6 on. For N <= 5 the prompt's
// bound (2 or less for N = 3, and so on) is smaller than what any algorithm can achieve, since finding
// both extremes needs at least ceil(3N/2) - 2 comparisons in the worst case.
//
// Returns the (min, max) pair; an empty slice returns an error.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func FindMinMax[T any](nums []T, compare func(a, b T) int) (MinMax[T], error) {
	n := len(nums)
	if n == 0 {
		return MinMax[T]{}, errEmpty
	}

	var smallest, largest T
	var start int
	if n%2 == 1 {
		smallest = nums[0]
		largest = nums[0]
		start = 1
	} else {
		if compare(nums[1], nums[0]) < 0 {
			smallest = nums[1]
			largest = nums[0]
		} else {
			smallest = nums[0]
			largest = nums[1]
		}
		start = 2
	}

	for i := start; i < n; i += 2 {
		a := nums[i]
		b := nums[i+1]
		var low, high T
		if compare(a, b) < 0 {
			low = a
			high = b
		} else {
			low = b
			high = a
		}
		if compare(low, smallest) < 0 {
			smallest = low
		}
		if compare(largest, high) < 0 {
			largest = high
		}
	}
	return MinMax[T]{Min: smallest, Max: largest}, nil
}

// FindMinMaxInts is the convenience version for an int slice: returns {minimum, maximum}; an empty slice
// returns an error. Same algorithm and comparison count as the generic version.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func FindMinMaxInts(nums []int) ([]int, error) {
	result, err := FindMinMax(nums, cmp.Compare[int])
	if err != nil {
		return nil, err
	}
	return []int{result.Min, result.Max}, nil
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

// comparisons counts every comparison made through the functions countingCompare hands out (the Python
// 'Counted' class).
var comparisons int

func countingCompare[T cmp.Ordered]() func(a, b T) int {
	return func(a, b T) int {
		comparisons++
		return cmp.Compare(a, b)
	}
}

func main() {
	inputs := [][]int{{3, 1, 4, 1, 5, 9, 2, 6}, {7}, {2, 1}, {5, 5, 5}, {-3, -8, 0, 12, -1}, {1, 2, 3, 4, 5, 6, 7},
		{7, 6, 5, 4, 3, 2, 1}}
	expected := [][]int{{1, 9}, {7, 7}, {1, 2}, {5, 5}, {-8, 12}, {1, 7}, {1, 7}}

	number := 0
	for c := range inputs {
		number++
		result, err := FindMinMaxInts(inputs[c])
		check(number, err == nil && slices.Equal(result, expected[c]),
			fmt.Sprintf("nums=%v | Expected: %v, Got: %v", inputs[c], expected[c], result))
	}

	rng := rand.New(rand.NewSource(54))
	number++
	var bad []string
	for n := 1; n < 60; n++ {
		for rep := 0; rep < 5; rep++ {
			nums := make([]int, 0, n)
			lo := math.MaxInt32
			hi := math.MinInt32
			for i := 0; i < n; i++ {
				v := rng.Intn(41) - 20
				nums = append(nums, v)
				lo = min(lo, v)
				hi = max(hi, v)
			}
			comparisons = 0
			result, _ := FindMinMax(nums, countingCompare[int]())
			used := comparisons
			ceilBound := (3*n+1)/2 - 2
			if result.Min != lo || result.Max != hi || used != ceilBound {
				bad = append(bad, fmt.Sprintf("(%d, %d, %d)", n, used, ceilBound))
			}
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("N = 1..59: correct extremes using exactly ceil(3N/2) - 2 comparisons | Bad: %v",
		bad[:min(3, len(bad))]))

	number++
	var badN []int
	for n := 6; n < 200; n++ {
		nums := make([]float64, 0, n)
		for i := 0; i < n; i++ {
			nums = append(nums, rng.Float64())
		}
		comparisons = 0
		_, _ = FindMinMax(nums, countingCompare[float64]())
		if !(comparisons < 2*(n-2)) {
			badN = append(badN, n)
		}
	}
	check(number, len(badN) == 0, fmt.Sprintf("the prompt's bound (< 2(N - 2)) holds for every N from 6 to 199 | Bad: %v",
		badN[:min(3, len(badN))]))

	number++
	var small []string // insertion-ordered like Java's LinkedHashMap
	ok := true
	for n := 1; n < 6; n++ {
		nums := make([]int, 0, n)
		for i := 0; i < n; i++ {
			nums = append(nums, i)
		}
		comparisons = 0
		_, _ = FindMinMax(nums, countingCompare[int]())
		bound := 2 * (n - 2)
		small = append(small, fmt.Sprintf("%d=(%d, %d)", n, comparisons, bound))
		if bound > 0 && comparisons < bound {
			ok = false
		}
	}
	check(number, ok, "for N = 1..5 the prompt's bound cannot be met (used, bound): {"+strings.Join(small, ", ")+"}")

	number++
	_, err := FindMinMaxInts([]int{})
	check(number, err != nil, "empty list returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
