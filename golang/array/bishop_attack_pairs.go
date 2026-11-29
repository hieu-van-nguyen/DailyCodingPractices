//go:build ignore

// This problem was asked by Google.
//
// On our special chessboard, two bishops attack each other if they share
// the same diagonal. This includes bishops that have another bishop
// located between them, i.e. bishops can attack through pieces.
//
// You are given N bishops, represented as (row, column) tuples on a M by
// M chessboard. Write a function to count the number of pairs of bishops
// that attack each other. The ordering of the pair doesn't matter: (1, 2)
// is considered the same as (2, 1).
//
// For example, given M = 5 and the list of bishops:
//
// (0, 0)
// (1, 2)
// (2, 2)
// (4, 0)
//
// The board would look like this:
//
// [b 0 0 0 0]
// [0 0 b 0 0]
// [0 0 b 0 0]
// [0 0 0 0 0]
// [b 0 0 0 0]
//
// You should return 2, since bishops 1 and 3 attack each other, as well as
// bishops 3 and 4.

package main

import (
	"fmt"
	"os"
)

// CountAttackingPairs counts the pairs of bishops that share a diagonal. Each bishop is a {row, col} slice.
//
// Every square on one diagonal (top-left to bottom-right direction) shares the same value of
// (row - col); every square on the other diagonal direction shares the same value of (row + col).
// Group bishops by each of those two keys; any two bishops sharing a group attack each other. Within a
// group of size k, the number of pairs is k choose 2 = k * (k - 1) / 2.
//
// Time Complexity: O(n), where n is the number of bishops
// Space Complexity: O(n), for the diagonal group counts
func CountAttackingPairs(bishops [][]int) int64 {
	diag1Counts := map[int]int{} // row - col
	diag2Counts := map[int]int{} // row + col

	for _, bishop := range bishops {
		diag1Counts[bishop[0]-bishop[1]]++
		diag2Counts[bishop[0]+bishop[1]]++
	}

	var total int64
	for _, count := range diag1Counts {
		total += pairs(int64(count))
	}
	for _, count := range diag2Counts {
		total += pairs(int64(count))
	}
	return total
}

func pairs(count int64) int64 {
	return count * (count - 1) / 2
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
	bishops := [][]int{{0, 0}, {1, 2}, {2, 2}, {4, 0}}
	result1 := CountAttackingPairs(bishops)
	check(1, result1 == 2, fmt.Sprintf("Prompt example | Expected: 2, Got: %d", result1))

	noPairs := [][]int{{0, 0}, {0, 3}, {3, 1}}
	result2 := CountAttackingPairs(noPairs)
	check(2, result2 == 0, fmt.Sprintf("No shared diagonals | Expected: 0, Got: %d", result2))

	sameDiag := [][]int{{0, 0}, {1, 1}, {2, 2}, {3, 3}}
	result3 := CountAttackingPairs(sameDiag)
	check(3, result3 == 6, fmt.Sprintf("4 bishops on one diagonal | Expected: 6, Got: %d", result3))

	check(4, CountAttackingPairs([][]int{{0, 0}}) == 0, "Single bishop | Expected: 0")
	check(5, CountAttackingPairs([][]int{}) == 0, "No bishops | Expected: 0")

	if failures > 0 {
		os.Exit(1)
	}
}
