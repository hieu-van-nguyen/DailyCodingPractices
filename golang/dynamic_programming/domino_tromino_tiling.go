//go:build ignore

// This problem was asked by Wayfair.
//
// You are given a 2 x N board, and instructed to completely cover the board
// with the following shapes:
//
// Dominoes, or 2 x 1 rectangles.
// Trominoes, or L-shapes.
// For example, if N = 4, here is one possible configuration, where A is a
// domino, and B and C are trominoes.
//
// A B B C
// A B C C
// Given an integer N, determine in how many ways this task is possible.

package main

import (
	"errors"
	"fmt"
	"math/big"
	"os"
	"strings"
)

var errNegativeN = errors.New("n must not be negative")

// CountTilings returns the number of tilings of a 2 x n board as an exact big integer.
//
// Let f(n) be the number of ways to tile a 2 x n board (dominoes may lie flat or upright, trominoes may be
// turned any of four ways; the letters A, B, C in the prompt are only labels, so tilings that differ just in
// the naming are the same). Look at the leftmost column:
//   - an upright domino covers it: f(n - 1) ways for the rest;
//   - two flat dominoes cover the first two columns: f(n - 2);
//   - otherwise a tromino covers it. Its extra cell sticks into column 2, and the cell next to that extra
//     cell can only be filled by a flat domino sticking out further (or by a closing tromino). The forced shape
//     is: a tromino, then k >= 0 staggered flat dominoes, then a closing tromino, which fills a 2 x (k + 3)
//     block in exactly 2 ways (the mirror image), leaving f(n - 3 - k): 2 * (f(n-3) + ... + f(0)).
//
// So f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)). Subtracting that same formula written for n - 1
// collapses it to f(n) = 2 * f(n - 1) + f(n - 3), f(0) = 1, f(1) = 1, f(2) = 2, giving 1, 2, 5, 11, 24, 53,
// 117, ... for n = 1, 2, 3, ...; the prompt's board has f(4) = 11 tilings.
//
// n = 0 (an empty board) has exactly one tiling; negative n returns an error.
// Results are exact big integers.
//
// Time Complexity: O(n) big-integer additions
// Space Complexity: O(1) big integers
func CountTilings(n int) (*big.Int, error) {
	if n < 0 {
		return nil, errNegativeN
	}
	a := big.NewInt(1) // f(0)
	b := big.NewInt(1) // f(1)
	c := big.NewInt(2) // f(2)
	if n < 3 {
		switch n {
		case 0:
			return a, nil
		case 1:
			return b, nil
		}
		return c, nil
	}
	for i := 3; i <= n; i++ {
		next := new(big.Int).Lsh(c, 1)
		next.Add(next, a)
		a, b, c = b, c, next
	}
	return c, nil
}

// pieces lists each piece as {row, column} cells.
var pieces = [][][2]int{
	{{0, 0}, {1, 0}},         // upright domino
	{{0, 0}, {0, 1}},         // flat domino (one shape: the row it lies in is decided by the position)
	{{0, 0}, {0, 1}, {1, 0}}, // L-trominoes in all four turnings
	{{0, 0}, {0, 1}, {1, 1}},
	{{0, 0}, {1, 0}, {1, 1}},
	{{0, 1}, {1, 0}, {1, 1}},
}

// CountTilingsBySearch is an independent oracle: backtracking over the actual board. Take the first
// empty cell (scanning column by column, top before bottom) and try every piece in every position that
// covers exactly that cell as its first cell; count the ways to complete the board.
func CountTilingsBySearch(n int) int64 {
	filled := [2][]bool{make([]bool, n), make([]bool, n)}
	return search(&filled, n)
}

