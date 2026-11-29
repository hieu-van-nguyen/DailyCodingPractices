//go:build ignore

// This problem was asked by Airbnb.
//
// Given an array of integers, return the largest range, inclusive, of integers that are all included in the array.
//
// For example, given the array [9, 6, 1, 3, 8, 10, 12, 11], return (8, 12) since 8, 9, 10, 11, and 12 are all in the array
//
// (The range is returned as an []int64{low, high}; an empty array has no range and returns nil.)

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// LargestRange puts the numbers in a set. A number n starts a range exactly when n - 1 is NOT in the set; from
// each such start, walk upward while the next integer is present. Each number is visited a constant number of
// times (once as a possible start check, and at most once inside a walk, because walks only begin at range
// starts), so the whole thing is linear. Returns {low, high}, both inclusive. Ties between ranges of equal
// size go to the smaller range start. An empty array returns nil; duplicates are fine. The values are
// kept as int64 so that math.MaxInt32 and math.MinInt32 cause no overflow.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func LargestRange(nums []int) []int64 {
	present := map[int64]struct{}{}
	for _, num := range nums {
		present[int64(num)] = struct{}{}
	}
	var best []int64
	for start := range present {
		if _, hasPrev := present[start-1]; hasPrev {
			continue
		}
		end := start
		for {
			if _, hasNext := present[end+1]; !hasNext {
				break
			}
			end++
		}
		if best == nil || end-start > best[1]-best[0] || (end-start == best[1]-best[0] && start < best[0]) {
			best = []int64{start, end}
		}
	}
	return best
}

// LargestRangeBySorting is an independent oracle: sort the distinct values and scan for the longest run of
// consecutive integers.
func LargestRangeBySorting(nums []int) []int64 {
	distinctSet := map[int]struct{}{}
	for _, num := range nums {
		distinctSet[num] = struct{}{}
	}
	if len(distinctSet) == 0 {
		return nil
	}
	values := make([]int64, 0, len(distinctSet))
	for value := range distinctSet {
		values = append(values, int64(value))
	}
	slices.Sort(values)
	best := values[0]
	runStart := values[0]
	bestEnd := values[0]
	for i := 1; i < len(values); i++ {
		previous := values[i-1]
		current := values[i]
		if current != previous+1 {
			runStart = current
		}
		if current-runStart > bestEnd-best {
			best = runStart
			bestEnd = current
		}
	}
	return []int64{best, bestEnd}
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

func show(r []int64) string {
	if r == nil {
		return "null"
	}
	return fmt.Sprintf("(%d, %d)", r[0], r[1])
}

func main() {
	prompt := []int{9, 6, 1, 3, 8, 10, 12, 11}
	result := LargestRange(prompt)
	check(1, slices.Equal(result, []int64{8, 12}), fmt.Sprintf("prompt example | Expected: (8, 12), Got: %s", show(result)))

	inputs := [][]int{{}, {5}, {1, 2, 3}, {3, 2, 1}, {1, 3, 5}, {10, 10, 10}, {-3, -2, -1, 0, 1}, {100, 4, 200, 1, 3, 2},
		{1, 2, 10, 11}, {0, 1, 5, 6, 7, 20}}
	expecteds := [][]int64{nil, {5, 5}, {1, 3}, {1, 3}, {1, 1}, {10, 10}, {-3, 1}, {1, 4}, {1, 2}, {5, 7}}
	number := 1
	for i, input := range inputs {
		number++
		result = LargestRange(input)
		check(number, slices.Equal(result, expecteds[i]) && slices.Equal(result, LargestRangeBySorting(input)),
			fmt.Sprintf("%v | Expected: %s, Got: %s", input, show(expecteds[i]), show(result)))
	}

	number++
	// Seed 193 kept from Java.
	rng := rand.New(rand.NewSource(193))
	bad := 0
	for round := 0; round < 2000; round++ {
		nums := make([]int, rng.Intn(21))
		for i := range nums {
			nums[i] = rng.Intn(31) - 15
		}
		if !slices.Equal(LargestRange(nums), LargestRangeBySorting(nums)) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("2000 seeded random arrays (with duplicates and negatives) match the sorting method | Bad: %d", bad))

	number++
	n := 300000
	shuffled := make([]int, 0, n)
	for i := 0; i < n; i += 2 {
		shuffled = append(shuffled, i)
	}
	for i := 1; i < n; i += 2 {
		shuffled = append(shuffled, i)
	}
	shuffler := rand.New(rand.NewSource(7))
	shuffler.Shuffle(len(shuffled), func(a, b int) { shuffled[a], shuffled[b] = shuffled[b], shuffled[a] })
	check(number, slices.Equal(LargestRange(shuffled), []int64{0, int64(n - 1)}),
		fmt.Sprintf("%d shuffled numbers forming one range, in linear time", n))

	number++
	check(number, slices.Equal(LargestRange([]int{math.MaxInt32, math.MaxInt32 - 1, math.MinInt32}),
		[]int64{math.MaxInt32 - 1, math.MaxInt32}) &&
		slices.Equal(LargestRange([]int{math.MinInt32, math.MinInt32 + 1}),
			[]int64{math.MinInt32, math.MinInt32 + 1}),
		"extreme int values do not overflow when probing n - 1 and n + 1")

	if failures > 0 {
		os.Exit(1)
	}
}
