//go:build ignore

// This problem was asked by Microsoft.
//
// Given an array of positive integers, divide the array into two subsets
// such that the difference between the sum of the subsets is as small as
// possible.
//
// For example, given [5, 10, 15, 20, 25], return the sets {10, 25} and
// {5, 15, 20}, which has a difference of 5, which is the smallest possible
// difference.
package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// Split holds the two subsets (each in the original order) and the difference of their sums.
type Split struct {
	Smaller    []int
	Larger     []int
	Difference int64
}

// MinSubsetDifference solves the problem with a subset-sum DP. If one subset
// has sum s, the other has total - s, and the difference is total - 2s; so
// find the reachable s <= total / 2 that is largest. how[s] stores the index
// of the item whose processing first made sum s reachable; the previous sum
// s - nums[i] was reachable BEFORE item i, so walking back through how uses
// each item at most once and recovers an actual subset.
//
// Returns (smaller subset, larger subset, difference), each subset listed in
// the original order. The split is one optimal answer; when several exist,
// which one is returned is not specified. Elements must be positive integers,
// otherwise an error is returned. Sums are held in int64.
//
// Time Complexity: O(n * total)
// Space Complexity: O(total)
func MinSubsetDifference(nums []int) (Split, error) {
	for _, x := range nums {
		if x <= 0 {
			return Split{}, errors.New("all elements must be positive integers")
		}
	}

	var total int64
	for _, x := range nums {
		total += int64(x)
	}
	half := total / 2
	how := map[int64]int{0: -1}
	for i, x := range nums {
		snapshot := make([]int64, 0, len(how)) // sums reachable before item i
		for s := range how {
			snapshot = append(snapshot, s)
		}
		for _, s := range snapshot {
			newSum := s + int64(x)
			if _, ok := how[newSum]; newSum <= half && !ok {
				how[newSum] = i
			}
		}
	}

	var best int64
	for s := range how {
		best = max(best, s)
	}
	chosen := make([]bool, len(nums))
	for s := best; s > 0; {
		i := how[s]
		chosen[i] = true
		s -= int64(nums[i])
	}

	var smaller, larger []int
	for i, x := range nums {
		if chosen[i] {
			smaller = append(smaller, x)
		} else {
			larger = append(larger, x)
		}
	}
	return Split{smaller, larger, total - 2*best}, nil
}

// minSubsetDifferenceBruteForce is an independent oracle: try every subset.
func minSubsetDifferenceBruteForce(nums []int) int64 {
	var total int64
	for _, x := range nums {
		total += int64(x)
	}
	best := int64(math.MaxInt64)
	for mask := 0; mask < 1<<len(nums); mask++ {
		var sum int64
		for k := range nums {
			if mask>>k&1 == 1 {
				sum += int64(nums[k])
			}
		}
		d := total - 2*sum
		if d < 0 {
			d = -d
		}
		best = min(best, d)
	}
	return best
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

func sum(list []int) int64 {
	var total int64
	for _, x := range list {
		total += int64(x)
	}
	return total
}

func isPartition(nums, a, b []int) bool {
	merged := slices.Concat(a, b)
	slices.Sort(merged)
	expected := slices.Clone(nums)
	slices.Sort(expected)
	return slices.Equal(merged, expected)
}

func show(r Split) string {
	return fmt.Sprintf("%v, %v, %d", r.Smaller, r.Larger, r.Difference)
}

// must returns the split, panicking on error (tests only call it with valid input).
func must(nums []int) Split {
	r, err := MinSubsetDifference(nums)
	if err != nil {
		panic(err)
	}
	return r
}

func main() {
	nums := []int{5, 10, 15, 20, 25}
	r := must(nums)
	sa := sum(r.Smaller)
	sb := sum(r.Larger)
	ok := r.Difference == 5 && isPartition(nums, r.Smaller, r.Larger) &&
		min(sa, sb) == 35 && max(sa, sb) == 40 && sb-sa == r.Difference
	check(1, ok, "prompt example: sums 35 and 40, difference 5 | Got: "+show(r))

	r = must([]int{})
	check(2, len(r.Smaller) == 0 && len(r.Larger) == 0 && r.Difference == 0, "empty array | Got: "+show(r))

	r = must([]int{7})
	check(3, len(r.Smaller) == 0 && slices.Equal(r.Larger, []int{7}) && r.Difference == 7, "single element | Got: "+show(r))

	r = must([]int{4, 4})
	check(4, r.Difference == 0 && slices.Equal(r.Smaller, []int{4}) && slices.Equal(r.Larger, []int{4}),
		"perfect split | Got: "+show(r))

	nums = []int{1, 2, 3, 9}
	r = must(nums)
	ok = r.Difference == 3 && isPartition(nums, r.Smaller, r.Larger) && slices.Equal(r.Larger, []int{9})
	check(5, ok, "one huge element dominates | Got: "+show(r))

	nums = []int{3, 1, 4, 2, 2}
	r = must(nums)
	ok = r.Difference == 0 && isPartition(nums, r.Smaller, r.Larger) && sum(r.Smaller) == 6 && sum(r.Larger) == 6
	check(6, ok, "duplicates, perfect split to 6 and 6 | Got: "+show(r))

	invalid := [][]int{{1, -2}, {0, 3}}
	for i, in := range invalid {
		_, err := MinSubsetDifference(in)
		check(7+i, err != nil, fmt.Sprintf("non-positive element %v returns an error", in))
	}

	// Seed differs from Java's Random(6); the Go stream is its own.
	rng := rand.New(rand.NewSource(6))
	var bad []string
	for round := 0; round < 300; round++ {
		arr := make([]int, rng.Intn(10))
		for i := range arr {
			arr[i] = 1 + rng.Intn(12)
		}
		s := must(arr)
		if s.Difference != minSubsetDifferenceBruteForce(arr) || !isPartition(arr, s.Smaller, s.Larger) ||
			sum(s.Larger)-sum(s.Smaller) != s.Difference || s.Difference < 0 {
			bad = append(bad, fmt.Sprint(arr))
		}
	}
	check(9, len(bad) == 0, fmt.Sprintf("300 seeded random arrays: optimal difference, valid partition | Bad: %v",
		bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
