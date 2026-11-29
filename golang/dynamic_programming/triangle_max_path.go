//go:build ignore

// This problem was asked by Google.
//
// You are given an array of arrays of integers, where each array
// corresponds to a row in a triangle of numbers. For example,
// [[1], [2, 3], [1, 5, 1]] represents the triangle:
//
//	  1
//	 2 3
//	1 5 1
//
// We define a path in the triangle to start at the top and go down one row
// at a time to an adjacent value, eventually ending with an entry on the
// bottom row. For example, 1 -> 3 -> 5. The weight of the path is the sum
// of the entries.
//
// Write a program that returns the weight of the maximum weight path

package main

import (
	"fmt"
	"math/rand"
	"os"
	"reflect"
)

// MaxPathWeight is a bottom-up DP. From entry j of a row you may step to entry j or j + 1 of the row below, so
// the best weight starting at (row, j) is its value plus the larger of the two best weights below. Fold the
// triangle upward one row at a time, keeping only one row of running bests; the single value left at the top is
// the answer. Negative entries are fine. The input is not modified, and an empty triangle weighs 0. Row r is
// expected to hold r + 1 entries (a shorter row panics with an index out of range, like Java's
// ArrayIndexOutOfBoundsException). Sums use int64 (an overflow beyond the int64 range is not detected).
//
// Time Complexity: O(n) for n total entries
// Space Complexity: O(r) for r rows
func MaxPathWeight(triangle [][]int32) int64 {
	if len(triangle) == 0 {
		return 0
	}
	last := triangle[len(triangle)-1]
	best := make([]int64, len(last))
	for j := range last {
		best[j] = int64(last[j])
	}
	for r := len(triangle) - 2; r >= 0; r-- {
		row := triangle[r]
		next := make([]int64, len(row))
		for j := range row {
			next[j] = int64(row[j]) + max(best[j], best[j+1])
		}
		best = next
	}
	return best[0]
}

// MaxPathWeightBruteForce is an independent oracle: enumerate every top-to-bottom path.
func MaxPathWeightBruteForce(triangle [][]int32) int64 {
	if len(triangle) == 0 {
		return 0
	}
	return walk(triangle, 0, 0)
}

func walk(triangle [][]int32, row, col int) int64 {
	value := int64(triangle[row][col])
	if row == len(triangle)-1 {
		return value
	}
	return value + max(walk(triangle, row+1, col), walk(triangle, row+1, col+1))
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
	triangles := [][][]int32{
		{{1}, {2, 3}, {1, 5, 1}}, // 1 -> 3 -> 5
		{},
		{{7}},
		{{-1}, {-2, -3}},                       // all negative: least bad path
		{{3}, {7, 4}, {2, 4, 6}, {8, 5, 9, 3}}, // 3 + 7 + 4 + 9
		{{1}, {1, 1}, {1, 1, 1}},
		{{5}, {-10, 1}, {-10, -10, 2}}, // 5 + 1 + 2, greedy right works here
		{{1}, {10, 2}, {1, 1, 100}},    // greedy would take 10; the right branch wins via 100
	}
	expecteds := []int64{9, 0, 7, -3, 23, 3, 8, 103}
	number := 0
	for i := range triangles {
		number++
		snapshot := make([][]int32, len(triangles[i]))
		for r := range snapshot {
			snapshot[r] = append([]int32{}, triangles[i][r]...)
		}
		result := MaxPathWeight(triangles[i])
		ok := result == expecteds[i] && reflect.DeepEqual(triangles[i], snapshot)
		check(number, ok, fmt.Sprintf("%v | Expected: %d, Got: %d", triangles[i], expecteds[i], result))
	}

	number++
	rng := rand.New(rand.NewSource(31))
	bad := []string{}
	for round := 0; round < 300; round++ {
		triangle := make([][]int32, rng.Intn(8))
		for r := range triangle {
			triangle[r] = make([]int32, r+1)
			for c := 0; c <= r; c++ {
				triangle[r][c] = int32(rng.Intn(19) - 9)
			}
		}
		if MaxPathWeight(triangle) != MaxPathWeightBruteForce(triangle) {
			bad = append(bad, fmt.Sprint(triangle))
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("300 seeded random triangles match the path-enumeration oracle | Bad: %v",
		bad[:min(1, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
