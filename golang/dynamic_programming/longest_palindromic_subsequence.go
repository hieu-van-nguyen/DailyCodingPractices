//go:build ignore

// This problem was asked by Google.
//
// Given a string, return the length of the longest palindromic subsequence in the string.
//
// For example, given the following string:
//
// MAPTPTMTPA
// Return 7, since the longest palindromic subsequence in the string is APTMTPA. Recall that a subsequence of a string does not have to be contiguous!
//
// Your algorithm should run in O(n^2) time and space.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// buildTable fills the interval table: best[i][j] is the longest palindromic subsequence length of s[i..j] (inclusive).
func buildTable(s []rune) [][]int {
	n := len(s)
	best := make([][]int, n)
	for i := range best {
		best[i] = make([]int, n)
	}
	for i := n - 1; i >= 0; i-- {
		best[i][i] = 1
		for j := i + 1; j < n; j++ {
			if s[i] == s[j] {
				inner := 0
				if i+1 <= j-1 {
					inner = best[i+1][j-1]
				}
				best[i][j] = 2 + inner
			} else {
				best[i][j] = max(best[i+1][j], best[i][j-1])
			}
		}
	}
	return best
}

// LongestPalindromicSubsequence uses interval DP. best[i][j] is the length of the longest palindromic subsequence
// of s[i..j] (inclusive):
//   - i == j: 1 (a single character);
//   - s[i] == s[j]: 2 + best[i+1][j-1] (both ends can wrap the best palindrome of the inside);
//   - otherwise: max(best[i+1][j], best[i][j-1]) (drop one end).
//
// An empty inside counts as 0. Rows are filled from the bottom (i going down from n-1) so the cells needed
// are always ready; the answer is best[0][n-1]. An empty string gives 0. The string is compared by code points
// (runes).
//
// Time Complexity: O(n^2)
// Space Complexity: O(n^2)
func LongestPalindromicSubsequence(str string) int {
	s := []rune(str)
	n := len(s)
	if n == 0 {
		return 0
	}
	return buildTable(s)[0][n-1]
}

// PalindromicSubsequence runs the same DP, then walks the table from the outer corner to recover one longest
// palindromic subsequence itself.
func PalindromicSubsequence(str string) string {
	s := []rune(str)
	n := len(s)
	if n == 0 {
		return ""
	}
	best := buildTable(s)
	var left, right []rune
	i, j := 0, n-1
	for i <= j {
		if i == j {
			left = append(left, s[i])
			break
		}
		if s[i] == s[j] {
			left = append(left, s[i])
			right = append(right, s[j])
			i++
			j--
		} else if best[i+1][j] >= best[i][j-1] {
			i++
		} else {
			j--
		}
	}
	slices.Reverse(right)
	return string(append(left, right...))
}

// LongestPalindromicSubsequenceByLcs is an independent oracle: a longest palindromic subsequence is a longest
// common subsequence of s and its reverse.
func LongestPalindromicSubsequenceByLcs(str string) int {
	s := []rune(str)
	reverse := slices.Clone(s)
	slices.Reverse(reverse)
	previous := make([]int, len(s)+1)
	for a := 0; a < len(s); a++ {
		current := make([]int, len(s)+1)
		for j := 1; j <= len(reverse); j++ {
			if s[a] == reverse[j-1] {
				current[j] = previous[j-1] + 1
			} else {
				current[j] = max(previous[j], current[j-1])
			}
		}
		previous = current
	}
	return previous[len(s)]
}

// LongestPalindromicSubsequenceByBruteForce is a second oracle for short strings (at most 30 characters): test
// every subsequence.
func LongestPalindromicSubsequenceByBruteForce(str string) (int, error) {
	s := []rune(str)
	if len(s) > 30 {
		return 0, fmt.Errorf("brute force is only meant for short strings")
	}
	best := 0
	for mask := 0; mask < (1 << len(s)); mask++ {
		var piece []rune
		for i := 0; i < len(s); i++ {
			if (mask>>i)&1 == 1 {
				piece = append(piece, s[i])
			}
		}
		if isPalindrome(string(piece)) {
			best = max(best, len(piece))
		}
	}
	return best, nil
}

func isPalindrome(text string) bool {
	t := []rune(text)
	for i, j := 0, len(t)-1; i < j; i, j = i+1, j-1 {
		if t[i] != t[j] {
			return false
		}
	}
	return true
}

func isSubsequence(candidate, str string) bool {
	c := []rune(candidate)
	s := []rune(str)
	pos := 0
	for i := 0; i < len(s) && pos < len(c); i++ {
		if s[i] == c[pos] {
			pos++
		}
	}
	return pos == len(c)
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

func randomString(rng *rand.Rand, alphabet string, length int) string {
	sb := make([]byte, 0, length)
	for i := 0; i < length; i++ {
		sb = append(sb, alphabet[rng.Intn(len(alphabet))])
	}
	return string(sb)
}

func main() {
	result := LongestPalindromicSubsequence("MAPTPTMTPA")
	check(1, result == 7, fmt.Sprintf("prompt example | Expected: 7, Got: %d", result))

	palindrome := PalindromicSubsequence("MAPTPTMTPA")
	check(2, len(palindrome) == 7 && isPalindrome(palindrome) && isSubsequence(palindrome, "MAPTPTMTPA"),
		fmt.Sprintf("a 7-letter palindromic subsequence is recovered (the prompt shows APTMTPA) | Got: %s", palindrome))

	texts := []string{"", "a", "ab", "aa", "aba", "abcba", "abcd", "bbbab", "cbbd", "character", "agbdba", "aaaa"}
	expecteds := []int{0, 1, 1, 2, 3, 5, 1, 4, 2, 5, 5, 4}
	testNumber := 2
	for i := range texts {
		testNumber++
		result = LongestPalindromicSubsequence(texts[i])
		check(testNumber, result == expecteds[i] && expecteds[i] == LongestPalindromicSubsequenceByLcs(texts[i]),
			fmt.Sprintf("\"%s\" | Expected: %d, Got: %d", texts[i], expecteds[i], result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(196))
	var bad []string
	for round := 0; round < 1500; round++ {
		text := randomString(rng, "abcd", rng.Intn(13))
		length := LongestPalindromicSubsequence(text)
		built := PalindromicSubsequence(text)
		brute, _ := LongestPalindromicSubsequenceByBruteForce(text)
		if length != brute || length != LongestPalindromicSubsequenceByLcs(text) ||
			len([]rune(built)) != length || !isPalindrome(built) || !isSubsequence(built, text) {
			bad = append(bad, text)
		}
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("1500 seeded random strings: the length equals brute force and the "+
		"LCS-with-reverse method, and the recovered string is a real palindromic subsequence of that length | Bad: %v",
		bad[:min(3, len(bad))]))

	testNumber++
	text := randomString(rng, "abc", 1500)
	check(testNumber, LongestPalindromicSubsequence(text) == LongestPalindromicSubsequenceByLcs(text),
		"a 1500-character string (2.25 million table cells) agrees with the LCS method")

	if failures > 0 {
		os.Exit(1)
	}
}
