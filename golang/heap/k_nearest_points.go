//go:build ignore

// This problem was asked by LinkedIn.
//
// Given a list of points, a central point, and an integer k, find the
// nearest k points from the central point.
//
// For example, given the list of points [(0, 0), (5, 4), (3, 1)], the
// central point (1, 2), and k = 2, return [(0, 0), (3, 1)].

package main

import (
	"container/heap"
	"errors"
	"fmt"
	"math"
	"math/bits"
	"math/rand"
	"os"
	"slices"
	"sort"
)

// ErrOverflow is returned when a squared distance does not fit in an int64
// (the Go equivalent of Java's ArithmeticException from Math.*Exact).
var ErrOverflow = errors.New("long overflow")

func multiplyExact(a, b int64) (int64, error) {
	neg := (a < 0) != (b < 0)
	ua, ub := uint64(a), uint64(b)
	if a < 0 {
		ua = -ua
	}
	if b < 0 {
		ub = -ub
	}
	hi, lo := bits.Mul64(ua, ub)
	if hi != 0 {
		return 0, ErrOverflow
	}
	if neg {
		if lo > 1<<63 {
			return 0, ErrOverflow
		}
		return int64(-lo), nil
	}
	if lo > math.MaxInt64 {
		return 0, ErrOverflow
	}
	return int64(lo), nil
}

func addExact(a, b int64) (int64, error) {
	sum := a + b
	if (a >= 0) == (b >= 0) && (sum >= 0) != (a >= 0) {
		return 0, ErrOverflow
	}
	return sum, nil
}

type keyed struct {
	distance int64
	index    int
	point    []int
}

// worstFirst is a max-heap: the worst kept entry (largest distance, then
// latest index) is on top.
type worstFirst []keyed

func (h worstFirst) Len() int { return len(h) }
func (h worstFirst) Less(i, j int) bool {
	if h[i].distance != h[j].distance {
		return h[i].distance > h[j].distance
	}
	return h[i].index > h[j].index
}
func (h worstFirst) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *worstFirst) Push(x any)   { *h = append(*h, x.(keyed)) }
func (h *worstFirst) Pop() any {
	old := *h
	n := len(old)
	x := old[n-1]
	*h = old[:n-1]
	return x
}

