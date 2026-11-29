//go:build ignore

// This problem was asked by VMware.
//
// The skyline of a city is composed of several buildings of various widths
// and heights, possibly overlapping one another when viewed from a distance.
// We can represent the buildings using an array of (left, right, height)
// tuples, which tell us where on an imaginary x-axis a building begins and
// ends, and how tall it is. The skyline itself can be described by a list of
// (x, height) tuples, giving the locations at which the height visible to a
// distant observer changes, and each new height.
//
// Given an array of buildings as described above, create a function that
// returns the skyline.
//
// For example, suppose the input consists of the buildings [(0, 15, 3), (4,
// 11, 5), (19, 23, 4)]. In aggregate, these buildings would create a skyline
// that looks like the one below.
//
//      ______
//     |      |        ___
//  ___|      |___    |   |
// |   |   B  |   |   | C |
// | A |      | A |   |   |
// |   |      |   |   |   |
// ------------------------
//
// As a result, your function should return [(0, 3), (4, 5), (11, 3), (15, 0),
// (19, 4), (23, 0)]

package main

import (
	"container/heap"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"sort"
	"strconv"
	"strings"
)

// buildingHeap is a max-heap by height; among equal heights the one ending
// first is on top.
type buildingHeap [][]float64

func (h buildingHeap) Len() int { return len(h) }
func (h buildingHeap) Less(i, j int) bool {
	if h[i][2] != h[j][2] {
		return h[i][2] > h[j][2]
	}
	return h[i][1] < h[j][1]
}
func (h buildingHeap) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *buildingHeap) Push(x any)   { *h = append(*h, x.([]float64)) }
func (h *buildingHeap) Pop() any {
	old := *h
	n := len(old)
	x := old[n-1]
	*h = old[:n-1]
	return x
}

// GetSkyline is a sweep line from left to right over the x coordinates where
// something can change (every building's left and right edge), keeping a
// max-heap of the buildings that have started. At each x:
//  1. add every building starting at or before x;
//  2. discard buildings from the top of the heap that have already ended
//     (right <= x). Buildings buried below the top are removed lazily, only
//     when they surface;
//  3. the visible height is the top of the heap, or 0 if it is empty.
//
// Emit {x, height} whenever the height differs from the previous one, so equal
// heights next to each other (even from different buildings) do not produce a
// spurious point. The skyline starts at ground level and always ends with a
// point at height 0.
//
// Buildings are {left, right, height} triples spanning [left, right) with
// left < right and height > 0 (otherwise an error is returned; a NaN is
// rejected too); coordinates and heights are float64s, so integer and
// floating-point inputs both work. The input is not modified.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func GetSkyline(buildings [][]float64) ([][]float64, error) {
	for _, b := range buildings {
		if !(b[0] < b[1]) || !(b[2] > 0) {
			return nil, fmt.Errorf("invalid building %v", b)
		}
	}

	ordered := slices.Clone(buildings)
	sort.SliceStable(ordered, func(i, j int) bool {
		a, b := ordered[i], ordered[j]
		if a[0] != b[0] {
			return a[0] < b[0]
		}
		if a[1] != b[1] {
			return a[1] < b[1]
		}
		return a[2] < b[2]
	})
	var xs []float64
	for _, b := range ordered {
		xs = append(xs, b[0]+0.0, b[1]+0.0) // + 0.0 turns -0.0 into 0.0 so both zeros are one coordinate
	}
	sort.Float64s(xs)
	xs = slices.Compact(xs) // sorted, distinct (like a TreeSet)

	skyline := [][]float64{}
	h := &buildingHeap{}
	index := 0
	previous := 0.0
	for _, x := range xs {
		for index < len(ordered) && ordered[index][0] <= x {
			heap.Push(h, ordered[index])
			index++
		}
		for h.Len() > 0 && (*h)[0][1] <= x {
			heap.Pop(h)
		}
		current := 0.0
		if h.Len() > 0 {
			current = (*h)[0][2]
		}
		if current != previous {
			skyline = append(skyline, []float64{x, current})
			previous = current
		}
	}
	return skyline, nil
}

