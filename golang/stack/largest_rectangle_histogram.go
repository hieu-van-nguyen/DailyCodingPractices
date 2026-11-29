//go:build ignore

// This problem was asked by Square.
//
// You are given a histogram consisting of rectangles of different heights.
// These heights are represented in an input list, such that [1, 3, 2, 5]
// corresponds to the following diagram:
//
//       x
//       x
//   x   x
//   x x x
// x x x x
//
// Determine the area of the largest rectangle that can be formed only from
// the bars of the histogram. For the diagram above, for example, this would
// be six, representing the 2 x 3 area at the bottom right

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// LargestRectangle uses a monotonic stack. A rectangle's height is limited by its shortest bar, so for each
// bar consider the widest rectangle in which that bar is the shortest: it stretches left and right until it
// meets a lower bar. Keep a stack of (start position, height) with heights increasing. When a bar lower than
// the top arrives, the top's rectangle cannot extend any further right: pop it, compute
// height x (current position - its start), and let the new bar inherit the popped start (the new bar can
// extend left as far as the popped bar did). A sentinel height of 0 at the end flushes the stack. Each bar
// is pushed and popped once.
//
// Heights must be non-negative numbers (an error is returned for a negative height or NaN). An empty
// histogram has area 0. Heights are float64 (the Python version accepts ints and floats); integer heights
// and areas are exact up to 2^53. The input slice is not modified.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func LargestRectangle(heights []float64) (float64, error) {
	for _, h := range heights {
		if h < 0 || math.IsNaN(h) {
			return 0, errors.New("heights must not be negative")
		}
	}
	n := len(heights)
	best := 0.0
	starts := make([]int, n+1) // leftmost index the bar extends to, heights increasing
	stackHeights := make([]float64, n+1)
	size := 0
	for position := 0; position <= n; position++ {
		height := 0.0 // the sentinel 0 flushes the stack
		if position < n {
			height = heights[position]
		}
		start := position
		for size > 0 && stackHeights[size-1] >= height {
			size--
			start = starts[size]
			best = max(best, stackHeights[size]*float64(position-start))
		}
		starts[size] = start
		stackHeights[size] = height
		size++
	}
	return best, nil
}

// LargestRectangleByBruteForce is an independent oracle: every choice of left and right bar, with the height
// of the lowest bar in between.
func LargestRectangleByBruteForce(heights []float64) float64 {
	best := 0.0
	for left := 0; left < len(heights); left++ {
		lowest := heights[left]
		for right := left; right < len(heights); right++ {
			lowest = min(lowest, heights[right])
			best = max(best, lowest*float64(right-left+1))
		}
	}
	return best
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

func doubles(values ...int) []float64 {
	result := make([]float64, len(values))
	for i, v := range values {
		result[i] = float64(v)
	}
	return result
}

// javaDouble formats a float64 like Java's Double.toString for the simple values used here (1.0, 2.5).
func javaDouble(v float64) string {
	if v == math.Trunc(v) {
		return fmt.Sprintf("%.1f", v)
	}
	return fmt.Sprint(v)
}

// javaDoubles formats a slice like Java's Arrays.toString(double[]).
func javaDoubles(values []float64) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = javaDouble(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	result, _ := LargestRectangle(doubles(1, 3, 2, 5))
	check(1, result == 6, fmt.Sprintf("prompt example: the 2 x 3 block at the bottom right | Expected: 6, Got: %s", javaDouble(result)))

	inputs := [][]float64{
		{}, doubles(0), doubles(5), doubles(2, 2, 2), doubles(1, 2, 3, 4, 5), doubles(5, 4, 3, 2, 1),
		doubles(2, 1, 5, 6, 2, 3), doubles(6, 2, 5, 4, 5, 1, 6), doubles(0, 0, 0), doubles(3, 0, 3),
		{2.5, 2.5}, doubles(1, 1, 1, 1, 10),
	}
	expecteds := []float64{0, 0, 5, 6, 9, 9, 10, 12, 0, 3, 5.0, 10}
	number := 1
	for i := range inputs {
		number++
		got, err := LargestRectangle(inputs[i])
		check(number, err == nil && got == expecteds[i] && expecteds[i] == LargestRectangleByBruteForce(inputs[i]),
			fmt.Sprintf("heights=%s | Expected: %s, Got: %s", javaDoubles(inputs[i]), javaDouble(expecteds[i]), javaDouble(got)))
	}

	number++
	if _, err := LargestRectangle(doubles(1, -2)); err == nil {
		check(number, false, "negative height | Expected: error")
	} else {
		check(number, true, "negative heights return an error")
	}

	number++
	rng := rand.New(rand.NewSource(158))
	bad := []string{}
	for round := 0; round < 2000; round++ {
		heights := make([]float64, rng.Intn(15))
		for i := range heights {
			heights[i] = float64(rng.Intn(10))
		}
		if got, _ := LargestRectangle(heights); got != LargestRectangleByBruteForce(heights) {
			bad = append(bad, javaDoubles(heights))
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("2000 seeded random histograms match the O(n^2) brute force | Bad: %v",
		bad[:min(2, len(bad))]))

	number++
	n := 200_000
	staircase := make([]float64, n)
	wall := make([]float64, n)
	for i := 0; i < n; i++ {
		staircase[i] = float64(i + 1)
		wall[i] = 7
	}
	stairArea, _ := LargestRectangle(staircase)
	wallArea, _ := LargestRectangle(wall)
	check(number, stairArea == float64(n/2)*float64(n/2+1) && wallArea == 7.0*float64(n),
		fmt.Sprintf("%d bars in linear time (a staircase and a flat wall)", n))

	number++
	original := []float64{1, 3, 2, 5}
	_, _ = LargestRectangle(original)
	check(number, slices.Equal(original, []float64{1, 3, 2, 5}), "the input array is not modified")

	if failures > 0 {
		os.Exit(1)
	}
}
