//go:build ignore

// This problem was asked by Facebook.
//
// Implement regular expression matching with the following special
// characters:
//
// - `.` (period) which matches any single character
// - `*` (asterisk) which matches zero or more of the preceding element
//
// That is, implement a function that takes in a string and a valid regular
// expression and returns whether or not the string matches the regular
// expression.
//
// For example, given the regular expression "ra." and the string "ray",
// your function should return true. The same regular expression on the
// string "raymond" should return false.
//
// Given the regular expression ".*at" and the string "chat", your function
// should return true. The same regular expression on the string "chats"
// should return false.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"regexp"
	"strings"
)

// IsMatch is a recursive matcher with memoization on (textIndex, patternIndex), matching a full-string regexp
// match (the whole string must be consumed, for patterns using only literals, '.' and '*') without using the
// regex library. At each pair of indices: if the next pattern token is followed by '*', we either skip it
// entirely (zero occurrences) or, if the current text character matches, consume one character of text and stay
// on the same pattern token (one-or-more occurrences). Otherwise we require a direct match and advance both
// indices by one. Strings are treated as ASCII bytes.
//
// Recursion depth is at most about len(text) + len(pattern).
//
// Time Complexity: O(len(text) * len(pattern)) thanks to memoization.
// Space Complexity: O(len(text) * len(pattern)) for the memo.
func IsMatch(text, pattern string) bool {
	// memo values: 0 = unknown, 1 = false, 2 = true
	memo := make([][]uint8, len(text)+1)
	for i := range memo {
		memo[i] = make([]uint8, len(pattern)+1)
	}
	return match(text, pattern, 0, 0, memo)
}

func matchesChar(text, pattern string, i, j int) bool {
	return i < len(text) && (pattern[j] == text[i] || pattern[j] == '.')
}

func match(text, pattern string, i, j int, memo [][]uint8) bool {
	if memo[i][j] != 0 {
		return memo[i][j] == 2
	}
	var result bool
	if j == len(pattern) {
		result = i == len(text)
	} else if j+1 < len(pattern) && pattern[j+1] == '*' {
		result = match(text, pattern, i, j+2, memo) ||
			(matchesChar(text, pattern, i, j) && match(text, pattern, i+1, j, memo))
	} else {
		result = matchesChar(text, pattern, i, j) && match(text, pattern, i+1, j+1, memo)
	}
	if result {
		memo[i][j] = 2
	} else {
		memo[i][j] = 1
	}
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
	texts := []string{"ray", "raymond", "chat", "chats", "", "", "aaa", "aab", "mississippi", "ab"}
	patterns := []string{"ra.", "ra.", ".*at", ".*at", "", "a*", "a*", "c*a*b", "mis*is*p*.", ".*"}
	expected := []bool{true, false, true, false, true, true, true, true, false, true}
	number := 0
	for i := range texts {
		number++
		result := IsMatch(texts[i], patterns[i])
		check(number, result == expected[i], fmt.Sprintf("text=\"%s\", pattern=\"%s\" | Expected: %t, Got: %t",
			texts[i], patterns[i], expected[i], result))
	}

	// Extra: independent oracle, regexp full match on random valid patterns (literals, '.', 'x*').
	number++
	rng := rand.New(rand.NewSource(77))
	tokens := []byte{'a', 'b', 'c', '.'}
	bad := 0
	matched := 0
	firstBad := ""
	for round := 0; round < 3000; round++ {
		var pattern strings.Builder
		tokenCount := rng.Intn(6)
		for t := 0; t < tokenCount; t++ {
			pattern.WriteByte(tokens[rng.Intn(len(tokens))])
			if rng.Intn(3) == 0 {
				pattern.WriteByte('*')
			}
		}
		var text strings.Builder
		length := rng.Intn(8)
		for t := 0; t < length; t++ {
			text.WriteByte(byte('a' + rng.Intn(3)))
		}
		mine := IsMatch(text.String(), pattern.String())
		oracle := regexp.MustCompile("^(?:" + pattern.String() + ")$").MatchString(text.String())
		if oracle {
			matched++
		}
		if mine != oracle {
			bad++
			if firstBad == "" {
				firstBad = fmt.Sprintf("text=%s, pattern=%s", text.String(), pattern.String())
			}
		}
	}
	extra := ""
	if firstBad != "" {
		extra = " e.g. " + firstBad
	}
	check(number, bad == 0 && matched > 300, fmt.Sprintf("3000 seeded random texts/patterns match regexp full "+
		"matching (%d matches) | Bad: %d%s", matched, bad, extra))

	// Extra: the memo keeps pathological patterns polynomial.
	number++
	longText := strings.Repeat("a", 1500)
	noMatch := IsMatch(longText, "a*a*a*a*a*a*a*b")
	yesMatch := IsMatch(longText+"b", "a*a*a*a*a*a*a*b")
	check(number, !noMatch && yesMatch, "1500 characters against a*a*a*a*a*a*a*b stays fast (memoized)")

	if failures > 0 {
		os.Exit(1)
	}
}
