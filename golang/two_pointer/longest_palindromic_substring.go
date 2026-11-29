//go:build ignore

// This problem was asked by Amazon.
//
// Given a string, find the longest palindromic contiguous substring. If
// there are more than one with the maximum length, return any one.
//
// For example, the longest palindromic substring of "aabcdcb" is "bcdcb".
// The longest palindromic substring of "bananas" is "anana".

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// LongestPalindromicSubstring uses expand around center: every palindrome has either a single character
// center (odd length) or a gap between two characters as its center (even length). Trying both kinds of
// center for every position and growing outward with two pointers while characters match finds the longest
// palindrome without the O(n^2) space a full DP table would need. An empty string gives "". Characters are
// compared as runes (Java compared UTF-16 chars; identical for BMP text).
//
// Time Complexity: O(n^2)
// Space Complexity: O(1) (excluding the returned substring)
func LongestPalindromicSubstring(s string) string {
	runes := []rune(s)
	if len(runes) == 0 {
		return ""
	}

	start := 0
	end := 0

	for i := range runes {
		oddL, oddR := expand(runes, i, i)
		if oddR-oddL > end-start {
			start, end = oddL, oddR
		}

		evenL, evenR := expand(runes, i, i+1)
		if evenR-evenL > end-start {
			start, end = evenL, evenR
		}
	}

	return string(runes[start : end+1])
}

// expand grows outward from (left, right) while the characters match; returns the last valid bounds.
func expand(s []rune, left, right int) (int, int) {
	for left >= 0 && right < len(s) && s[left] == s[right] {
		left--
		right++
	}
	return left + 1, right - 1
}

// LongestPalindromeLengthBruteForce is an independent oracle: length of the longest palindromic substring by
// checking every substring.
func LongestPalindromeLengthBruteForce(s string) int {
	runes := []rune(s)
	best := 0
	for i := 0; i < len(runes); i++ {
		for j := i; j < len(runes); j++ {
			if j-i+1 > best && isPalindrome(string(runes[i:j+1])) {
				best = j - i + 1
			}
		}
	}
	return best
}

func isPalindrome(s string) bool {
	runes := []rune(s)
	for i, j := 0, len(runes)-1; i < j; i, j = i+1, j-1 {
		if runes[i] != runes[j] {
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

func main() {
	cases := [][2]string{
		{"aabcdcb", "bcdcb"},
		{"bananas", "anana"},
		{"", ""},
		{"a", "a"},
		{"aa", "aa"},
		{"ab", "a"}, // any single character is a valid longest palindrome
		{"racecar", "racecar"},
	}

	number := 0
	for _, c := range cases {
		number++
		s := c[0]
		expectedOneOption := c[1]
		result := LongestPalindromicSubstring(s)
		ok := isPalindrome(result) && len([]rune(result)) == len([]rune(expectedOneOption)) &&
			strings.Contains(s, result)
		check(number, ok, fmt.Sprintf("Input: \"%s\" | Got: \"%s\" (len %d, expected len %d)", s, result,
			len([]rune(result)), len([]rune(expectedOneOption))))
	}

	// Extra (Java): random strings over a tiny alphabet against the every-substring oracle. Java also checked
	// that null gives ""; Go strings cannot be null, so the empty string stands in for it.
	number++
	rng := rand.New(rand.NewSource(5))
	bad := 0
	for round := 0; round < 500; round++ {
		var sb strings.Builder
		length := rng.Intn(20)
		for i := 0; i < length; i++ {
			sb.WriteByte("abc"[rng.Intn(3)])
		}
		s := sb.String()
		result := LongestPalindromicSubstring(s)
		if !isPalindrome(result) || !strings.Contains(s, result) ||
			len([]rune(result)) != LongestPalindromeLengthBruteForce(s) {
			bad++
		}
	}
	check(number, bad == 0 && LongestPalindromicSubstring("") == "",
		fmt.Sprintf("500 seeded random strings match the every-substring oracle; the empty string gives \"\" | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
