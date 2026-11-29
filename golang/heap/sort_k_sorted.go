//go:build ignore

// This problem was asked by Palantir.
//
// You are given a list of N numbers, in which each number is located at most
// k places away from its sorted position. For example, if k = 1, a given
// element at index 4 might end up at indices 3, 4, or 5.
//
// Come up with an algorithm that sorts this list in O(N log k) time.

package main

import (
	"cmp"
	"container/heap"
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"sort"
)

// windowHeap is a min-heap over a slice, ordered by a caller-supplied comparison.
type windowHeap[T any] struct {
	data    []T
	compare func(a, b T) int
}

func (h *windowHeap[T]) Len() int           { return len(h.data) }
func (h *windowHeap[T]) Less(i, j int) bool { return h.compare(h.data[i], h.data[j]) < 0 }
func (h *windowHeap[T]) Swap(i, j int)      { h.data[i], h.data[j] = h.data[j], h.data[i] }
func (h *windowHeap[T]) Push(x any)         { h.data = append(h.data, x.(T)) }
func (h *windowHeap[T]) Pop() any {
	last := len(h.data) - 1
	top := h.data[last]
	h.data = h.data[:last]
	return top
}

// errNegativeK is returned for k < 0 (Java: IllegalArgumentException).
var errNegativeK = errors.New("k must not be negative")

// sortKSortedBy sorts a k-sorted list using the given three-way comparison.
//
// The element that belongs at sorted position i started at most k places away, so it is somewhere in the first
// i + k + 1 elements. Keep a min-heap holding a sliding window of k + 1 elements. The smallest of the window
// is guaranteed to be the next element of the sorted output: anything smaller would have to come from later
// than k places ahead, which the guarantee rules out. Repeatedly: push the next input element and pop the
// minimum (a combined push-pop that returns the new element at once when it is not larger than the window's
// minimum, and otherwise replaces the heap's top and sifts it down), then drain the heap at the end.
//
// A heap of at most k + 1 elements makes each operation O(log k), so the whole sort is O(N log k), against
// O(N log N) for an ordinary sort (and O(N) when k = 0).
//
// Returns a new sorted slice. If the input is NOT k-sorted the output is not guaranteed to be sorted.
// Returns an error for k < 0.
//
// Time Complexity: O(N log k)
// Space Complexity: O(k)
func sortKSortedBy[T any](values []T, k int, compare func(a, b T) int) ([]T, error) {
	if k < 0 {
		return nil, errNegativeK
	}
	windowSize := len(values)
	if k < len(values) { // k + 1 <= len(values); written this way so a huge k cannot overflow
		windowSize = k + 1
	}
	window := &windowHeap[T]{data: slices.Clone(values[:windowSize]), compare: compare}
	heap.Init(window)
	result := make([]T, 0, len(values))
	for i := windowSize; i < len(values); i++ {
		value := values[i]
		if window.Len() == 0 || compare(window.data[0], value) >= 0 {
			result = append(result, value) // the new value is no larger than the window's minimum
		} else {
			result = append(result, window.data[0])
			window.data[0] = value // pop the minimum and add the value: replace the top, sift down
			heap.Fix(window, 0)
		}
	}
	for window.Len() > 0 {
		result = append(result, heap.Pop(window).(T))
	}
	return result, nil
}

// SortKSorted is the generic entry point for ordered element types; returns a new sorted slice.
func SortKSorted[T cmp.Ordered](values []T, k int) ([]T, error) {
	return sortKSortedBy(values, k, cmp.Compare[T])
}

// SortKSortedInts is the convenience form for int slices; returns a new sorted slice.
func SortKSortedInts(values []int, k int) ([]int, error) {
	return SortKSorted(values, k)
}

// MaxDisplacement returns the smallest k for which values is k-sorted: how far an element must travel to reach
// its place, taking equal elements in their original order (a stable sort decides each element's sorted position).
func MaxDisplacement(values []int) int {
	order := make([]int, len(values))
	for i := range order {
		order[i] = i
	}
	sort.SliceStable(order, func(a, b int) bool { return values[order[a]] < values[order[b]] }) // ties keep original order
	maxMove := 0
	for target, from := range order {
		d := target - from
		if d < 0 {
			d = -d
		}
		maxMove = max(maxMove, d)
	}
	return maxMove
}

// --- Test Suite ---

// counted is a number that counts every comparison made on it.
type counted struct {
	value int
}

var comparisons int64

func compareCounted(a, b counted) int {
	comparisons++
	return cmp.Compare(a.value, b.value)
}

var failures int

func check(number int, ok bool, description string) {
	status := "PASS"
	if !ok {
		status = "FAIL"
		failures++
	}
	fmt.Printf("Test %d: %s | %s\n", number, status, description)
}

