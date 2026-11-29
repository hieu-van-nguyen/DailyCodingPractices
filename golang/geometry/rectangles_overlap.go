//go:build ignore

// This problem was asked by Google.
//
// You are given given a list of rectangles represented by min and max x-
// and y-coordinates. Compute whether or not a pair of rectangles overlap
// each other. If one rectangle completely covers another, it is considered
// overlapping.
//
// For example, given the following rectangles:
//
// {
//     "top_left": (1, 4),
//     "dimensions": (3, 3) # width, height
// },
// {
//     "top_left": (-1, 3),
//     "dimensions": (2, 1)
// },
// {
//     "top_left": (0, 5),
//     "dimensions": (4, 3)
// }
//
// return true as the first and third rectangle overlap each other
//
// (In Go a rectangle is Rect{x, y, width, height}, where (x, y) is the top_left corner.)

package main

import (
	"cmp"
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// Rect is a rectangle given by its top-left corner (x, y) and its dimensions; y grows upward.
type Rect struct {
	X, Y, Width, Height float64
}

// bounds returns {left, bottom, right, top}; y grows upward, so height extends *down* from the top-left corner.
func bounds(rect Rect) ([4]float64, error) {
	if math.IsNaN(rect.Width) || math.IsNaN(rect.Height) || math.IsNaN(rect.X) || math.IsNaN(rect.Y) {
		return [4]float64{}, errors.New("rectangle values must not be NaN")
	}
	if rect.Width < 0 || rect.Height < 0 {
		return [4]float64{}, errors.New("dimensions must be non-negative")
	}
	return [4]float64{rect.X, rect.Y - rect.Height, rect.X + rect.Width, rect.Y}, nil
}

// overlap reports whether the two {left, bottom, right, top} boxes share positive area.
func overlap(a, b [4]float64) bool {
	return math.Min(a[2], b[2])-math.Max(a[0], b[0]) > 0 &&
		math.Min(a[3], b[3])-math.Max(a[1], b[1]) > 0
}

func allBounds(rects []Rect) ([][4]float64, error) {
	boxes := make([][4]float64, 0, len(rects))
	for _, r := range rects {
		box, err := bounds(r)
		if err != nil {
			return nil, err
		}
		boxes = append(boxes, box)
	}
	return boxes, nil
}

// OverlappingPairs returns every pair (i, j), i < j, of rectangles that overlap, as [2]int{i, j}. Checks all
// pairs directly.
//
// Overlap means a region of positive area in common, which includes one rectangle covering another.
// Rectangles that merely touch along an edge or corner (such as the prompt's first and second rectangles,
// which meet at x = 1) do not overlap, and rectangles with zero width or height can't overlap anything.
//
// Time Complexity: O(n^2)
// Space Complexity: O(k) for k overlapping pairs
func OverlappingPairs(rects []Rect) ([][2]int, error) {
	boxes, err := allBounds(rects)
	if err != nil {
		return nil, err
	}
	var pairs [][2]int
	for i := 0; i < len(boxes); i++ {
		for j := i + 1; j < len(boxes); j++ {
			if overlap(boxes[i], boxes[j]) {
				pairs = append(pairs, [2]int{i, j})
			}
		}
	}
	return pairs, nil
}

type entry struct {
	box   [4]float64
	index int
}

// FindOverlappingPair returns indices {i, j}, i < j, of some overlapping pair, or nil.
//
// Sweep over x: process rectangles by increasing left edge and keep an active list of those whose
// right edge is still beyond the current left edge. Anything else can't reach the current rectangle, so only
// active rectangles need a y-range comparison, and the first hit ends the search. Worst case (everything
// active, nothing overlapping in y) is still O(n^2), but typical inputs prune heavily.
//
// Time Complexity: O(n log n) to sort, plus O(n * active)
// Space Complexity: O(n)
func FindOverlappingPair(rects []Rect) ([]int, error) {
	var boxes []entry
	for i, r := range rects {
		box, err := bounds(r)
		if err != nil {
			return nil, err
		}
		if box[2] > box[0] && box[3] > box[1] { // skip zero-area
			boxes = append(boxes, entry{box, i})
		}
	}
	slices.SortStableFunc(boxes, func(a, b entry) int { return cmp.Compare(a.box[0], b.box[0]) })

	var active []entry
	for _, current := range boxes {
		var stillActive []entry
		for _, e := range active {
			if e.box[2] > current.box[0] {
				stillActive = append(stillActive, e)
			}
		}
		active = stillActive
		for _, other := range active {
			if overlap(current.box, other.box) {
				return []int{min(current.index, other.index), max(current.index, other.index)}, nil
			}
		}
		active = append(active, current)
	}
	return nil, nil
}

// HasOverlap reports whether any two of the rectangles overlap.
func HasOverlap(rects []Rect) (bool, error) {
	pair, err := FindOverlappingPair(rects)
	return pair != nil, err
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

func rect(x, y, w, h float64) Rect {
	return Rect{x, y, w, h}
}

func show(pairs [][2]int) string {
	parts := make([]string, len(pairs))
	for i, p := range pairs {
		parts[i] = fmt.Sprintf("(%d, %d)", p[0], p[1])
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

type cell struct{ x, y int64 }

func cells(r Rect) map[cell]struct{} {
	box, _ := bounds(r)
	result := map[cell]struct{}{}
	for x := int64(box[0]); x < int64(box[2]); x++ {
		for y := int64(box[1]); y < int64(box[3]); y++ {
			result[cell{x, y}] = struct{}{}
		}
	}
	return result
}

func cellsIntersect(r1, r2 Rect) bool {
	other := cells(r2)
	for c := range cells(r1) {
		if _, ok := other[c]; ok {
			return true
		}
	}
	return false
}

// has is HasOverlap for inputs known to be valid.
func has(rects []Rect) bool {
	result, err := HasOverlap(rects)
	return err == nil && result
}

func main() {
	prompt := []Rect{rect(1, 4, 3, 3), rect(-1, 3, 2, 1), rect(0, 5, 4, 3)}
	check(1, has(prompt), "prompt example | Expected: true")

	// Hand-checked: rect 1 spans x[1,4] y[1,4]; rect 2 x[-1,1] y[2,3];
	// rect 3 x[0,4] y[2,5]. Rects 1 and 3 overlap, and so do 2 and 3
	// (x[0,1] by y[2,3]); 1 and 2 only touch along x = 1.
	pairs, _ := OverlappingPairs(prompt)
	check(2, len(pairs) == 2 && pairs[0] == [2]int{0, 2} && pairs[1] == [2]int{1, 2},
		"all overlapping pairs | Expected: [(0, 2), (1, 2)], Got: "+show(pairs))

	pair, _ := FindOverlappingPair(prompt)
	pairStr := "null"
	if pair != nil {
		pairStr = fmt.Sprintf("[%d, %d]", pair[0], pair[1])
	}
	check(3, pair != nil && (slices.Equal(pair, []int{0, 2}) || slices.Equal(pair, []int{1, 2})),
		"the sweep returns a genuinely overlapping pair | Got: "+pairStr)

	check(4, !has(prompt[:2]), "rectangles that only touch do not overlap | Expected: false")
	check(5, has([]Rect{rect(0, 10, 10, 10), rect(2, 8, 3, 2)}), "one completely covers another | Expected: true")
	check(6, !has([]Rect{rect(0, 2, 2, 2), rect(5, 9, 1, 1)}), "far apart | Expected: false")
	check(7, !has([]Rect{}) && !has([]Rect{rect(0, 1, 1, 1)}), "fewer than two rectangles | Expected: false")
	check(8, !has([]Rect{rect(0, 5, 5, 5), rect(2, 3, 0, 2)}), "a zero-width rectangle has no area to overlap | Expected: false")

	// x ranges overlap but y ranges don't: the sweep must still check y.
	check(9, !has([]Rect{rect(0, 2, 5, 2), rect(1, 10, 5, 2)}), "x ranges overlap, y ranges do not | Expected: false")

	rng := rand.New(rand.NewSource(21))
	mismatches := 0
	for round := 0; round < 500; round++ {
		var rects []Rect
		count := rng.Intn(6)
		for i := 0; i < count; i++ {
			x := float64(rng.Intn(7) - 3)
			y := float64(rng.Intn(7) - 3)
			w := float64(rng.Intn(5))
			h := float64(rng.Intn(5))
			rects = append(rects, rect(x, y, w, h))
		}
		expected := false
		for i := range rects {
			for j := i + 1; j < len(rects); j++ {
				expected = expected || cellsIntersect(rects[i], rects[j])
			}
		}
		found, err := FindOverlappingPair(rects)
		validPair := found == nil || (found[0] < found[1] && cellsIntersect(rects[found[0]], rects[found[1]]))
		if err != nil || (found != nil) != expected || !validPair {
			mismatches++
		}
	}
	check(10, mismatches == 0, fmt.Sprintf("500 seeded random sets match a unit-cell oracle, and any returned pair truly overlaps | Mismatches: %d", mismatches))

	_, err := HasOverlap([]Rect{rect(0, 0, -1, 1), rect(0, 0, 1, 1)})
	check(11, err != nil, "negative dimensions return an error")

	if failures > 0 {
		os.Exit(1)
	}
}