// KNearest uses squared Euclidean distance, which orders points identically
// to true distance, so no square roots are needed. A bounded max-heap of size
// k (the k best seen so far, worst on top) is kept while scanning, which is
// faster than a full sort when k is much smaller than n.
//
// Tie rule: points at equal distance are ordered by their position in the
// input (the index is part of the key), so the result is deterministic.
// Results come back nearest first. If k >= len(points) all points are
// returned; k <= 0 returns an empty slice. Points and the center are {x, y}
// pairs; the input is not modified (the returned slices are the input's point
// slices).
//
// Coordinates are ints; distances are exact int64s (an error is returned if a
// squared distance would exceed the int64 range, which needs coordinates
// differing by more than about 2^31).
//
// Time Complexity: O(n log k)
// Space Complexity: O(k)
func KNearest(points [][]int, center []int, k int) ([][]int, error) {
	if k <= 0 {
		return [][]int{}, nil
	}

	cx := int64(center[0])
	cy := int64(center[1])
	h := &worstFirst{}
	for index, p := range points {
		dx := int64(p[0]) - cx
		dy := int64(p[1]) - cy
		sx, err := multiplyExact(dx, dx)
		if err != nil {
			return nil, err
		}
		sy, err := multiplyExact(dy, dy)
		if err != nil {
			return nil, err
		}
		distance, err := addExact(sx, sy)
		if err != nil {
			return nil, err
		}
		heap.Push(h, keyed{distance, index, p})
		if h.Len() > k {
			heap.Pop(h)
		}
	}

	kept := append([]keyed{}, *h...)
	sort.Slice(kept, func(i, j int) bool {
		if kept[i].distance != kept[j].distance {
			return kept[i].distance < kept[j].distance
		}
		return kept[i].index < kept[j].index
	})
	result := make([][]int, len(kept))
	for i, e := range kept {
		result[i] = e.point
	}
	return result, nil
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

func deepCopy(points [][]int) [][]int {
	cp := make([][]int, len(points))
	for i, p := range points {
		cp[i] = slices.Clone(p)
	}
	return cp
}

func pointsEqual(a, b [][]int) bool {
	return slices.EqualFunc(a, b, func(x, y []int) bool { return slices.Equal(x, y) })
}

func main() {
	type testCase struct {
		points   [][]int
		center   []int
		k        int
		expected [][]int
	}
	base := func() [][]int { return [][]int{{0, 0}, {5, 4}, {3, 1}} }
	testCases := []testCase{
		{base(), []int{1, 2}, 2, [][]int{{0, 0}, {3, 1}}},
		{base(), []int{1, 2}, 1, [][]int{{0, 0}}},
		{base(), []int{1, 2}, 3, [][]int{{0, 0}, {3, 1}, {5, 4}}},
		{base(), []int{1, 2}, 10, [][]int{{0, 0}, {3, 1}, {5, 4}}}, // k larger than n
		{base(), []int{1, 2}, 0, [][]int{}},
		{[][]int{}, []int{0, 0}, 3, [][]int{}},
		{[][]int{{1, 0}, {0, 1}, {-1, 0}, {5, 5}}, []int{0, 0}, 2, [][]int{{1, 0}, {0, 1}}},
		{[][]int{{0, 0}, {0, 0}, {9, 9}}, []int{0, 0}, 2, [][]int{{0, 0}, {0, 0}}}, // duplicate points
		{[][]int{{-3, -4}, {3, 4}, {1, 1}}, []int{0, 0}, 1, [][]int{{1, 1}}},       // negative coordinates
	}

	number := 0
	for _, tc := range testCases {
		number++
		snapshot := deepCopy(tc.points)
		result, err := KNearest(tc.points, tc.center, tc.k)
		ok := err == nil && pointsEqual(result, tc.expected) && pointsEqual(tc.points, snapshot)
		check(number, ok, fmt.Sprintf("center=%v, k=%d, points=%v | Expected: %v, Got: %v",
			tc.center, tc.k, tc.points, tc.expected, result))
	}

	number++
	// math.MaxInt32 / MinInt32 mirror Java's Integer.MAX_VALUE / MIN_VALUE.
	extreme := [][]int{{math.MaxInt32, math.MaxInt32}, {math.MinInt32, 0}, {1, 1}}
	nearest, err := KNearest(extreme, []int{0, 0}, 2)
	check(number, err == nil && pointsEqual(nearest, [][]int{{1, 1}, {math.MinInt32, 0}}),
		fmt.Sprintf("extreme int coordinates are handled with exact long distances | Got: %v", nearest))

	number++
	rng := rand.New(rand.NewSource(77))
	bad := 0
	for round := 0; round < 500; round++ {
		points := make([][]int, rng.Intn(30))
		for i := range points {
			points[i] = []int{rng.Intn(11) - 5, rng.Intn(11) - 5}
		}
		center := []int{rng.Intn(11) - 5, rng.Intn(11) - 5}
		k := rng.Intn(35) - 2
		// Oracle: stable full sort by squared distance.
		order := make([]int, len(points))
		for i := range order {
			order[i] = i
		}
		dist := func(i int) int {
			dx, dy := points[i][0]-center[0], points[i][1]-center[1]
			return dx*dx + dy*dy
		}
		sort.SliceStable(order, func(a, b int) bool { return dist(order[a]) < dist(order[b]) })
		expectedSize := max(0, min(k, len(points)))
		expected := make([][]int, expectedSize)
		for i := 0; i < expectedSize; i++ {
			expected[i] = points[order[i]]
		}
		got, err := KNearest(points, center, k)
		if err != nil || !pointsEqual(got, expected) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("500 seeded random point sets match a stable full sort | Mismatches: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
