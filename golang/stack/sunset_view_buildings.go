//go:build ignore

// This problem was asked by Mailchimp.
//
// You are given an array representing the heights of neighboring buildings on
// a city street, from east to west. The city assessor would like you to write
// an algorithm that returns how many of these buildings have a view of the
// setting sun, in order to properly value the street.
//
// For example, given the array [3, 7, 8, 3, 6, 1], you should return 3, since
// the top floors of the buildings with heights 8, 6, and 1 all have an
// unobstructed view to the west.
//
// Can you do this using just one forward pass through the array?

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
)

// CountSunsetViews: the array runs east to west, so the sun sets beyond the END of
// the array and a building sees it only if it is strictly taller than every
// building after it (a building of equal height blocks the view of its top floor).
//
// One forward pass with a monotonic stack of the buildings that still have a view
// so far. A new building blocks every earlier building that is not taller than it,
// so pop those, then push the new one. The buildings left on the stack at the end
// are exactly those nothing later blocks, so the answer is the stack's size. The
// stack is strictly decreasing from bottom to top. (The stack is kept in a slice
// with a size counter.)
//
// Time Complexity: O(n); each building is pushed and popped at most once
// Space Complexity: O(n)
func CountSunsetViews(heights []int) int {
	stack := make([]int, len(heights))
	size := 0
	for _, height := range heights {
		for size > 0 && stack[size-1] <= height {
			size--
		}
		stack[size] = height
		size++
	}
	return size
}

// CountSunsetViewsByScanning is an independent oracle: for each building, look at
// everything to its west.
func CountSunsetViewsByScanning(heights []int) int {
	count := 0
	for i := range heights {
		sees := true
		for j := i + 1; j < len(heights); j++ {
			if heights[j] >= heights[i] {
				sees = false
				break
			}
		}
		if sees {
			count++
		}
	}
	return count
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
	heightsCases := [][]int{
		{3, 7, 8, 3, 6, 1},
		{},
		{5},
		{1, 2, 3, 4}, // only the westernmost building sees the sun
		{4, 3, 2, 1}, // a staircase down towards the west: everyone sees it
		{5, 5, 5},    // equal heights block each other
		{2, 2, 3},
		{3, 2, 2},
		{1, 3, 2, 4, 1},
		{9, 1, 9},
	}
	expecteds := []int{3, 0, 1, 1, 4, 1, 1, 2, 2, 1}
	number := 0
	for i := range heightsCases {
		number++
		result := CountSunsetViews(heightsCases[i])
		check(number, result == expecteds[i], fmt.Sprintf("heights=%v | Expected: %d, Got: %d",
			heightsCases[i], expecteds[i], result))
	}

	number++
	rng := rand.New(rand.NewSource(107))
	bad := 0
	for round := 0; round < 1000; round++ {
		heights := make([]int, rng.Intn(13))
		for i := range heights {
			heights[i] = 1 + rng.Intn(8)
		}
		if CountSunsetViews(heights) != CountSunsetViewsByScanning(heights) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("1000 seeded random streets match the look-at-everything-west oracle | Bad: %d", bad))

	number++
	n := 200_000
	falling := make([]int, n)
	rising := make([]int, n)
	for i := 0; i < n; i++ {
		falling[i] = n - i
		rising[i] = i
	}
	check(number, CountSunsetViews(falling) == n && CountSunsetViews(rising) == 1,
		fmt.Sprintf("%d buildings, strictly falling and strictly rising", n))

	// Extra Java-only check beyond the Python tests (int32 bounds as in Java's Integer).
	number++
	check(number, CountSunsetViews([]int{math.MinInt32, math.MaxInt32, math.MinInt32}) == 2,
		"extreme heights (MinInt32 / MaxInt32) compare correctly")

	if failures > 0 {
		os.Exit(1)
	}
}
