//go:build ignore

// This problem was asked by Google.
//
// The edit distance between two strings refers to the minimum number of
// character insertions, deletions, and substitutions required to change one
// string to the other. For example, the edit distance between "kitten" and
// "sitting" is three: substitute the "k" for "s", substitute the "e" for
// "i", and append a "g".
//
// Given two strings, compute the edit distance between them.

package main

import (
	"fmt"
	"os"
)

// EditDistance returns the minimum number of insertions, deletions and substitutions turning a into b.
//
// Bottom-up DP where dp[i][j] is the edit distance between a[:i] and b[:j]. Matching characters cost nothing
// (diagonal carry-over); otherwise the cheapest of substitute/delete/insert plus one. Only two rows are kept
// at a time since each row only depends on the row above it. Strings are compared rune by rune (Unicode
// code points; Java compared UTF-16 code units, which only differs for characters outside the BMP).
//
// Time Complexity: O(len(a) * len(b))
// Space Complexity: O(len(b))
func EditDistance(a, b string) int {
	if a == b {
		return 0
	}

	ra, rb := []rune(a), []rune(b)
	prev := make([]int, len(rb)+1)
	for j := range prev {
		prev[j] = j
	}

	for i := 1; i <= len(ra); i++ {
		curr := make([]int, len(rb)+1)
		curr[0] = i
		for j := 1; j <= len(rb); j++ {
			if ra[i-1] == rb[j-1] {
				curr[j] = prev[j-1]
			} else {
				curr[j] = 1 + min(prev[j-1], prev[j], curr[j-1])
			}
		}
		prev = curr
	}

	return prev[len(rb)]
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
	pairs := [][2]string{
		{"kitten", "sitting"},
		{"", ""},
		{"", "abc"},
		{"abc", ""},
		{"abc", "abc"},
		{"horse", "ros"},
		{"intention", "execution"},
	}
	expected := []int{3, 0, 3, 3, 0, 3, 5}
	for i := range pairs {
		result := EditDistance(pairs[i][0], pairs[i][1])
		check(i+1, result == expected[i], fmt.Sprintf("a='%s', b='%s' | Expected: %d, Got: %d",
			pairs[i][0], pairs[i][1], expected[i], result))
	}

	number := len(pairs) + 1
	check(number, EditDistance("sunday", "saturday") == EditDistance("saturday", "sunday") &&
		EditDistance("sunday", "saturday") == 3,
		"the distance is symmetric (sunday <-> saturday = 3)")

	if failures > 0 {
		os.Exit(1)
	}
}
