//go:build ignore

// This problem was asked by Amazon.
//
// You are given a list of data entries that represent entries and exits of
// groups of people into a building. An entry looks like this:
//
// {"timestamp": 1526579928, count: 3, "type": "enter"}
//
// This means 3 people entered the building. An exit looks like this:
//
// {"timestamp": 1526580382, count: 2, "type": "exit"}
//
// This means that 2 people exited the building. timestamp is in Unix time.
//
// Find the busiest period in the building, that is, the time with the most
// people in the building. Return it as a pair of (start, end) timestamps.
// You can assume the building always starts off and ends up empty, i.e.
// with 0 people inside.
//
// (The prompt's example writes `count` without quotes; the key is "count"
// in the data used here. In Go each entry is an Entry struct with the
// fields Timestamp, Count and Type.)

package main

import (
	"errors"
	"fmt"
	"os"
	"slices"
)

// Entry is one data entry: Type is "enter" or "exit" (anything other than "enter" counts as an exit).
type Entry struct {
	Timestamp int64
	Count     int64
	Type      string
}

var errOverflow = errors.New("integer overflow")

// addExact returns a + b, or an error if the int64 sum overflows (Java: Math.addExact).
func addExact(a, b int64) (int64, error) {
	sum := a + b
	if (a >= 0 && b >= 0 && sum < 0) || (a < 0 && b < 0 && sum >= 0) {
		return 0, errOverflow
	}
	return sum, nil
}

// subExact returns a - b, or an error if the int64 difference overflows (Java: Math.subtractExact).
func subExact(a, b int64) (int64, error) {
	diff := a - b
	if (a >= 0 && b < 0 && diff < 0) || (a < 0 && b >= 0 && diff >= 0) {
		return 0, errOverflow
	}
	return diff, nil
}

// BusiestPeriod is a sweep line. Events are grouped by timestamp and sorted; after applying every event at one
// timestamp the occupancy is constant until the next timestamp, so that interval [timestamp, next_timestamp) is
// a candidate. Grouping matters: if people exit and others enter at the same instant, only the net change
// counts, so a momentary enters-first peak that never really existed is not reported.
//
// Returns {start, end} of the first period (earliest) that holds the maximum occupancy, or nil for no
// entries. The input need not be sorted and is not modified. Returns an error if a sum overflows int64.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func BusiestPeriod(entries []Entry) ([]int64, error) {
	if len(entries) == 0 {
		return nil, nil
	}

	netChange := map[int64]int64{}
	for _, entry := range entries {
		delta := entry.Count
		if entry.Type != "enter" {
			var err error
			if delta, err = subExact(0, entry.Count); err != nil {
				return nil, err
			}
		}
		sum, err := addExact(netChange[entry.Timestamp], delta)
		if err != nil {
			return nil, err
		}
		netChange[entry.Timestamp] = sum
	}

	timestamps := make([]int64, 0, len(netChange))
	for ts := range netChange {
		timestamps = append(timestamps, ts)
	}
	slices.Sort(timestamps)

	var occupancy int64
	var bestCount int64 = -1
	var bestPeriod []int64
	for i := 0; i < len(timestamps)-1; i++ {
		timestamp := timestamps[i]
		occupancy += netChange[timestamp]
		if occupancy > bestCount {
			bestCount = occupancy
			bestPeriod = []int64{timestamp, timestamps[i+1]}
		}
	}
	return bestPeriod, nil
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

func enter(ts, count int64) Entry {
	return Entry{ts, count, "enter"}
}

func leave(ts, count int64) Entry {
	return Entry{ts, count, "exit"}
}

// mustPeriod runs BusiestPeriod and panics on error.
func mustPeriod(entries []Entry) []int64 {
	result, err := BusiestPeriod(entries)
	if err != nil {
		panic(err)
	}
	return result
}

func main() {
	// occupancy: 3 on [1,3), 5 on [3,5), 4 on [5,8), 0 after 8
	entries := []Entry{enter(1, 3), enter(3, 2), leave(5, 1), leave(8, 4)}
	result := mustPeriod(entries)
	check(1, slices.Equal(result, []int64{3, 5}), fmt.Sprintf("single peak | Expected: (3, 5), Got: %v", result))

	shuffled := []Entry{leave(8, 4), enter(3, 2), enter(1, 3), leave(5, 1)}
	snapshot := slices.Clone(shuffled)
	result = mustPeriod(shuffled)
	check(2, slices.Equal(result, []int64{3, 5}) && slices.Equal(shuffled, snapshot),
		fmt.Sprintf("unsorted input, input unchanged | Got: %v", result))

	// Two equal peaks -> the earliest is returned.
	entries = []Entry{enter(1, 2), leave(3, 2), enter(5, 2), leave(7, 2)}
	result = mustPeriod(entries)
	check(3, slices.Equal(result, []int64{1, 3}),
		fmt.Sprintf("tie goes to the earliest period | Expected: (1, 3), Got: %v", result))

	// At t=4 two leave while three arrive: net +1, so occupancy is 3 on [4, 9). A naive "enters first" sweep
	// would see a phantom peak of 5.
	entries = []Entry{enter(1, 2), enter(4, 3), leave(4, 2), leave(9, 3)}
	result = mustPeriod(entries)
	check(4, slices.Equal(result, []int64{4, 9}),
		fmt.Sprintf("simultaneous enter/exit uses the net change | Expected: (4, 9), Got: %v", result))

	check(5, mustPeriod([]Entry{}) == nil, "no entries | Expected: nil")

	result = mustPeriod([]Entry{enter(10, 4), leave(20, 4)})
	check(6, slices.Equal(result, []int64{10, 20}),
		fmt.Sprintf("a single visit | Expected: (10, 20), Got: %v", result))

	// Realistic Unix timestamps.
	entries = []Entry{enter(1526579928, 3), enter(1526580000, 1), leave(1526580382, 2), leave(1526580500, 2)}
	result = mustPeriod(entries)
	check(7, slices.Equal(result, []int64{1526580000, 1526580382}), fmt.Sprintf("Unix timestamps | Got: %v", result))

	if failures > 0 {
		os.Exit(1)
	}
}
