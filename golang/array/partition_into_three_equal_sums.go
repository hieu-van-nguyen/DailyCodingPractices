//go:build ignore

// This problem was asked by Facebook.
//
// Given a list of strictly positive integers, partition the list into 3 contiguous partitions which each sum up to the same value. If not possible, return nil.
//
// For example, given the following list:
//
// ```python
// [3, 5, 8, 0, 8]
// ```
//
// Return the following 3 partitions:
//
// ```python
// [[3, 5],
//  [8, 0],
//  [8]]
// ```
//
// Which each add up to 8.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// slice returns a copy of nums[from:to].
func slice(nums []int, from, to int) []int {
	return slices.Clone(nums[from:to])
}

// PartitionInThree: one third of the total, T, must be a whole number, and the
// first partition ends where the running (prefix) sum reaches T and the second
// where it reaches 2T; the rest then sums to T automatically. Scan once,
// recording the LAST index at which the prefix sum equals T and the last one at
// which it equals 2T. Taking the last cut points keeps any zeros with the
// partition before them, which is how the prompt's answer is laid out ([8, 0]
// rather than [8] and [0, 8]). With a positive total the prefix sums never
// decrease, so the first cut always lies before the second, and because the
// grand total 3T exceeds 2T there is always something left for the third
// partition.
//
// The prompt says "strictly positive" but its own example contains a 0, so
// non-negative integers are accepted (negative numbers return an error). When
// the whole array sums to zero (all zeros) any three non-empty parts work; the
// first two elements and the rest are returned, if there are at least three
// elements. Otherwise returns nil (the prompt's "null"), including arrays
// shorter than three, where three non-empty partitions cannot exist. The total
// is accumulated in an int64.
//
// Time Complexity: O(n)
// Space Complexity: O(n) for the returned slices
func PartitionInThree(nums []int) ([][]int, error) {
	for _, x := range nums {
		if x < 0 {
			return nil, errors.New("nums must be non-negative integers")
		}
	}
	n := len(nums)
	var total int64
	for _, x := range nums {
		total += int64(x)
	}
	if n < 3 || total%3 != 0 {
		return nil, nil
	}
	target := total / 3
	if target == 0 {
		return [][]int{slice(nums, 0, 1), slice(nums, 1, 2), slice(nums, 2, n)}, nil
	}
	firstCut := -1
	secondCut := -1
	var running int64
	for index := 0; index < n; index++ {
		running += int64(nums[index])
		if running == target {
			firstCut = index
		} else if running == 2*target {
			secondCut = index
		}
	}
	if firstCut == -1 || secondCut == -1 {
		return nil, nil
	}
	return [][]int{
		slice(nums, 0, firstCut+1),
		slice(nums, firstCut+1, secondCut+1),
		slice(nums, secondCut+1, n),
	}, nil
}

func sum(nums []int, from, to int) int64 {
	var s int64
	for i := from; i < to; i++ {
		s += int64(nums[i])
	}
	return s
}

