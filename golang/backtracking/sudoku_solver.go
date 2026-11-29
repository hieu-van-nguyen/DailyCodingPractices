//go:build ignore

// This problem was asked by Dropbox.
//
// Sudoku is a puzzle where you're given a partially-filled 9 by 9 grid with
// digits. The objective is to fill the grid with the constraint that every
// row, column, and box (3 by 3 subgrid) must contain all of the digits
// from 1 to 9.
//
// Implement an efficient sudoku solver.

package main

import (
	"fmt"
	"os"
	"reflect"
	"slices"
)

// IsValidPlacement reports whether placing digit at (row, col) does not clash with its row, column, or 3x3 box.
func IsValidPlacement(board [][]int, row, col, digit int) bool {
	for i := 0; i < 9; i++ {
		if board[row][i] == digit || board[i][col] == digit {
			return false
		}
	}

	boxRow := 3 * (row / 3)
	boxCol := 3 * (col / 3)
	for r := boxRow; r < boxRow+3; r++ {
		for c := boxCol; c < boxCol+3; c++ {
			if board[r][c] == digit {
				return false
			}
		}
	}

	return true
}

// SolveSudoku uses backtracking: find the next empty cell (0), try each digit 1-9 that doesn't violate the
// row/column/box constraint, recurse, and undo on failure. Mutates board in place and returns true if a full
// solution was found, false if the puzzle is unsolvable (the board is then back to its original contents).
//
// Time Complexity: O(9^m) worst case, where m is the number of empty cells (pruned heavily in practice
// by the constraint check)
// Space Complexity: O(m) recursion depth
func SolveSudoku(board [][]int) bool {
	for row := 0; row < 9; row++ {
		for col := 0; col < 9; col++ {
			if board[row][col] == 0 {
				for digit := 1; digit <= 9; digit++ {
					if IsValidPlacement(board, row, col, digit) {
						board[row][col] = digit
						if SolveSudoku(board) {
							return true
						}
						board[row][col] = 0
					}
				}
				return false
			}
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

var oneToNine = []int{1, 2, 3, 4, 5, 6, 7, 8, 9}

func isOneToNine(values []int) bool {
	sorted := slices.Clone(values)
	slices.Sort(sorted)
	return slices.Equal(sorted, oneToNine)
}

func rowsValid(board [][]int) bool {
	for _, row := range board {
		if !isOneToNine(row) {
			return false
		}
	}
	return true
}

func colsValid(board [][]int) bool {
	for col := 0; col < 9; col++ {
		column := make([]int, 9)
		for row := 0; row < 9; row++ {
			column[row] = board[row][col]
		}
		if !isOneToNine(column) {
			return false
		}
	}
	return true
}

func boxesValid(board [][]int) bool {
	for boxRow := 0; boxRow < 9; boxRow += 3 {
		for boxCol := 0; boxCol < 9; boxCol += 3 {
			box := make([]int, 0, 9)
			for r := boxRow; r < boxRow+3; r++ {
				for c := boxCol; c < boxCol+3; c++ {
					box = append(box, board[r][c])
				}
			}
			if !isOneToNine(box) {
				return false
			}
		}
	}
	return true
}

func copyOf(board [][]int) [][]int {
	cp := make([][]int, len(board))
	for i := range board {
		cp[i] = slices.Clone(board[i])
	}
	return cp
}

func main() {
	puzzle := [][]int{
		{5, 3, 0, 0, 7, 0, 0, 0, 0},
		{6, 0, 0, 1, 9, 5, 0, 0, 0},
		{0, 9, 8, 0, 0, 0, 0, 6, 0},
		{8, 0, 0, 0, 6, 0, 0, 0, 3},
		{4, 0, 0, 8, 0, 3, 0, 0, 1},
		{7, 0, 0, 0, 2, 0, 0, 0, 6},
		{0, 6, 0, 0, 0, 0, 2, 8, 0},
		{0, 0, 0, 4, 1, 9, 0, 0, 5},
		{0, 0, 0, 0, 8, 0, 0, 7, 9},
	}
	board := copyOf(puzzle)
	solved := SolveSudoku(board)
	valid := solved && rowsValid(board) && colsValid(board) && boxesValid(board)
	check(1, valid, "Solvable puzzle | SolveSudoku returned true and all rows/cols/boxes contain 1-9")

	givensPreserved := true
	for r := 0; r < 9; r++ {
		for c := 0; c < 9; c++ {
			givensPreserved = givensPreserved && (puzzle[r][c] == 0 || puzzle[r][c] == board[r][c])
		}
	}
	check(2, givensPreserved, "Original givens preserved in solved board")

	complete := [][]int{
		{5, 3, 4, 6, 7, 8, 9, 1, 2},
		{6, 7, 2, 1, 9, 5, 3, 4, 8},
		{1, 9, 8, 3, 4, 2, 5, 6, 7},
		{8, 5, 9, 7, 6, 1, 4, 2, 3},
		{4, 2, 6, 8, 5, 3, 7, 9, 1},
		{7, 1, 3, 9, 2, 4, 8, 5, 6},
		{9, 6, 1, 5, 3, 7, 2, 8, 4},
		{2, 8, 7, 4, 1, 9, 6, 3, 5},
		{3, 4, 5, 2, 8, 6, 1, 7, 9},
	}
	completeCopy := copyOf(complete)
	result3 := SolveSudoku(completeCopy)
	check(3, result3 && reflect.DeepEqual(completeCopy, complete),
		fmt.Sprintf("Already-complete valid board | Expected: true unchanged, Got: %v", result3))

	unsolvable := copyOf(puzzle)
	unsolvable[0][1] = 5 // row 0 already has a 5 at column 0 -> contradiction
	result4 := SolveSudoku(unsolvable)
	check(4, !result4, fmt.Sprintf("Unsolvable puzzle | Expected: false, Got: %v", result4))

	if failures > 0 {
		os.Exit(1)
	}
}
