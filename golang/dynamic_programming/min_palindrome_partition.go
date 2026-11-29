//go:build ignore

// This problem was asked by Google.
//
// Given a string, split it into as few strings as possible such that each
// string is a palindrome.
//
// For example, given the input string racecarannakayak, return
// ["racecar", "anna", "kayak"].
//
// Given the input string abc, return ["a", "b", "c"]

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// MinPalindromePartition is a two-stage DP.
//
//  1. isPal[j][i] says whether s[j..i) is a palindrome, filled from the inside out: s[j..i) is one when its
//     end characters match and its interior s[j+1..i-1) is one (or has length <= 1).
//  2. best[i] = fewest pieces for the prefix s[0..i), taken over every split point j with s[j..i) a
//     palindrome: best[i] = best[j] + 1. previous[i] remembers the chosen j so the pieces can be rebuilt
//     by walking back from the end.
//
// Ties are broken toward the earliest split point j (a longer last piece), so the result is deterministic;
// the number of pieces is always minimal. An empty string gives an empty slice.
//
// Time Complexity: O(n^2)
// Space Complexity: O(n^2) for the palindrome table
func MinPalindromePartition(str string) []string {
	s := []rune(str)
	n := len(s)
	if n == 0 {
		return []string{}
	}

	isPal := make([][]bool, n+1)
	for i := range isPal {
		isPal[i] = make([]bool, n+1)
		isPal[i][i] = true // empty slice
	}
	for length := 1; length <= n; length++ {
		for j := 0; j+length <= n; j++ {
			i := j + length
			if length == 1 {
				isPal[j][i] = true
			} else {
				isPal[j][i] = s[j] == s[i-1] && isPal[j+1][i-1]
			}
		}
	}

	best := make([]int, n+1) // n + 1 = "not reached yet" (n pieces is a real answer, e.g. "abc")
	for i := range best {
		best[i] = n + 1
	}
	best[0] = 0
	previous := make([]int, n+1)
	for i := 1; i <= n; i++ {
		for j := 0; j < i; j++ {
			if isPal[j][i] && best[j]+1 < best[i] {
				best[i] = best[j] + 1
				previous[i] = j
			}
		}
	}

	pieces := []string{}
	for i := n; i > 0; i = previous[i] {
		pieces = append(pieces, string(s[previous[i]:i]))
	}
	slices.Reverse(pieces)
	return pieces
}

// MinPiecesBruteForce is an independent oracle: exhaustively try every first palindrome piece.
func MinPiecesBruteForce(s string) int {
	if s == "" {
		return 0
	}
	best := math.MaxInt32
	for k := 1; k <= len(s); k++ {
		if isPalindrome(s[:k]) {
			best = min(best, 1+MinPiecesBruteForce(s[k:]))
		}
	}
	return best
}

func isPalindrome(text string) bool {
	r := []rune(text)
	reversed := slices.Clone(r)
	slices.Reverse(reversed)
	return slices.Equal(r, reversed)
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

func valid(s string, pieces []string) bool {
	if strings.Join(pieces, "") != s {
		return false
	}
	for _, piece := range pieces {
		if piece == "" || !isPalindrome(piece) {
			return false
		}
	}
	return true
}

func main() {
	result := MinPalindromePartition("racecarannakayak")
	check(1, slices.Equal(result, []string{"racecar", "anna", "kayak"}),
		fmt.Sprintf("prompt example | Expected: [racecar anna kayak], Got: %v", result))

	result = MinPalindromePartition("abc")
	check(2, slices.Equal(result, []string{"a", "b", "c"}),
		fmt.Sprintf("no palindromes longer than 1 | Expected: [a b c], Got: %v", result))

	check(3, len(MinPalindromePartition("")) == 0, "empty string")
	check(4, slices.Equal(MinPalindromePartition("a"), []string{"a"}), "single character")

	result = MinPalindromePartition("level")
	check(5, slices.Equal(result, []string{"level"}), fmt.Sprintf("whole string is a palindrome | Got: %v", result))

	result = MinPalindromePartition("aab")
	check(6, slices.Equal(result, []string{"aa", "b"}), fmt.Sprintf("Expected: [aa b], Got: %v", result))

	s := "abacdc" // "aba" + "cdc" = 2
	result = MinPalindromePartition(s)
	check(7, valid(s, result) && len(result) == 2, fmt.Sprintf("two palindromes | Got: %v", result))

	s = "abbaabc" // minimality is verified by the oracle
	result = MinPalindromePartition(s)
	ok := valid(s, result) && len(result) == MinPiecesBruteForce(s)
	check(8, ok, fmt.Sprintf("\"%s\" is minimal and valid | Got: %v", s, result))

	rng := rand.New(rand.NewSource(8))
	alphabet := "abc"
	var bad []string
	for round := 0; round < 500; round++ {
		var sb strings.Builder
		for i := rng.Intn(12); i > 0; i-- {
			sb.WriteByte(alphabet[rng.Intn(len(alphabet))])
		}
		s = sb.String()
		pieces := MinPalindromePartition(s)
		if !valid(s, pieces) || len(pieces) != MinPiecesBruteForce(s) {
			bad = append(bad, fmt.Sprintf("%s -> %v", s, pieces))
		}
	}
	check(9, len(bad) == 0, fmt.Sprintf("500 seeded random strings: valid pieces and minimal count match the oracle | Bad: %v",
		bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
