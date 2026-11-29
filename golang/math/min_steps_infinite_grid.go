//go:build ignore

// This problem was asked by Google.
//
// You are in an infinite 2D grid where you can move in any of the 8
// directions:
//
// (x,y) to
//    (x+1, y),
//    (x - 1, y),
//    (x, y+1),
//    (x, y-1),
//    (x-1, y-1),
//    (x+1,y+1),
//    (x-1,y+1),
//    (x+1,y-1)
//
// You are given a sequence of points and the order in which you need to
// cover the points. Give the minimum number of steps in which you can
// achieve it. You start from the first point.
//
// Example:
//
// Input: [(0, 0), (1, 1), (1, 2)]
// Output: 2
//
// It takes 1 step to move from (0, 0) to (1, 1). It takes one more step to
// move from (1, 1) to (1, 2).

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
)

// MinSteps: with diagonal moves allowed, the fewest steps between two points is their Chebyshev distance,
// max(|dx|, |dy|): move diagonally to cancel the smaller offset while also closing part of the larger one,
// then go straight for the remainder. Since the visiting order is fixed and the grid is infinite (no
// obstacles), the answer is the sum of that distance over each consecutive pair. Fewer than two points need
// no steps. Each point is an {x, y} pair (otherwise an error is returned); coordinate
// differences are computed in int64, and the total is overflow-checked so it cannot silently overflow.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func MinSteps(points [][]int32) (int64, error) {
	var total int64
	for _, point := range points {
		if point == nil || len(point) != 2 {
			return 0, errors.New("each point must be an {x, y} pair")
		}
	}
	for i := 1; i < len(points); i++ {
		dx := abs64(int64(points[i][0]) - int64(points[i-1][0]))
		dy := abs64(int64(points[i][1]) - int64(points[i-1][1]))
		step := max(dx, dy)
		if total > math.MaxInt64-step {
			return 0, errors.New("long overflow")
		}
		total += step
	}
	return total, nil
}

func abs64(v int64) int64 {
	if v < 0 {
		return -v
	}
	return v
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
	inputs := [][][]int32{
		{{0, 0}, {1, 1}, {1, 2}},
		{},
		{{3, 4}},
		{{0, 0}, {0, 0}},                   // repeated point costs nothing
		{{0, 0}, {3, 3}},                   // pure diagonal
		{{0, 0}, {5, 2}},                   // diagonal then straight
		{{0, 0}, {-4, 7}},                  // negative coordinates
		{{0, 0}, {2, 1}, {-1, -3}, {0, 0}}, // revisiting the start
	}
	expecteds := []int64{2, 0, 0, 0, 3, 5, 7, 2 + 4 + 3}

	for i := range inputs {
		result, _ := MinSteps(inputs[i])
		check(i+1, result == expecteds[i], fmt.Sprintf("points=%v | Expected: %d, Got: %d", inputs[i], expecteds[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
