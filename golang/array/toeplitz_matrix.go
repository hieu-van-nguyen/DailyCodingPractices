//go:build ignore

// This problem was asked by Google.
//
// In linear algebra, a Toeplitz matrix is one in which the elements on any
// given diagonal from top left to bottom right are identical.
//
// Here is an example:
//
// 1 2 3 4 8
// 5 1 2 3 4
// 4 5 1 2 3
// 7 4 5 1 2
//
// Write a program to determine whether a given input is a Toeplitz matrix

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
)

// errRaggedMatrix is returned when the rows of the input have different lengths.
var errRaggedMatrix = errors.New("all rows must have the same length")

// IsToeplitz reports whether the matrix is Toeplitz.
//
// A diagonal from top-left to bottom-right is a chain of cells (r, c), (r + 1, c + 1), (r + 2, c + 2), ...,
// and all of its elements are equal exactly when every cell equals the one diagonally above and to its
// left. So it is enough to compare each cell (except those in the first row and first column, which have no
// such neighbour) with matrix[r-1][c-1]; equality is transitive along the chain.
//
// The function is generic (the Python version accepts any comparable values, e.g. strings).
//
// matrix is a slice of equally long rows. Empty matrices (no rows or empty rows) have no
// diagonals to disagree and count as Toeplitz. Rows of different lengths return an error,
// since it would not be a matrix.
//
// Time Complexity: O(rows * cols)
// Space Complexity: O(1)
func IsToeplitz[T comparable](matrix [][]T) (bool, error) {
	for _, row := range matrix {
		if len(row) != len(matrix[0]) {
			return false, errRaggedMatrix
		}
	}
	for r := 1; r < len(matrix); r++ {
		for c := 1; c < len(matrix[r]); c++ {
			if matrix[r][c] != matrix[r-1][c-1] {
				return false, nil
			}
		}
	}
	return true, nil
}

// IsToeplitzByDiagonals is an independent oracle: gather the values on each diagonal (r - c is
// constant along it) and check that each diagonal holds one value.
func IsToeplitzByDiagonals[T comparable](matrix [][]T) bool {
	diagonals := map[int]map[T]struct{}{}
	for r := range matrix {
		for c := range matrix[r] {
			set, ok := diagonals[r-c]
			if !ok {
				set = map[T]struct{}{}
				diagonals[r-c] = set
			}
			set[matrix[r][c]] = struct{}{}
		}
	}
	for _, values := range diagonals {
		if len(values) != 1 {
			return false
		}
	}
	return true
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

var caseNumber = 2

func checkCase[T comparable](name string, matrix [][]T, expected bool) {
	caseNumber++
	result, err := IsToeplitz(matrix)
	check(caseNumber, err == nil && result == expected && result == IsToeplitzByDiagonals(matrix),
		fmt.Sprintf("%s | Expected: %v, Got: %v", name, expected, result))
}

func main() {
	prompt := [][]int{
		{1, 2, 3, 4, 8},
		{5, 1, 2, 3, 4},
		{4, 5, 1, 2, 3},
		{7, 4, 5, 1, 2},
	}
	promptResult, _ := IsToeplitz(prompt)
	check(1, promptResult, "prompt example | Expected: true")

	broken := make([][]int, len(prompt))
	for r := range prompt {
		broken[r] = append([]int(nil), prompt[r]...)
	}
	broken[3][4] = 9
	brokenResult, _ := IsToeplitz(broken)
	check(2, !brokenResult, "one wrong element on the main diagonal run | Expected: false")

	checkCase("no rows", [][]int{}, true)
	checkCase("empty rows", [][]int{{}, {}}, true)
	checkCase("single cell", [][]int{{7}}, true)
	checkCase("single row", [][]int{{1, 2, 3}}, true)
	checkCase("single column", [][]int{{1}, {2}, {3}}, true)
	checkCase("constant matrix", [][]int{{4, 4}, {4, 4}, {4, 4}}, true)
	checkCase("identity-like", [][]int{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}}, true)
	checkCase("constant along anti-diagonals only", [][]int{{1, 2, 3}, {2, 3, 4}}, false)
	checkCase("corner mismatch", [][]int{{1, 2}, {3, 4}}, false)
	checkCase("different value only far down",
		[][]int{{1, 2, 3}, {4, 1, 2}, {5, 4, 1}, {6, 5, 9}}, false)
	checkCase("strings", [][]string{{"a", "b"}, {"c", "a"}}, true)

	number := caseNumber + 1
	if _, err := IsToeplitz([][]int{{1, 2}, {3}}); err == nil {
		check(number, false, "ragged rows | Expected: error")
	} else {
		check(number, true, "rows of different lengths return an error")
	}

	number++
	rng := rand.New(rand.NewSource(128))
	bad := 0
	positives := 0
	negatives := 0
	for round := 0; round < 2000; round++ {
		rows := rng.Intn(6)
		cols := rng.Intn(6)
		matrix := make([][]int, rows)
		for r := range matrix {
			matrix[r] = make([]int, cols)
		}
		if rng.Float64() < 0.5 {
			first := make([]int, rows+cols) // build a genuine Toeplitz matrix from its diagonals
			for i := range first {
				first[i] = rng.Intn(3)
			}
			for r := 0; r < rows; r++ {
				for c := 0; c < cols; c++ {
					matrix[r][c] = first[r-c+cols]
				}
			}
			if rows > 0 && cols > 0 && rng.Float64() < 0.5 {
				matrix[rng.Intn(rows)][rng.Intn(cols)] = rng.Intn(3) // sometimes damage one cell
			}
		} else {
			for r := 0; r < rows; r++ {
				for c := 0; c < cols; c++ {
					matrix[r][c] = rng.Intn(3)
				}
			}
		}
		result, _ := IsToeplitz(matrix)
		if result {
			positives++
		} else {
			negatives++
		}
		if result != IsToeplitzByDiagonals(matrix) {
			bad++
		}
	}
	ok := bad == 0 && positives > 200 && negatives > 200
	check(number, ok, fmt.Sprintf("2000 seeded random matrices (genuine, damaged and random) match the diagonal-grouping oracle (%d Toeplitz, %d not) | Bad: %d",
		positives, negatives, bad))

	if failures > 0 {
		os.Exit(1)
	}
}
