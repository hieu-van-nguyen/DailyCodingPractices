//go:build ignore

// This problem was asked by Google.
//
// Let A be an N by M matrix in which every row and every column is sorted.
//
// Given i1, j1, i2, and j2, compute the number of elements of M smaller
// than M[i1, j1] and larger than M[i2, j2].
//
// For example, given the following matrix:
//
// [[1, 3, 7, 10, 15, 20],
//  [2, 6, 9, 14, 22, 25],
//  [3, 8, 10, 15, 25, 30],
//  [10, 11, 12, 23, 30, 35],
//  [20, 25, 30, 35, 40, 45]]
//
// And i1 = 1, j1 = 1, i2 = 3, j2 = 3, return 15 as there are 15 numbers in
// the matrix smaller than 6 or greater than 23.
//
// Erratum: counted literally, the example has 14 such numbers -- 4 below 6
// (1, 3, 2, 3) and 10 above 23 (25, 25, 30, 30, 35, 25, 30, 35, 40, 45).
// The prompt's 15 appears if exactly one boundary value is also counted
// (6 itself -> 5 + 10, or 23 itself -> 4 + 11). The default here follows
// the wording ("smaller than", "larger than"); `includeLow = true`
// reproduces the prompt's 15.

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// CountOutside uses strict boundaries: counts x < low or x > high. See CountOutsideBounds.
func CountOutside(matrix [][]int, i1, j1, i2, j2 int) int {
	return CountOutsideBounds(matrix, i1, j1, i2, j2, false, false)
}

// CountOutsideBounds counts elements x with x < low or x > high, where low = M[i1][j1] and high = M[i2][j2].
// (The prompt says "and", but no element can be both below low and above high unless low > high, so "or" is the
// only reading that makes the count meaningful.) includeLow makes the first test x <= low and includeHigh makes
// the second x >= high.
//
// If the two conditions overlap they cover every element, and the answer is N * M: that happens when
// low > high, or when low == high and at least one boundary is included.
//
// Each count walks a staircase from the top-right corner: because the columns are sorted, the number of
// elements below a threshold can only shrink as we go down the rows, so one pointer only moves left. That
// makes each count O(N + M) instead of scanning all N * M elements. An empty matrix returns 0.
//
// Time Complexity: O(N + M)
// Space Complexity: O(1)
func CountOutsideBounds(matrix [][]int, i1, j1, i2, j2 int, includeLow, includeHigh bool) int {
	if len(matrix) == 0 || len(matrix[0]) == 0 {
		return 0
	}
	low := matrix[i1][j1]
	high := matrix[i2][j2]
	total := len(matrix) * len(matrix[0])
	if low > high || (low == high && (includeLow || includeHigh)) {
		return total
	}

	var below int
	if includeLow {
		below = countAtMost(matrix, low)
	} else {
		below = countBelow(matrix, low)
	}
	var upTo int
	if includeHigh {
		upTo = countBelow(matrix, high)
	} else {
		upTo = countAtMost(matrix, high)
	}
	above := total - upTo
	return below + above
}

// countBelow returns the number of elements strictly less than value, by a staircase walk.
func countBelow(matrix [][]int, value int) int {
	count := 0
	col := len(matrix[0]) - 1
	for _, row := range matrix {
		for col >= 0 && row[col] >= value {
			col--
		}
		count += col + 1
	}
	return count
}

// countAtMost returns the number of elements <= value, by a staircase walk.
func countAtMost(matrix [][]int, value int) int {
	count := 0
	col := len(matrix[0]) - 1
	for _, row := range matrix {
		for col >= 0 && row[col] > value {
			col--
		}
		count += col + 1
	}
	return count
}

// CountOutsideBisect is the same count using a binary search in every row, O(N log M): each row is sorted, so a
// binary search tells how many of its elements fall below low and above high. Preferable when N is small
// compared with M.
func CountOutsideBisect(matrix [][]int, i1, j1, i2, j2 int, includeLow, includeHigh bool) int {
	low := matrix[i1][j1]
	high := matrix[i2][j2]
	count := 0
	for _, row := range matrix {
		var below int
		if includeLow {
			below = bisectRight(row, low)
		} else {
			below = bisectLeft(row, low)
		}
		var upTo int
		if includeHigh {
			upTo = bisectLeft(row, high)
		} else {
			upTo = bisectRight(row, high)
		}
		above := len(row) - upTo
		overlap := max(0, below+above-len(row)) // counted by both conditions
		count += below + above - overlap
	}
	return count
}

// bisectLeft returns the index of the first element >= value (number of elements < value).
func bisectLeft(row []int, value int) int {
	lo := 0
	hi := len(row)
	for lo < hi {
		mid := lo + (hi-lo)/2
		if row[mid] < value {
			lo = mid + 1
		} else {
			hi = mid
		}
	}
	return lo
}

