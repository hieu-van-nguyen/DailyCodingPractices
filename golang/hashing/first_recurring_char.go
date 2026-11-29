//go:build ignore

// This problem was asked by Google.
//
// Given a string, return the first recurring character in it, or nil (ok=false) if
// there is no recurring character.
//
// For example, given the string "acbbac", return "b". Given the string
// "abcdef", return nil (ok=false)

package main

import (
	"fmt"
	"os"
)

// FirstRecurringChar returns the first recurring character and true, or "" and false if none recurs.
//
// "First recurring" means the character whose second occurrence comes earliest in the string, so
// "acbbac" gives "b" (its repeat at index 3 comes before the repeats of 'a' and 'c' at indices 4 and 5), even
// though 'a' appeared first overall. Scan left to right with a set of characters seen so far and return the
// first one already in it.
//
// Characters are Unicode code points (runes), so an emoji counts as one character. The result is
// a one-character string, or ok=false if there is no recurring character.
//
// Time Complexity: O(n)
// Space Complexity: O(k), where k is the number of distinct characters
func FirstRecurringChar(s string) (string, bool) {
	seen := map[rune]struct{}{}
	for _, r := range s {
		if _, dup := seen[r]; dup {
			return string(r), true
		}
		seen[r] = struct{}{}
	}
	return "", false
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
	type testCase struct {
		s        string
		expected string
		found    bool
	}
	testCases := []testCase{
		{"acbbac", "b", true},
		{"abcdef", "", false},
		{"", "", false},
		{"a", "", false},
		{"aa", "a", true},
		{"abcba", "b", true}, // 'b' repeats (idx 3) before 'a' does (idx 4)
		{"abab", "a", true},  // 'a' repeats at idx 2, 'b' at idx 3
		{"Aa", "", false},    // case-sensitive
		{"1231", "1", true},
		{"  ", " ", true},                             // whitespace counts as a character
		{"\U0001F600\U0001F601", "", false},           // two different emoji: no repeat
		{"\U0001F600x\U0001F600", "\U0001F600", true}, // the same emoji twice
	}

	for i, tc := range testCases {
		result, found := FirstRecurringChar(tc.s)
		ok := found == tc.found && result == tc.expected
		expected, got := "null", "null"
		if tc.found {
			expected = tc.expected
		}
		if found {
			got = result
		}
		check(i+1, ok, fmt.Sprintf("s=\"%s\" | Expected: %s, Got: %s", tc.s, expected, got))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
