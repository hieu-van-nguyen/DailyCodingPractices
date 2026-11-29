//go:build ignore

// This problem was asked by Microsoft.
//
// Compute the running median of a sequence of numbers. That is, given a
// stream of numbers, print out the median of the list so far on each new
// element.
//
// Recall that the median of an even-numbered list is the average of the
// two middle numbers.
//
// For example, given the sequence [2, 1, 5, 7, 2, 0, 5], your algorithm
// should print out:
//
// 2
// 1.5
// 2
// 3.5
// 2
// 2
// 2

package main

import (
	"container/heap"
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// ErrEmpty is returned by Median when nothing was inserted.
var ErrEmpty = errors.New("no numbers inserted yet")

// orderedHeap is a heap of ints ordered by a comparator (used instead of
// negating values, so math.MinInt32 is safe).
type orderedHeap struct {
	data []int
	less func(a, b int) bool
}

func (h *orderedHeap) Len() int           { return len(h.data) }
func (h *orderedHeap) Less(i, j int) bool { return h.less(h.data[i], h.data[j]) }
func (h *orderedHeap) Swap(i, j int)      { h.data[i], h.data[j] = h.data[j], h.data[i] }
func (h *orderedHeap) Push(x any)         { h.data = append(h.data, x.(int)) }
func (h *orderedHeap) Pop() any {
	n := len(h.data)
	x := h.data[n-1]
	h.data = h.data[:n-1]
	return x
}

// RunningMedian keeps a max-heap of the smaller half (never smaller than the
// larger half) and a min-heap of the larger half.
type RunningMedian struct {
	low  *orderedHeap
	high *orderedHeap
}

// NewRunningMedian creates an empty RunningMedian.
func NewRunningMedian() *RunningMedian {
	return &RunningMedian{
		low:  &orderedHeap{less: func(a, b int) bool { return a > b }},
		high: &orderedHeap{less: func(a, b int) bool { return a < b }},
	}
}

// Insert pushes the number through the lower half into the upper half, then
// moves one element back if the upper half became larger, so the lower half
// always holds the same number of elements as the upper half or one more.
//
// Time Complexity: O(log n) per insertion
// Space Complexity: O(n) total across all insertions
func (rm *RunningMedian) Insert(num int) {
	heap.Push(rm.low, num)
	heap.Push(rm.high, heap.Pop(rm.low))

	if rm.high.Len() > rm.low.Len() {
		heap.Push(rm.low, heap.Pop(rm.high))
	}
}

// Median of everything inserted so far: the middle element, or the average of
// the two middle elements for an even count (a whole-valued float64 such as
// 2.0 where Python returns the int 2). Returns ErrEmpty when nothing was
// inserted (Python raises IndexError).
//
// Time Complexity: O(1)
func (rm *RunningMedian) Median() (float64, error) {
	if rm.low.Len() == 0 {
		return 0, ErrEmpty
	}
	if rm.low.Len() > rm.high.Len() {
		return float64(rm.low.data[0]), nil
	}
	total := int64(rm.low.data[0]) + int64(rm.high.data[0])
	return float64(total) / 2.0, nil
}

// RunningMedians returns the median after each element of the stream.
func RunningMedians(stream []int) []float64 {
	rm := NewRunningMedian()
	medians := make([]float64, len(stream))
	for i, v := range stream {
		rm.Insert(v)
		medians[i], _ = rm.Median()
	}
	return medians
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
	streams := [][]int{{2, 1, 5, 7, 2, 0, 5}, {5}, {1, 2}, {3, 1, 2}}
	expecteds := [][]float64{{2, 1.5, 2, 3.5, 2, 2, 2}, {5}, {1, 1.5}, {3, 2, 2}}
	number := 0
	for i := range streams {
		number++
		result := RunningMedians(streams[i])
		// The Python test also compares int-vs-float types; here values are compared exactly (halves are
		// exactly representable in a float64).
		check(number, slices.Equal(result, expecteds[i]), fmt.Sprintf("Input: %v | Expected: %v, Got: %v",
			streams[i], expecteds[i], result))
	}

	number++
	_, err := NewRunningMedian().Median()
	check(number, errors.Is(err, ErrEmpty), "Median() with nothing inserted returns ErrEmpty")

	number++
	// math.MinInt32 / MaxInt32 mirror Java's Integer.MIN_VALUE / MAX_VALUE.
	extremes := RunningMedians([]int{math.MinInt32, math.MaxInt32, math.MaxInt32, math.MinInt32})
	expectedExtremes := []float64{math.MinInt32, -0.5, math.MaxInt32, -0.5}
	check(number, slices.Equal(extremes, expectedExtremes),
		fmt.Sprintf("extreme int values neither overflow nor mis-order | Got: %v", extremes))

	number++
	rng := rand.New(rand.NewSource(33))
	bad := 0
	for round := 0; round < 300; round++ {
		stream := make([]int, 1+rng.Intn(40))
		for i := range stream {
			stream[i] = rng.Intn(41) - 20
		}
		result := RunningMedians(stream)
		for i := range stream {
			prefix := slices.Clone(stream[:i+1])
			slices.Sort(prefix)
			var expected float64
			if len(prefix)%2 == 1 {
				expected = float64(prefix[len(prefix)/2])
			} else {
				expected = float64(prefix[len(prefix)/2-1]+prefix[len(prefix)/2]) / 2.0
			}
			if result[i] != expected {
				bad++
			}
		}
	}
	check(number, bad == 0, fmt.Sprintf("300 seeded random streams match sorting every prefix | Mismatches: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