// bisectRight returns the index of the first element > value (number of elements <= value).
func bisectRight(row []int, value int) int {
	lo := 0
	hi := len(row)
	for lo < hi {
		mid := lo + (hi-lo)/2
		if row[mid] <= value {
			lo = mid + 1
		} else {
			hi = mid
		}
	}
	return lo
}

// CountOutsideBruteForce is an independent oracle: look at every element.
func CountOutsideBruteForce(matrix [][]int, i1, j1, i2, j2 int, includeLow, includeHigh bool) int {
	low := matrix[i1][j1]
	high := matrix[i2][j2]
	count := 0
	for _, row := range matrix {
		for _, x := range row {
			var lowHit, highHit bool
			if includeLow {
				lowHit = x <= low
			} else {
				lowHit = x < low
			}
			if includeHigh {
				highHit = x >= high
			} else {
				highHit = x > high
			}
			if lowHit || highHit {
				count++
			}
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
	matrix := [][]int{
		{1, 3, 7, 10, 15, 20},
		{2, 6, 9, 14, 22, 25},
		{3, 8, 10, 15, 25, 30},
		{10, 11, 12, 23, 30, 35},
		{20, 25, 30, 35, 40, 45},
	}

	result := CountOutside(matrix, 1, 1, 3, 3)
	check(1, result == 14, fmt.Sprintf("prompt matrix, literal 'smaller than 6 or larger than 23' | Expected: 14, Got: %d", result))

	result = CountOutsideBounds(matrix, 1, 1, 3, 3, true, false)
	check(2, result == 15, fmt.Sprintf("counting 6 itself reproduces the prompt's 15 | Expected: 15, Got: %d", result))

	result = CountOutsideBounds(matrix, 1, 1, 3, 3, false, true)
	check(3, result == 15, fmt.Sprintf("counting 23 itself also gives 15 | Expected: 15, Got: %d", result))

	result = CountOutsideBounds(matrix, 1, 1, 3, 3, true, true)
	check(4, result == 16, fmt.Sprintf("counting both boundaries | Expected: 16, Got: %d", result))

	below := countBelow(matrix, 6)
	check(5, below == 4, fmt.Sprintf("elements below 6 are 1, 3, 2, 3 | Expected: 4, Got: %d", below))

	result = CountOutside(matrix, 3, 3, 1, 1) // low = 23 is above high = 6: conditions overlap
	check(6, result == 30, fmt.Sprintf("inverted range covers every element | Expected: 30, Got: %d", result))

	single := [][]int{{7}}
	ok := CountOutside(single, 0, 0, 0, 0) == 0 && CountOutsideBounds(single, 0, 0, 0, 0, true, false) == 1
	check(7, ok, "a single element: 0 strictly, 1 once a boundary is included")

	result = CountOutside([][]int{{1, 2, 3, 4, 5}}, 0, 1, 0, 3) // below 2: {1}; above 4: {5}
	check(8, result == 2, fmt.Sprintf("single row | Expected: 2, Got: %d", result))

	rng := rand.New(rand.NewSource(17))
	bad := []string{}
	for round := 0; round < 400; round++ {
		n := 1 + rng.Intn(5)
		m := 1 + rng.Intn(5)
		// Rows and columns both sorted: each cell is at least its upper and left neighbours.
		grid := make([][]int, n)
		for r := 0; r < n; r++ {
			grid[r] = make([]int, m)
			for c := 0; c < m; c++ {
				up, left := 0, 0
				if r > 0 {
					up = grid[r-1][c]
				}
				if c > 0 {
					left = grid[r][c-1]
				}
				grid[r][c] = max(up, left) + rng.Intn(4)
			}
		}
		i1 := rng.Intn(n)
		i2 := rng.Intn(n)
		j1 := rng.Intn(m)
		j2 := rng.Intn(m)
		for _, includeLow := range []bool{false, true} {
			for _, includeHigh := range []bool{false, true} {
				expected := CountOutsideBruteForce(grid, i1, j1, i2, j2, includeLow, includeHigh)
				if CountOutsideBounds(grid, i1, j1, i2, j2, includeLow, includeHigh) != expected ||
					CountOutsideBisect(grid, i1, j1, i2, j2, includeLow, includeHigh) != expected {
					bad = append(bad, fmt.Sprintf("%v %d,%d,%d,%d includeLow=%t includeHigh=%t", grid, i1, j1, i2, j2,
						includeLow, includeHigh))
				}
			}
		}
	}
	badFirst := "[]"
	if len(bad) > 0 {
		badFirst = bad[0]
	}
	check(9, len(bad) == 0, "1600 seeded random sorted matrices (all boundary modes, staircase and bisect) "+
		"match the oracle | Bad: "+badFirst)

	if failures > 0 {
		os.Exit(1)
	}
}
