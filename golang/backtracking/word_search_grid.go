//go:build ignore

// This problem was asked by Coursera.
//
// Given a 2D board of characters and a word, find if the word exists in
// the grid.
//
// The word can be constructed from letters of sequentially adjacent cell,
// where "adjacent" cells are those horizontally or vertically neighboring.
// The same letter cell may not be used more than once.
//
// For example, given the following board:
//
// [
//   ['A','B','C','E'],
//   ['S','F','C','S'],
//   ['A','D','E','E']
// ]
//
// Exists(board, "ABCCED") returns true, Exists(board, "SEE") returns true,
// Exists(board, "ABCB") returns false.
//
// (Unlike `WordSearchStraightLines`'s p63 -- which only allows
// straight left-to-right/top-to-bottom runs -- this version allows the
// path to turn in any of the 4 directions at each step, and explicitly
// forbids revisiting the same cell within one path.)

package main

import (
	"fmt"
	"os"
	"reflect"
	"slices"
	"strings"
)

var directions = [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}

// Exists runs a backtracking DFS from every starting cell: at each step, try extending the current path to
// each of the 4 neighboring cells that matches the next required letter and hasn't been used yet in this
// path. Mark a cell visited by temporarily overwriting it (and restore it on backtrack) rather than a
// separate visited set, which is O(1) extra space per step instead of O(path length). The board is therefore
// modified temporarily but is identical again when the function returns. An empty word is always found; an
// empty board never contains a non-empty word. The marker character is '#', so a word containing '#' is not
// supported. Characters are compared as runes (the board is [][]rune).
//
// Time Complexity: O(rows * cols * 4^L), where L is the word length
// Space Complexity: O(L) recursion depth
func Exists(board [][]rune, word string) bool {
	w := []rune(word)
	if len(w) == 0 {
		return true
	}
	if len(board) == 0 || len(board[0]) == 0 {
		return false
	}

	for r := range board {
		for c := range board[0] {
			if dfs(board, w, r, c, 0) {
				return true
			}
		}
	}
	return false
}

func dfs(board [][]rune, word []rune, r, c, index int) bool {
	if board[r][c] != word[index] {
		return false
	}
	if index == len(word)-1 {
		return true
	}

	original := board[r][c]
	board[r][c] = '#' // mark visited for this path

	found := false
	for _, d := range directions {
		nr := r + d[0]
		nc := c + d[1]
		if nr >= 0 && nr < len(board) && nc >= 0 && nc < len(board[0]) &&
			dfs(board, word, nr, nc, index+1) {
			found = true
			break
		}
	}

	board[r][c] = original // restore before returning
	return found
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

func copyOf(board [][]rune) [][]rune {
	cp := make([][]rune, len(board))
	for i := range board {
		cp[i] = slices.Clone(board[i])
	}
	return cp
}

// deepToString formats a board like Java's Arrays.deepToString: [[A, B], [C, D]].
func deepToString(board [][]rune) string {
	rows := make([]string, len(board))
	for i, row := range board {
		cells := make([]string, len(row))
		for j, ch := range row {
			cells[j] = string(ch)
		}
		rows[i] = "[" + strings.Join(cells, ", ") + "]"
	}
	return "[" + strings.Join(rows, ", ") + "]"
}

func main() {
	board := [][]rune{
		{'A', 'B', 'C', 'E'},
		{'S', 'F', 'C', 'S'},
		{'A', 'D', 'E', 'E'},
	}

	words := []string{"ABCCED", "SEE", "ABCB", "", "ABCESEEFS"}
	// "ABCB" would need to reuse the 'B' cell -- not allowed
	expected := []bool{true, true, false, true, false}
	for i := range words {
		result := Exists(copyOf(board), words[i])
		check(i+1, result == expected[i], fmt.Sprintf("word='%s' | Expected: %v, Got: %v", words[i], expected[i], result))
	}

	boardCopy2 := copyOf(board)
	Exists(boardCopy2, "ABCCED")
	check(6, reflect.DeepEqual(boardCopy2, board), "Board restored after search | Got: "+deepToString(boardCopy2))

	if failures > 0 {
		os.Exit(1)
	}
}
