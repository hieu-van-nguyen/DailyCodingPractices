//go:build ignore

// This problem was asked by Facebook.
//
// Given a string and a set of delimiters, reverse the words in the string
// while maintaining the relative order of the delimiters. For example,
// given "hello/world:here", return "here/world:hello"
//
// Follow-up: Does your solution work for the following cases:
// "hello/world:here/", "hello//world:here"

package main

import (
	"fmt"
	"os"
	"strings"
)

type token struct {
	isDelimiter bool
	text        string
}

// ReverseWordsKeepDelimiters splits the string into alternating tokens: runs of word characters and runs of
// delimiter characters (a run of several consecutive delimiters is one token, so "//" is kept intact). Then it
// reverses only the word tokens and writes them back into the word slots, leaving every delimiter token exactly
// where it was. Leading and trailing delimiters are just delimiter tokens at the ends, so they survive too.
//
// Characters are handled as Unicode code points (runes), like Python's str.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func ReverseWordsKeepDelimiters(s string, delimiters string) string {
	delimiterSet := make(map[rune]struct{})
	for _, cp := range delimiters {
		delimiterSet[cp] = struct{}{}
	}

	var tokens []token
	var run strings.Builder
	runIsDelimiter := false
	for _, cp := range s {
		_, isDelimiter := delimiterSet[cp]
		if run.Len() > 0 && isDelimiter != runIsDelimiter {
			tokens = append(tokens, token{runIsDelimiter, run.String()})
			run.Reset()
		}
		runIsDelimiter = isDelimiter
		run.WriteRune(cp)
	}
	if run.Len() > 0 {
		tokens = append(tokens, token{runIsDelimiter, run.String()})
	}

	var words []string
	for _, t := range tokens {
		if !t.isDelimiter {
			words = append(words, t.text)
		}
	}

	var out strings.Builder
	out.Grow(len(s))
	nextWord := len(words) - 1
	for _, t := range tokens {
		if t.isDelimiter {
			out.WriteString(t.text)
		} else {
			out.WriteString(words[nextWord])
			nextWord--
		}
	}
	return out.String()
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
	testCases := [][3]string{
		{"hello/world:here", "/:", "here/world:hello"},
		{"hello/world:here/", "/:", "here/world:hello/"}, // trailing delimiter
		{"hello//world:here", "/:", "here//world:hello"}, // consecutive delimiters
		{"/hello:world", "/:", "/world:hello"},           // leading delimiter
		{"", "/:", ""},
		{"abc", "/:", "abc"}, // no delimiters at all
		{"//", "/:", "//"},   // only delimiters
		{"a b,c", " ,", "c b,a"},
	}

	for i, tc := range testCases {
		result := ReverseWordsKeepDelimiters(tc[0], tc[1])
		check(i+1, result == tc[2], fmt.Sprintf("s=\"%s\", delimiters=\"%s\" | Expected: \"%s\", Got: \"%s\"",
			tc[0], tc[1], tc[2], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