var rng = rand.New(rand.NewSource(121))

func kSortedList(n, k int, distinct bool) []int {
	var pool []int
	if distinct {
		chosen := map[int]struct{}{}
		for len(chosen) < n {
			chosen[rng.Intn(10*n+10)] = struct{}{}
		}
		for v := range chosen {
			pool = append(pool, v)
		}
		sort.Ints(pool)
	} else {
		for i := 0; i < n; i++ {
			pool = append(pool, rng.Intn(n/3+2))
		}
		sort.Ints(pool)
	}
	shuffled := make([]int, 0, n)
	for start := 0; start < n; start += k + 1 {
		block := slices.Clone(pool[start:min(n, start+k+1)])
		// within a block of k + 1, nobody moves more than k places
		rng.Shuffle(len(block), func(a, b int) { block[a], block[b] = block[b], block[a] })
		shuffled = append(shuffled, block...)
	}
	return shuffled
}

func mustInts(values []int, k int) []int {
	result, err := SortKSortedInts(values, k)
	if err != nil {
		panic(err)
	}
	return result
}

func main() {
	result := mustInts([]int{2, 1, 4, 3, 6, 5}, 1)
	check(1, slices.Equal(result, []int{1, 2, 3, 4, 5, 6}),
		fmt.Sprintf("the prompt's k = 1 case (each element one place off) | Got: %v", result))

	testCases := []struct {
		values   []int
		k        int
		expected []int
	}{
		{[]int{}, 3, []int{}},
		{[]int{5}, 0, []int{5}},
		{[]int{1, 2, 3}, 0, []int{1, 2, 3}},
		{[]int{3, 1, 2}, 2, []int{1, 2, 3}},
		{[]int{3, 2, 1}, 5, []int{1, 2, 3}}, // k larger than the list: still a full sort
		{[]int{2, 1, 2, 1, 3, 3}, 1, []int{1, 1, 2, 2, 3, 3}},
		{[]int{-1, -3, -2, 0, 5, 4}, 1, []int{-3, -2, -1, 0, 4, 5}},
	}
	number := 1
	for _, tc := range testCases {
		number++
		result = mustInts(tc.values, tc.k)
		check(number, slices.Equal(result, tc.expected),
			fmt.Sprintf("values=%v, k=%d | Expected: %v, Got: %v", tc.values, tc.k, tc.expected, result))
	}

	number++
	original := []int{2, 1, 4, 3}
	mustInts(original, 1)
	check(number, slices.Equal(original, []int{2, 1, 4, 3}), "the input array is not modified")

	number++
	if _, err := SortKSortedInts([]int{1, 2}, -1); err != nil {
		check(number, true, "negative k returns an error (Java: IllegalArgumentException)")
	} else {
		check(number, false, "k = -1 | Expected: error")
	}

	number++
	bad := 0
	for round := 0; round < 1000; round++ {
		n := rng.Intn(41)
		k := rng.Intn(7)
		values := kSortedList(n, k, rng.Float64() < 0.5)
		expected := slices.Clone(values)
		sort.Ints(expected)
		if MaxDisplacement(values) > k || !slices.Equal(mustInts(values, k), expected) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("1000 seeded random k-sorted lists (with and without duplicates) come out "+
		"exactly sorted | Bad: %d", bad))

	number++
	n := 20_000
	k := 3
	raw := kSortedList(n, k, true)
	values := make([]counted, 0, len(raw))
	for _, v := range raw {
		values = append(values, counted{v})
	}
	comparisons = 0
	sortedCounted, err := sortKSortedBy(values, k, compareCounted)
	used := comparisons
	fullSortBound := float64(n) * (math.Log(float64(n)) / math.Log(2))
	expected := slices.Clone(raw)
	sort.Ints(expected)
	sortedOk := err == nil && len(sortedCounted) == n
	for i := 0; sortedOk && i < n; i++ {
		sortedOk = sortedCounted[i].value == expected[i]
	}
	ok := sortedOk && float64(used) < 5*float64(n)*(math.Log(float64(k+1))/math.Log(2))+10*float64(n) &&
		float64(used) < fullSortBound/2
	check(number, ok, fmt.Sprintf("N = %d, k = %d: %d comparisons, well under the ~%d an N log N sort needs",
		n, k, used, int64(fullSortBound)))

	number++
	words, err := SortKSorted([]string{"b", "a", "d", "c"}, 1)
	huge := mustInts([]int{2, 1}, math.MaxInt)
	check(number, err == nil && slices.Equal(words, []string{"a", "b", "c", "d"}) && huge[0] == 1,
		fmt.Sprintf("generic overload sorts strings, and a huge k does not overflow | Got: %v", words))

	if failures > 0 {
		os.Exit(1)
	}
}
