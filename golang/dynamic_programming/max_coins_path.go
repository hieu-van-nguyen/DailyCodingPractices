//go:build ignore

// This question was asked by Zillow.
//
// You are given a 2-d matrix where each cell represents number of coins in
// that cell. Assuming we start at matrix[0][0], and can only move right or
// down, find the maximum number of coins you can collect by the bottom
// right corner.
//
// For example, in this matrix
//
// 0 3 1 1
// 2 0 0 4
// 1 5 3 1
//
// The most we can collect is 0 + 2 + 1 + 5 + 3 + 1 = 12 coins.

package main

import (
	"fmt"
	"math"
	"os"
	"reflect"
)

// MaxCoins: the best total for reaching a cell is that cell's coins plus the better of the totals for the cell
// above and the cell to the left (the only two cells you can arrive from). A single rolling row is enough because
// each row depends only on the previous one. The input matrix is not modified. An empty matrix (or one whose first
// row is empty) gives 0. Totals are accumulated in an int64.
//
// Time Complexity: O(rows * cols)
// Space Complexity: O(cols)
func MaxCoins(matrix [][]int) int64 {
	if len(matrix) == 0 || len(matrix[0]) == 0 {
		return 0
	}
	cols := len(matrix[0])
	best := make([]int64, cols)
	for r, row := range matrix {
		for c := 0; c < cols; c++ {
			switch {
			case r == 0 && c == 0:
				best[c] = int64(row[c])
			case r == 0:
				best[c] = best[c-1] + int64(row[c])
			case c == 0:
				best[c] = best[c] + int64(row[c])
			default:
				best[c] = max(best[c], best[c-1]) + int64(row[c])
			}
		}
	}
	return best[cols-1]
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
	matrices := [][][]int{
		{{0, 3, 1, 1}, {2, 0, 0, 4}, {1, 5, 3, 1}},
		{{5}},
		{{1, 2, 3}},     // single row
		{{1}, {2}, {3}}, // single column
		{},
		{{0, 0}, {0, 0}},
		{{1, 2}, {5, 1}}, // down-then-right beats right-then-down
	}
	expecteds := []int64{12, 5, 6, 6, 0, 0, 7}

	testNumber := 0
	for i := range matrices {
		testNumber++
		result := MaxCoins(matrices[i])
		check(testNumber, result == expecteds[i], fmt.Sprintf("matrix=%v | Expected: %d, Got: %d",
			matrices[i], expecteds[i], result))
	}

	testNumber++
	matrix := [][]int{{0, 3, 1, 1}, {2, 0, 0, 4}, {1, 5, 3, 1}}
	snapshot := make([][]int, len(matrix))
	for i := range matrix {
		snapshot[i] = append([]int(nil), matrix[i]...)
	}
	MaxCoins(matrix)
	check(testNumber, reflect.DeepEqual(matrix, snapshot), "input matrix is not modified")

	testNumber++
	huge := [][]int{{math.MaxInt32, math.MaxInt32}, {math.MaxInt32, math.MaxInt32}}
	check(testNumber, MaxCoins(huge) == 3*int64(math.MaxInt32),
		fmt.Sprintf("totals beyond the int32 range are accumulated in an int64 | Got: %d", MaxCoins(huge)))

	if failures > 0 {
		os.Exit(1)
	}
}
