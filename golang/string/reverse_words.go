//go:build ignore

// This problem was asked by Google.
//
// Given a string of words delimited by spaces, reverse the words in
// string. For example, given "hello world here", return "here world hello"
//
// Follow-up: given a mutable string representation, can you perform this
// operation in-place?

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// ReverseWords splits on single spaces and joins the pieces back in reverse order. Splitting on ' ' (rather than
// any whitespace) keeps empty pieces, so runs of repeated spaces survive in mirrored positions.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func ReverseWords(s string) string {
	pieces := strings.Split(s, " ")
	var out strings.Builder
	out.Grow(len(s))
	for i := len(pieces) - 1; i >= 0; i-- {
		out.WriteString(pieces[i])
		if i > 0 {
			out.WriteByte(' ')
		}
	}
	return out.String()
}

func reverseRange(chars []rune, lo, hi int) {
	for lo < hi {
		chars[lo], chars[hi] = chars[hi], chars[lo]
		lo++
		hi--
	}
}

// ReverseWordsInPlace is the follow-up, for a mutable slice of characters: reverse the entire buffer (which
// reverses word order but also spells every word backwards), then reverse each word on its own to fix its
// spelling. Only swaps -- no extra buffer.
//
// Mutates chars and returns it.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func ReverseWordsInPlace(chars []rune) []rune {
	n := len(chars)
	reverseRange(chars, 0, n-1)

	i := 0
	for i < n {
		if chars[i] == ' ' {
			i++
			continue
		}
		j := i
		for j < n && chars[j] != ' ' {
			j++
		}
		reverseRange(chars, i, j-1)
		i = j
	}
	return chars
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

// sameBacking reports whether two slices are the same object (same length, same first element address).
func sameBacking(a, b []rune) bool {
	return len(a) == len(b) && (len(a) == 0 || &a[0] == &b[0])
}

func main() {
	testCases := [][2]string{
		{"hello world here", "here world hello"},
		{"single", "single"},
		{"", ""},
		{"a b", "b a"},
		{"a  b", "b  a"}, // repeated space preserved in mirrored place
	}

	testNumber := 0
	for _, testCase := range testCases {
		testNumber++
		result := ReverseWords(testCase[0])
		check(testNumber, result == testCase[1],
			fmt.Sprintf("reverseWords(\"%s\") | Expected: \"%s\", Got: \"%s\"", testCase[0], testCase[1], result))
	}

	for _, testCase := range testCases {
		testNumber++
		chars := []rune(testCase[0])
		result := ReverseWordsInPlace(chars)
		same := sameBacking(result, chars)
		check(testNumber, same && string(chars) == testCase[1],
			fmt.Sprintf("in place \"%s\" | Expected: \"%s\", Got: \"%s\", same object: %v",
				testCase[0], testCase[1], string(chars), same))
	}

	// Extra: the two implementations agree on strings with leading, trailing and repeated spaces.
	testNumber++
	rng := rand.New(rand.NewSource(77))
	bad := 0
	for round := 0; round < 2000; round++ {
		chars := make([]rune, rng.Intn(12))
		for i := range chars {
			chars[i] = rune("ab "[rng.Intn(3)])
		}
		s := string(chars)
		cp := append([]rune(nil), chars...)
		if string(ReverseWordsInPlace(cp)) != ReverseWords(s) {
			bad++
		}
	}
	check(testNumber, bad == 0, fmt.Sprintf("2000 seeded random strings: in-place version matches reverseWords | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