func search(filled *[2][]bool, n int) int64 {
	targetRow, targetCol := -1, -1
outer:
	for c := 0; c < n; c++ {
		for r := 0; r < 2; r++ {
			if !filled[r][c] {
				targetRow, targetCol = r, c
				break outer
			}
		}
	}
	if targetRow < 0 {
		return 1
	}
	var total int64
	for _, piece := range pieces {
		anchor := firstCell(piece)
		shiftRow := targetRow - anchor[0]
		shiftCol := targetCol - anchor[1]
		fits := true
		for _, cell := range piece {
			r := cell[0] + shiftRow
			c := cell[1] + shiftCol
			if r < 0 || r >= 2 || c < 0 || c >= n || filled[r][c] {
				fits = false
				break
			}
		}
		if !fits {
			continue
		}
		for _, cell := range piece {
			filled[cell[0]+shiftRow][cell[1]+shiftCol] = true
		}
		total += search(filled, n)
		for _, cell := range piece {
			filled[cell[0]+shiftRow][cell[1]+shiftCol] = false
		}
	}
	return total
}

// firstCell returns the cell with the smallest (column, row).
func firstCell(piece [][2]int) [2]int {
	best := piece[0]
	for _, cell := range piece {
		if cell[1] < best[1] || (cell[1] == best[1] && cell[0] < best[0]) {
			best = cell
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

// f is the test-side shorthand for CountTilings on a non-negative n.
func f(n int) *big.Int {
	result, _ := CountTilings(n)
	return result
}

func main() {
	result := f(4)
	check(1, result.Cmp(big.NewInt(11)) == 0, fmt.Sprintf("the prompt's 2 x 4 board | Expected: 11, Got: %s", result))

	firstTerms := []int64{1, 1, 2, 5, 11, 24, 53, 117}
	terms := make([]string, 0, 11)
	termsOk := true
	for n := 0; n <= 10; n++ {
		terms = append(terms, f(n).String())
		if n < len(firstTerms) && f(n).Cmp(big.NewInt(firstTerms[n])) != 0 {
			termsOk = false
		}
	}
	check(2, termsOk, fmt.Sprintf("the first terms 1, 1, 2, 5, 11, 24, 53, 117 | Got: [%s]", strings.Join(terms, ", ")))

	var bad strings.Builder
	for n := 0; n <= 8; n++ {
		if f(n).Cmp(big.NewInt(CountTilingsBySearch(n))) != 0 {
			fmt.Fprintf(&bad, "%d ", n)
		}
	}
	check(3, bad.Len() == 0, fmt.Sprintf("n = 0..8 equals exhaustive placement of every piece on the real board | Bad: %s", bad.String()))

	bad.Reset()
	for n := 3; n < 60; n++ {
		sum := new(big.Int)
		for k := 0; k <= n-3; k++ {
			sum.Add(sum, f(k))
		}
		expected := new(big.Int).Add(f(n-1), f(n-2))
		expected.Add(expected, sum.Lsh(sum, 1))
		if f(n).Cmp(expected) != 0 {
			fmt.Fprintf(&bad, "%d ", n)
		}
	}
	check(4, bad.Len() == 0, fmt.Sprintf("the closed recurrence agrees with f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)) up to n = 59 | Bad: %s", bad.String()))

	check(5, f(0).Cmp(big.NewInt(1)) == 0 && f(1).Cmp(big.NewInt(1)) == 0 && f(2).Cmp(big.NewInt(2)) == 0,
		"tiny boards: an empty board has one tiling, 2 x 1 one, 2 x 2 two (two upright, two flat)")

	value := f(1000)
	limit := new(big.Int).Exp(big.NewInt(10), big.NewInt(300), nil)
	recurrence := new(big.Int).Lsh(f(999), 1)
	recurrence.Add(recurrence, f(997))
	check(6, value.Cmp(limit) > 0 && value.Cmp(recurrence) == 0,
		fmt.Sprintf("n = 1000 is an exact %d-digit integer", len(value.String())))

	if _, err := CountTilings(-1); err == nil {
		check(7, false, "n = -1 | Expected: error")
	} else {
		check(7, true, "negative n returns an error")
	}

	if failures > 0 {
		os.Exit(1)
	}
}
