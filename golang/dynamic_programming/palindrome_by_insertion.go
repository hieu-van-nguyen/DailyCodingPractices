//go:build ignore

// This problem was asked by Quora.
//
// Given a string, find the palindrome that can be made by inserting the
// fewest number of characters as possible anywhere in the word. If there is
// more than one palindrome of minimum length that can be made, return the
// lexicographically earliest one (the first one alphabetically).
//
// For example, given the string "race", you should return "ecarace", since
// we can add three letters to it (which is the smallest amount to make a
// palindrome). There are seven other palindromes that can be made from
// "race" by adding three letters, but "ecarace" comes first alphabetically.
//
// As another example, given the string "google", you should return
// "elgoogle".
package main

import (
	"fmt"
	"os"
)

// ShortestPalindrome uses a recursive, memoized construction over the range
// [i, j] of the original string. When s[i] == s[j], they can anchor the outer
// pair of the palindrome directly, so recurse on the inner range. Otherwise
// one character must be inserted: either mirror s[i] onto the far end (solve
// the rest as s[i+1..j], then wrap in s[i] on both sides) or mirror s[j] onto
// the near end (solve s[i..j-1], wrap in s[j]). Both candidates keep every
// original character in its original order -- only a single new character is
// added at this level. Whichever candidate is shorter wins; ties are broken
// lexicographically.
//
// Time Complexity: O(n^2) states, each doing O(n) string concatenation
// -> O(n^3) worst case.
// Space Complexity: O(n^2) for the memo (plus O(n) strings per entry).
func ShortestPalindrome(s string) string {
	if s == "" {
		return ""
	}
	chars := []rune(s)
	return build(chars, 0, len(chars)-1, map[int]string{})
}

func build(s []rune, i, j int, memo map[int]string) string {
	if i > j {
		return ""
	}
	if i == j {
		return string(s[i])
	}
	key := i*len(s) + j
	if cached, ok := memo[key]; ok {
		return cached
	}

	var result string
	if s[i] == s[j] {
		result = string(s[i]) + build(s, i+1, j-1, memo) + string(s[j])
	} else {
		insertAfter := string(s[i]) + build(s, i+1, j, memo) + string(s[i])
		insertBefore := string(s[j]) + build(s, i, j-1, memo) + string(s[j])
		// Lengths are compared in runes; with ASCII input this equals the Java char count.
		la, lb := len([]rune(insertAfter)), len([]rune(insertBefore))
		switch {
		case la < lb:
			result = insertAfter
		case lb < la:
			result = insertBefore
		case insertAfter <= insertBefore:
			result = insertAfter
		default:
			result = insertBefore
		}
	}

	memo[key] = result
	return result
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
	testCases := [][2]string{
		{"race", "ecarace"},
		{"google", "elgoogle"},
		{"", ""},
		{"a", "a"},
		{"aa", "aa"},
		{"ab", "aba"},
	}

	for i, tc := range testCases {
		result := ShortestPalindrome(tc[0])
		check(i+1, result == tc[1],
			fmt.Sprintf("Input: '%s' | Expected: '%s', Got: '%s'", tc[0], tc[1], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
