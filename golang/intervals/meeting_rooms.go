//go:build ignore

// This problem was asked by Snapchat.
//
// Given an array of time intervals (start, end) for classroom lectures
// (possibly overlapping), find the minimum number of rooms required.
//
// For example, given [(30, 75), (0, 50), (60, 150)], you should return 2.

package main

import (
	"fmt"
	"os"
	"slices"
)

// MinMeetingRooms splits starts and ends into two sorted slices and sweeps them together. Every start we
// encounter needs a room; every end we encounter before the next start frees one up. The running count's peak
// is the answer. Each interval is a {start, end} pair; the input is not modified.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func MinMeetingRooms(intervals [][]int64) int {
	if len(intervals) == 0 {
		return 0
	}

	starts := make([]int64, len(intervals))
	ends := make([]int64, len(intervals))
	for i, interval := range intervals {
		starts[i] = interval[0]
		ends[i] = interval[1]
	}
	slices.Sort(starts)
	slices.Sort(ends)

	rooms := 0
	maxRooms := 0
	s := 0
	e := 0

	for s < len(starts) {
		if starts[s] < ends[e] {
			rooms++
			maxRooms = max(maxRooms, rooms)
			s++
		} else {
			rooms--
			e++
		}
	}

	return maxRooms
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
	inputs := [][][]int64{
		{{30, 75}, {0, 50}, {60, 150}},
		{},
		{{0, 10}},
		{{0, 10}, {10, 20}}, // back-to-back, not overlapping
		{{0, 10}, {5, 15}, {10, 20}},
		{{0, 30}, {5, 10}, {15, 20}},
		{{0, 5}, {0, 5}, {0, 5}}, // all identical, fully overlapping
	}
	expecteds := []int{2, 0, 1, 1, 2, 2, 3}
	for i, input := range inputs {
		result := MinMeetingRooms(input)
		check(i+1, result == expecteds[i],
			fmt.Sprintf("Input: %v | Expected: %d, Got: %d", input, expecteds[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
