//go:build ignore

// This problem was asked by Facebook.
//
// A builder is looking to build a row of N houses that can be of K different
// colors. He has a goal of minimizing cost while ensuring that no two
// neighboring houses are of the same color.
//
// Given an N by K matrix where the nth row and kth column represents the cost
// to build the nth house with kth color, return the minimum cost which
// achieves this goal.
//
// Design note: if N > 1 and K == 1, there is no valid coloring (every house
// would be forced to share the one available color with its neighbor), so
// this implementation returns an error rather than returning a bogus number.
package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
)

// PaintHouse uses a row-by-row DP. For each house, the best cost to paint it
// color c is costs[i][c] plus the best previous-row cost among colors != c.
// Rather than scanning all K previous colors for every color (O(K^2) per
// row), we only need the previous row's smallest cost and, for the one color
// that achieves it, the second-smallest -- both computable in O(K) per row.
//
// No houses gives 0. Returns an error when N > 1 and K == 1 (no valid
// coloring) or when there are houses but no colors (the Python original fails
// the same way on an empty minimum). Totals are accumulated in an int64.
//
// Time Complexity: O(N * K)
// Space Complexity: O(K) (rolling previous-row costs)
func PaintHouse(costs [][]int) (int64, error) {
	if len(costs) == 0 {
		return 0, nil
	}

	n := len(costs)
	k := len(costs[0])

	if n > 1 && k == 1 {
		return 0, errors.New("no valid coloring: N > 1 houses but only 1 color available")
	}
	if k == 0 {
		return 0, errors.New("no colors available")
	}

	prev := make([]int64, k)
	for c := 0; c < k; c++ {
		prev[c] = int64(costs[0][c])
	}

	for i := 1; i < n; i++ {
		min1Idx := 0
		for j := 1; j < k; j++ {
			if prev[j] < prev[min1Idx] {
				min1Idx = j
			}
		}
		min1 := prev[min1Idx]
		min2 := int64(math.MaxInt64)
		for j := 0; j < k; j++ {
			if j != min1Idx {
				min2 = min(min2, prev[j])
			}
		}

		curr := make([]int64, k)
		for color := 0; color < k; color++ {
			base := min1
			if color == min1Idx {
				base = min2
			}
			curr[color] = int64(costs[i][color]) + base
		}
		prev = curr
	}

	best := prev[0]
	for _, v := range prev {
		best = min(best, v)
	}
	return best, nil
}

// bruteForce is an independent oracle: exhaustive search over every valid coloring.
func bruteForce(costs [][]int, house, lastColor int) int64 {
	if house == len(costs) {
		return 0
	}
	best := int64(math.MaxInt64)
	for c := range costs[house] {
		if c != lastColor {
			best = min(best, int64(costs[house][c])+bruteForce(costs, house+1, c))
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

func main() {
	inputs := [][][]int{
		{{17, 2, 17}, {16, 16, 5}, {14, 3, 19}}, // 2 + 5 + 3
		{{5}},                                   // single house, single color
		{},                                      // no houses
		{{1, 2}, {2, 1}, {1, 2}},                // 1 + 1 + 1 (alternate colors)
		{{7, 3}, {2, 6}},                        // 3 + 2
	}
	expected := []int64{10, 5, 0, 3, 5}
	for i, in := range inputs {
		result, err := PaintHouse(in)
		check(i+1, err == nil && result == expected[i],
			fmt.Sprintf("%v | Expected: %d, Got: %d", in, expected[i], result))
	}

	// N > 1, K == 1: no valid coloring exists.
	_, err := PaintHouse([][]int{{5}, {5}})
	check(6, err != nil, "error returned for N>1, K=1")

	// Extra: houses but no colors.
	_, err = PaintHouse([][]int{{}, {}})
	check(7, err != nil, "error returned for houses with zero colors")

	// Extra: seeded random matrices against exhaustive search, and a total beyond the int32 range.
	// Seed differs from Java's Random(17); the Go stream is its own.
	rng := rand.New(rand.NewSource(17))
	bad := 0
	for round := 0; round < 500; round++ {
		n := 1 + rng.Intn(6)
		k := 2 + rng.Intn(3)
		costs := make([][]int, n)
		for i := range costs {
			costs[i] = make([]int, k)
			for c := 0; c < k; c++ {
				costs[i][c] = rng.Intn(20)
			}
		}
		got, err := PaintHouse(costs)
		if err != nil || got != bruteForce(costs, 0, -1) {
			bad++
		}
	}
	check(8, bad == 0, fmt.Sprintf("500 seeded random matrices match exhaustive search | Bad: %d", bad))

	huge := make([][]int, 4)
	for i := range huge {
		huge[i] = []int{math.MaxInt32, math.MaxInt32}
	}
	got, err := PaintHouse(huge)
	check(9, err == nil && got == 4*int64(math.MaxInt32), "totals beyond the int32 range are summed as int64")

	if failures > 0 {
		os.Exit(1)
	}
}
