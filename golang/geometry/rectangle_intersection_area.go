//go:build ignore

// This problem was asked by Google.
//
// Given two rectangles on a 2D graph, return the area of their
// intersection. If the rectangles don't intersect, return 0.
//
// For example, given the following rectangles:
//
// {
//     "top_left": (1, 4),
//     "dimensions": (3, 3) # width, height
// }
//
// and
//
// {
//     "top_left": (0, 5),
//     "dimensions": (4, 3) # width, height
// }
//
// return 6.
//
// (In Go a rectangle is Rect{x, y, width, height}, where (x, y) is the top_left corner.)

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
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

// IntersectionArea: two axis-aligned rectangles intersect in another axis-aligned rectangle (or nothing). Along
// each axis the overlap is min(right edges) - max(left edges); if either overlap is zero or negative, the
// rectangles are disjoint or only touch along an edge or corner, and the area is 0. Otherwise the area is
// width * height of the overlap.
//
// Rectangles are given with y increasing upward, as in the prompt's example. Negative dimensions (or NaN
// values) return an error.
//
// Time Complexity: O(1)
// Space Complexity: O(1)
func IntersectionArea(a, b Rect) (float64, error) {
	boxA, err := bounds(a)
	if err != nil {
		return 0, err
	}
	boxB, err := bounds(b)
	if err != nil {
		return 0, err
	}

	overlapWidth := math.Min(boxA[2], boxB[2]) - math.Max(boxA[0], boxB[0])
	overlapHeight := math.Min(boxA[3], boxB[3]) - math.Max(boxA[1], boxB[1])
	if overlapWidth <= 0 || overlapHeight <= 0 {
		return 0, nil
	}
	return overlapWidth * overlapHeight, nil
}

type cell struct{ x, y int64 }

// IntersectionAreaByCells is an independent oracle for integer rectangles: count the unit cells covered by both.
func IntersectionAreaByCells(a, b Rect) (int64, error) {
	cellsA, err := cells(a)
	if err != nil {
		return 0, err
	}
	cellsB, err := cells(b)
	if err != nil {
		return 0, err
	}
	var count int64
	for c := range cellsA {
		if _, ok := cellsB[c]; ok {
			count++
		}
	}
	return count, nil
}

func cells(rect Rect) (map[cell]struct{}, error) {
	box, err := bounds(rect)
	if err != nil {
		return nil, err
	}
	for _, v := range box {
		if v != math.RoundToEven(v) {
			return nil, errors.New("the cell oracle needs integer rectangles")
		}
	}
	result := map[cell]struct{}{}
	for x := int64(box[0]); x < int64(box[2]); x++ {
		for y := int64(box[1]); y < int64(box[3]); y++ {
			result[cell{x, y}] = struct{}{}
		}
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

func rect(x, y, w, h float64) Rect {
	return Rect{x, y, w, h}
}

// area is IntersectionArea for inputs known to be valid.
func area(a, b Rect) float64 {
	result, err := IntersectionArea(a, b)
	if err != nil {
		return math.NaN()
	}
	return result
}

func main() {
	a := rect(1, 4, 3, 3)
	b := rect(0, 5, 4, 3)
	result := area(a, b)
	check(1, result == 6, fmt.Sprintf("prompt example | Expected: 6, Got: %.1f", result))
	check(2, area(b, a) == 6, "argument order does not matter")

	result = area(rect(0, 2, 2, 2), rect(5, 9, 1, 1))
	check(3, result == 0, fmt.Sprintf("far apart | Expected: 0, Got: %.1f", result))

	result = area(rect(0, 2, 2, 2), rect(2, 2, 2, 2))
	check(4, result == 0, fmt.Sprintf("sharing only an edge | Expected: 0, Got: %.1f", result))

	result = area(rect(0, 2, 2, 2), rect(2, 4, 2, 2))
	check(5, result == 0, fmt.Sprintf("touching at a corner | Expected: 0, Got: %.1f", result))

	result = area(rect(0, 10, 10, 10), rect(2, 8, 3, 2))
	check(6, result == 6, fmt.Sprintf("one fully inside the other: area of the inner one | Expected: 6, Got: %.1f", result))

	result = area(rect(3, 3, 4, 2), rect(3, 3, 4, 2))
	check(7, result == 8, fmt.Sprintf("identical rectangles | Expected: 8, Got: %.1f", result))

	result = area(rect(0, 1.5, 2.5, 1.5), rect(1, 2, 3, 1))
	check(8, math.Abs(result-0.75) < 1e-9, fmt.Sprintf("non-integer sizes | Expected: 0.75, Got: %v", result))

	_, err := IntersectionArea(rect(0, 0, -1, 2), a)
	check(9, err != nil, "negative width returns an error")

	rng := rand.New(rand.NewSource(3))
	mismatches := 0
	for round := 0; round < 500; round++ {
		r1 := rect(float64(rng.Intn(9)-4), float64(rng.Intn(9)-4), float64(rng.Intn(6)), float64(rng.Intn(6)))
		r2 := rect(float64(rng.Intn(9)-4), float64(rng.Intn(9)-4), float64(rng.Intn(6)), float64(rng.Intn(6)))
		fast, err1 := IntersectionArea(r1, r2)
		slow, err2 := IntersectionAreaByCells(r1, r2)
		if err1 != nil || err2 != nil || fast != float64(slow) {
			mismatches++
		}
	}
	check(10, mismatches == 0, fmt.Sprintf("500 seeded random integer pairs match the unit-cell count | Mismatches: %d", mismatches))

	_, err = IntersectionArea(rect(0, 0, math.NaN(), 2), a)
	check(11, err != nil, "a NaN dimension returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
