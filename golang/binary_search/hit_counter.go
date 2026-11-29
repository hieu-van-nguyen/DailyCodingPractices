//go:build ignore

// This question was asked by Riot Games.
//
// Design and implement a HitCounter class that keeps track of requests (or
// hits). It should support the following operations:
//
// Record(timestamp): records a hit that happened at timestamp
// Total(): returns the total number of hits recorded
// Range(lower, upper): returns the number of hits that occurred between
// timestamps lower and upper (inclusive)
// Follow-up: What if our system has limited memory

package main

import (
	"fmt"
	"os"
)

// HitCounter keeps hits in a sorted slice of timestamps. Timestamps normally arrive in order, so Record() is an
// amortized O(1) append; an out-of-order timestamp is placed with a binary-search insertion so the slice
// stays sorted. Range(lower, upper) is then two binary searches: the number of timestamps <= upper minus
// the number < lower.
//
// Limited-memory follow-up (not implemented here): store counts per time bucket (e.g. one counter per
// second/minute) instead of one entry per hit, and drop buckets older than the retention window. Memory
// becomes proportional to the window length, at the cost of Range() answers being exact only at bucket
// boundaries.
//
// Time Complexity: Record O(1) amortized (O(n) if out of order), Total O(1), Range O(log n)
// Space Complexity: O(n)
type HitCounter struct {
	timestamps []int64
}

// NewHitCounter creates an empty HitCounter.
func NewHitCounter() *HitCounter {
	return &HitCounter{timestamps: make([]int64, 0, 16)}
}

// Record records a hit that happened at the given timestamp.
func (h *HitCounter) Record(timestamp int64) {
	n := len(h.timestamps)
	if n > 0 && timestamp < h.timestamps[n-1] {
		at := h.bisectRight(timestamp)
		h.timestamps = append(h.timestamps, 0)
		copy(h.timestamps[at+1:], h.timestamps[at:n])
		h.timestamps[at] = timestamp
	} else {
		h.timestamps = append(h.timestamps, timestamp)
	}
}

// Total returns the total number of hits recorded.
func (h *HitCounter) Total() int {
	return len(h.timestamps)
}

// Range returns the number of hits between lower and upper (both inclusive); 0 when lower is above upper.
func (h *HitCounter) Range(lower, upper int64) int {
	if lower > upper {
		return 0
	}
	return h.bisectRight(upper) - h.bisectLeft(lower)
}

// bisectLeft returns the number of timestamps strictly less than value.
func (h *HitCounter) bisectLeft(value int64) int {
	low := 0
	high := len(h.timestamps)
	for low < high {
		mid := low + (high-low)/2
		if h.timestamps[mid] < value {
			low = mid + 1
		} else {
			high = mid
		}
	}
	return low
}

// bisectRight returns the number of timestamps less than or equal to value.
func (h *HitCounter) bisectRight(value int64) int {
	low := 0
	high := len(h.timestamps)
	for low < high {
		mid := low + (high-low)/2
		if value < h.timestamps[mid] {
			high = mid
		} else {
			low = mid + 1
		}
	}
	return low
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
	counter := NewHitCounter()
	check(1, counter.Total() == 0 && counter.Range(0, 100) == 0, "empty counter")

	for _, t := range []int64{1, 2, 2, 5, 9, 9, 9, 20} {
		counter.Record(t)
	}

	check(2, counter.Total() == 8, fmt.Sprintf("total after 8 hits | Expected: 8, Got: %d", counter.Total()))

	cases := [][]int64{
		{2, 9, 6},
		{3, 8, 1},
		{10, 19, 0},
		{0, 100, 8},
		{9, 9, 3},
		{20, 20, 1},
		{9, 2, 0},
	}
	names := []string{
		"both ends inclusive, duplicates counted",
		"only the hit at 5",
		"empty window between hits",
		"window covering everything",
		"single-timestamp window",
		"last timestamp",
		"lower > upper",
	}
	testNumber := 2
	for i := range cases {
		testNumber++
		result := counter.Range(cases[i][0], cases[i][1])
		check(testNumber, int64(result) == cases[i][2], fmt.Sprintf("range(%d, %d) %s | Expected: %d, Got: %d",
			cases[i][0], cases[i][1], names[i], cases[i][2], result))
	}

	// Out-of-order arrival must not break later range queries.
	testNumber++
	counter.Record(4)
	ok := counter.Total() == 9 && counter.Range(3, 5) == 2 && counter.Range(2, 9) == 7
	check(testNumber, ok, "out-of-order record(4) keeps ranges correct")

	if failures > 0 {
		os.Exit(1)
	}
}
