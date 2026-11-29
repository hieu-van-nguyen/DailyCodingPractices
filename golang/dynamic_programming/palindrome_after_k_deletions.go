//go:build ignore

// This problem was asked by Google.
//
// Given a string which we can delete at most k, return whether you can
// make a palindrome.
//
// For example, given 'waterrfetawx' and a k of 2, you could delete f and x
// to get 'waterretaw'
package main

import (
	"fmt"
	"os"
	"slices"
)

// CanMakePalindrome reports whether s can become a palindrome by deleting at
// most k characters. The fewest deletions that turn s into a palindrome is
// len(s) - LPS(s), where LPS is the length of the longest palindromic
// SUBSEQUENCE (keep that subsequence, delete everything else). LPS(s) equals
// the longest common subsequence of s and its reverse, computed here with a
// single rolling DP row. Characters are compared as runes (code points; Java
// compared UTF-16 units, which only differs for non-BMP text).
//
// Time Complexity: O(n^2)
// Space Complexity: O(n)
func CanMakePalindrome(s string, k int) bool {
	chars := []rune(s)
	n := len(chars)
	reversed := slices.Clone(chars)
	slices.Reverse(reversed)

	previous := make([]int, n+1)
	for i := 1; i <= n; i++ {
		current := make([]int, n+1)
		for j := 1; j <= n; j++ {
			if chars[i-1] == reversed[j-1] {
				current[j] = previous[j-1] + 1
			} else {
				current[j] = max(previous[j], current[j-1])
			}
		}
		previous = current
	}

	lps := previous[n]
	return n-lps <= k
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
	testCases := []struct {
		s        string
		k        int
		expected bool
	}{
		{"waterrfetawx", 2, true},
		{"waterrfetawx", 1, false}, // needs both the f and the x removed
		{"abc", 2, true},
		{"abc", 1, false},
		{"", 0, true},
		{"racecar", 0, true}, // already a palindrome
		{"ab", 0, false},
		{"abcdeca", 2, true}, // keep "acdca"
		{"abcdeca", 1, false},
	}

	for i, tc := range testCases {
		result := CanMakePalindrome(tc.s, tc.k)
		check(i+1, result == tc.expected,
			fmt.Sprintf("s='%s', k=%d | Expected: %v, Got: %v", tc.s, tc.k, tc.expected, result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