// GetSkylineByColumns is an independent oracle for integer coordinates:
// compute the visible height of every unit column directly, then list the
// columns where it changes.
func GetSkylineByColumns(buildings [][]float64) [][]float64 {
	skyline := [][]float64{}
	if len(buildings) == 0 {
		return skyline
	}
	low := int64(math.MaxInt64)
	high := int64(math.MinInt64)
	for _, b := range buildings {
		low = min(low, int64(b[0]))
		high = max(high, int64(b[1]))
	}
	previous := 0.0
	for x := low; x <= high; x++ {
		fx := float64(x)
		current := 0.0
		for _, b := range buildings {
			if b[0] <= fx && fx < b[1] {
				current = math.Max(current, b[2])
			}
		}
		if current != previous {
			skyline = append(skyline, []float64{fx, current})
			previous = current
		}
	}
	return skyline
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

func same(actual, expected [][]float64) bool {
	return slices.EqualFunc(actual, expected, func(x, y []float64) bool { return slices.Equal(x, y) })
}

func show(points [][]float64) string {
	parts := make([]string, len(points))
	for i, p := range points {
		parts[i] = fmtNum(p[0]) + " -> " + fmtNum(p[1])
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func fmtNum(v float64) string {
	if v == math.RoundToEven(v) {
		return strconv.FormatInt(int64(v), 10)
	}
	return strconv.FormatFloat(v, 'g', -1, 64)
}

func b(values ...float64) [][]float64 {
	result := make([][]float64, len(values)/3)
	for i := range result {
		result[i] = []float64{values[3*i], values[3*i+1], values[3*i+2]}
	}
	return result
}

func p(values ...float64) [][]float64 {
	result := make([][]float64, len(values)/2)
	for i := range result {
		result[i] = []float64{values[2*i], values[2*i+1]}
	}
	return result
}

func main() {
	promptBuildings := b(0, 15, 3, 4, 11, 5, 19, 23, 4)
	promptExpected := p(0, 3, 4, 5, 11, 3, 15, 0, 19, 4, 23, 0)
	result, err := GetSkyline(promptBuildings)
	check(1, err == nil && same(result, promptExpected), "prompt example | Expected: "+show(promptExpected)+
		", Got: "+show(result))

	testCases := []struct {
		name      string
		buildings [][]float64
		expected  [][]float64
	}{
		{"no buildings", b(), p()},
		{"one building", b(2, 9, 6), p(2, 6, 9, 0)},
		{"touching buildings of equal height merge", b(0, 3, 5, 3, 6, 5), p(0, 5, 6, 0)},
		{"touching buildings of different height", b(0, 3, 5, 3, 6, 2), p(0, 5, 3, 2, 6, 0)},
		{"same start, different heights", b(0, 4, 2, 0, 4, 7), p(0, 7, 4, 0)},
		{"a tall building hides a short one entirely", b(0, 10, 9, 2, 5, 3), p(0, 9, 10, 0)},
		{"overlapping with the shorter one ending later", b(0, 6, 4, 2, 9, 2), p(0, 4, 6, 2, 9, 0)},
		{"tall building ends exactly where a short one starts", b(0, 5, 8, 5, 9, 1), p(0, 8, 5, 1, 9, 0)},
		{"gap between buildings", b(0, 2, 3, 5, 7, 3), p(0, 3, 2, 0, 5, 3, 7, 0)},
		{"a short building outlasts a tall one inside it", b(0, 8, 2, 3, 5, 6), p(0, 2, 3, 6, 5, 2, 8, 0)},
		{"floating-point coordinates", b(0.5, 2.5, 1, 1.5, 3.5, 2), p(0.5, 1, 1.5, 2, 3.5, 0)},
		{"unsorted input", b(19, 23, 4, 4, 11, 5, 0, 15, 3), promptExpected},
	}
	number := 1
	for _, tc := range testCases {
		number++
		result, err = GetSkyline(tc.buildings)
		check(number, err == nil && same(result, tc.expected), tc.name+" | Expected: "+show(tc.expected)+
			", Got: "+show(result))
	}

	number++
	errs := []string{}
	nan := math.NaN()
	invalid := [][]float64{{3, 3, 5}, {4, 2, 5}, {0, 5, 0}, {0, 5, -1}, {0, 5, nan}, {nan, 5, 1}}
	for _, badBuilding := range invalid {
		if _, err := GetSkyline([][]float64{badBuilding}); err == nil {
			errs = append(errs, fmt.Sprint(badBuilding))
		}
	}
	check(number, len(errs) == 0, fmt.Sprintf("empty or inverted spans and non-positive (or NaN) heights return an "+
		"error | Accepted: %v", errs))

	number++
	original := b(0, 15, 3, 4, 11, 5)
	snapshot := [][]float64{slices.Clone(original[0]), slices.Clone(original[1])}
	_, _ = GetSkyline(original)
	check(number, same(original, snapshot), "the input array is not modified")

	number++
	rng := rand.New(rand.NewSource(108))
	bad := 0
	for round := 0; round < 1000; round++ {
		data := make([][]float64, rng.Intn(9))
		for i := range data {
			left := rng.Intn(13)
			data[i] = []float64{float64(left), float64(left + 1 + rng.Intn(8)), float64(1 + rng.Intn(6))}
		}
		fast, err := GetSkyline(data)
		slow := GetSkylineByColumns(data)
		if err != nil || !same(fast, slow) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("1000 seeded random city blocks match the column-by-column oracle | "+
		"Mismatches: %d", bad))

	number++
	big := make([][]float64, 20_000)
	for i := range big {
		big[i] = []float64{float64(i), float64(i + 5), float64((i*7919)%100 + 1)}
	}
	result, err = GetSkyline(big)
	ok := err == nil && len(result) > 0 && result[len(result)-1][1] == 0
	for i := 0; i+1 < len(result); i++ {
		ok = ok && result[i][1] != result[i+1][1] && result[i][0] < result[i+1][0]
	}
	check(number, ok, "20000 overlapping buildings: x strictly increasing, consecutive heights differ, ends at "+
		"ground level")

	if failures > 0 {
		os.Exit(1)
	}
}