// CanPartitionByBruteForce is an independent oracle: try every pair of cut
// points.
func CanPartitionByBruteForce(nums []int) bool {
	n := len(nums)
	for i := 1; i < n; i++ {
		for j := i + 1; j < n; j++ {
			a := sum(nums, 0, i)
			if a == sum(nums, i, j) && a == sum(nums, j, n) {
				return true
			}
		}
	}
	return false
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

func lists(parts ...[]int) [][]int {
	out := make([][]int, 0, len(parts))
	for _, part := range parts {
		out = append(out, slice(part, 0, len(part)))
	}
	return out
}

// show formats a result the way Java prints it (null for no partition).
func show(parts [][]int) string {
	if parts == nil {
		return "null"
	}
	return fmt.Sprint(parts)
}

// valid reports whether result is nil, or exactly three non-empty contiguous
// parts of equal sum that concatenate back to nums.
func valid(nums []int, result [][]int) bool {
	if result == nil {
		return true
	}
	if len(result) != 3 {
		return false
	}
	var joined []int
	var sums [3]int64
	for p := 0; p < 3; p++ {
		if len(result[p]) == 0 {
			return false
		}
		for _, x := range result[p] {
			sums[p] += int64(x)
		}
		joined = append(joined, result[p]...)
	}
	return sums[0] == sums[1] && sums[1] == sums[2] && slices.Equal(joined, nums)
}

func samePartition(a, b [][]int) bool {
	if (a == nil) != (b == nil) {
		return false
	}
	return slices.EqualFunc(a, b, slices.Equal[[]int])
}

func main() {
	result, _ := PartitionInThree([]int{3, 5, 8, 0, 8})
	check(1, result != nil && samePartition(result, lists([]int{3, 5}, []int{8, 0}, []int{8})),
		"prompt example | Got: "+show(result))

	inputs := [][]int{
		{1, 1, 1}, {1, 2, 3}, {2, 2, 2, 2}, {}, {9}, {3, 3},
		{1, 2, 1, 2, 1, 2}, {6, 3, 4, 5}, {6, 3, 3, 6}, {4, 4, 4}, {1, 1, 2, 0, 2},
		{0, 0, 0}, {0, 0, 0, 0, 0}, {0, 5, 0, 5, 0, 5, 0},
		{5, 5, 5, 5, 5, 5, 5, 5, 5},
	}
	expected := [][][]int{
		{{1}, {1}, {1}}, nil, nil, nil, nil, nil,
		{{1, 2}, {1, 2}, {1, 2}}, nil, {{6}, {3, 3}, {6}}, {{4}, {4}, {4}}, {{1, 1}, {2, 0}, {2}},
		{{0}, {0}, {0}}, {{0}, {0}, {0, 0, 0}}, {{0, 5, 0}, {5, 0}, {5, 0}},
		{{5, 5, 5}, {5, 5, 5}, {5, 5, 5}},
	}
	number := 1
	for c := range inputs {
		number++
		nums := inputs[c]
		got, _ := PartitionInThree(nums)
		var want [][]int
		if expected[c] != nil {
			want = lists(expected[c]...)
		}
		same := samePartition(want, got)
		ok := same && valid(nums, got) && (got != nil) == CanPartitionByBruteForce(nums)
		check(number, ok, fmt.Sprintf("%v | Expected: %s, Got: %s", nums, show(want), show(got)))
	}

	number++
	var errs []string
	// Python also rejects floats / bools / strings; those cannot be expressed in a []int, so only negatives remain.
	badInputs := [][]int{{1, -1, 2}, {-5, 1, 1}, {1, 1, -1}, {0, 0, math.MinInt32}}
	for _, bad := range badInputs {
		if _, err := PartitionInThree(bad); err == nil {
			errs = append(errs, fmt.Sprint(bad))
		}
	}
	check(number, len(errs) == 0, fmt.Sprintf("negative values return an error | Accepted: %v", errs))

	number++
	rng := rand.New(rand.NewSource(198))
	var badLists []string
	found := 0
	for round := 0; round < 3000; round++ {
		nums := make([]int, rng.Intn(12))
		for i := range nums {
			nums[i] = rng.Intn(5)
		}
		got, _ := PartitionInThree(nums)
		if got != nil {
			found++
		}
		if !valid(nums, got) || (got != nil) != CanPartitionByBruteForce(nums) {
			badLists = append(badLists, fmt.Sprint(nums))
		}
	}
	check(number, len(badLists) == 0 && found > 100, fmt.Sprintf("3000 seeded random lists with zeros (%d"+
		" partitionable): possible/impossible matches brute force over all cut pairs and each answer is "+
		"three non-empty contiguous equal-sum parts | Bad: %v", found, badLists[:min(2, len(badLists))]))

	number++
	big := make([]int, 300_000)
	for i := 0; i < len(big); i += 2 {
		big[i] = 1
		big[i+1] = 2
	}
	bigResult, _ := PartitionInThree(big)
	check(number, bigResult != nil && len(bigResult[0]) == 100_000 && len(bigResult[1]) == 100_000 &&
		len(bigResult[2]) == 100_000, "300000 numbers in one pass")

	if failures > 0 {
		os.Exit(1)
	}
}
