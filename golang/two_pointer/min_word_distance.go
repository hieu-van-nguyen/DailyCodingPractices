//go:build ignore

// Find an efficient algorithm to find the smallest distance (measured in
// number of words) between any two given words in a string.
//
// For example, given words "hello", and "world" and a text content of
// "dog cat hello cat dog dog hello cat world", return 1 because there's
// only one word "cat" in between the two words.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
	"unicode"
)

// MinWordDistance makes a single pass, remembering only the most recent position of each target word.
// Whenever one of them appears, compare it with the last position of the *other* word: that's the closest
// earlier occurrence of the other word, so checking at every occurrence covers every candidate pair. Distance
// is the number of words strictly between the two, i.e. |position difference| - 1.
//
// If word1 and word2 are the same word, the answer is the smallest gap between two different occurrences of
// it. Returns ok=false (Java: null) if either word is absent (or a repeated word occurs only once). Matching
// is exact and case-sensitive on whitespace-separated words.
//
// Time Complexity: O(n)
// Space Complexity: O(1) beyond the split words
func MinWordDistance(text, word1, word2 string) (int, bool) {
	words := splitWords(text)
	last1, last2 := -1, -1 // -1 means "not seen yet"
	best, found := 0, false
	same := word1 == word2

	for position, word := range words {
		if same {
			if word == word1 {
				if last1 >= 0 {
					best, found = smaller(best, found, position-last1-1)
				}
				last1 = position
			}
			continue
		}

		if word == word1 {
			last1 = position
			if last2 >= 0 {
				best, found = smaller(best, found, position-last2-1)
			}
		} else if word == word2 {
			last2 = position
			if last1 >= 0 {
				best, found = smaller(best, found, position-last1-1)
			}
		}
	}
	return best, found
}

func smaller(best int, found bool, gap int) (int, bool) {
	if !found || gap < best {
		return gap, true
	}
	return best, true
}

// isJavaSpace mirrors Java's Character.isWhitespace(c) || Character.isSpaceChar(c).
func isJavaSpace(c rune) bool {
	switch {
	case c == '\t' || c == '\n' || c == '\v' || c == '\f' || c == '\r':
		return true
	case c >= 0x1c && c <= 0x1f:
		return true
	}
	return unicode.In(c, unicode.Zs, unicode.Zl, unicode.Zp)
}

// splitWords splits on runs of whitespace (like Python's str.split()); no empty words are produced.
func splitWords(text string) []string {
	words := []string{}
	start := -1
	for i, c := range text {
		if isJavaSpace(c) {
			if start >= 0 {
				words = append(words, text[start:i])
				start = -1
			}
		} else if start < 0 {
			start = i
		}
	}
	if start >= 0 {
		words = append(words, text[start:])
	}
	return words
}

// MinWordDistanceBruteForce is an independent oracle: every pair of distinct positions holding the two words.
func MinWordDistanceBruteForce(text, word1, word2 string) (int, bool) {
	words := splitWords(text)
	best, found := 0, false
	for i := 0; i < len(words); i++ {
		for j := i + 1; j < len(words); j++ {
			pair := (words[i] == word1 && words[j] == word2) || (words[i] == word2 && words[j] == word1)
			if pair {
				best, found = smaller(best, found, j-i-1)
			}
		}
	}
	return best, found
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

// optStr renders an optional int the way Java prints an Integer (null when absent).
func optStr(v int, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprintf("%d", v)
}

func main() {
	text := "dog cat hello cat dog dog hello cat world"
	cases := []struct {
		text, w1, w2 string
		expected     int
		ok           bool
	}{
		{text, "hello", "world", 1, true},
		{text, "world", "hello", 1, true}, // argument order doesn't matter
		{"a b", "a", "b", 0, true},        // adjacent words
		{"a x y z b", "a", "b", 3, true},
		{"a x b y a", "a", "b", 1, true}, // both 'a's are one word away from 'b'
		{"a b x x x a", "a", "b", 0, true},
		{text, "hello", "missing", 0, false},
		{text, "missing", "hello", 0, false},
		{"", "a", "b", 0, false},
		{"a x a", "a", "a", 1, true}, // same word: gap between its two occurrences
		{"a a", "a", "a", 0, true},
		{"a x y", "a", "a", 0, false},              // one occurrence can't pair with itself
		{"hello world", "hell", "world", 0, false}, // substring is not a word match
	}

	number := 0
	for _, c := range cases {
		number++
		result, ok := MinWordDistance(c.text, c.w1, c.w2)
		check(number, ok == c.ok && (!ok || result == c.expected),
			fmt.Sprintf("text=\"%s\", \"%s\" vs \"%s\" | Expected: %s, Got: %s", c.text, c.w1, c.w2,
				optStr(c.expected, c.ok), optStr(result, ok)))
	}

	// Extra (Java): random texts over a tiny vocabulary against the all-pairs oracle; irregular whitespace.
	number++
	rng := rand.New(rand.NewSource(23))
	vocabulary := []string{"a", "b", "c", "d"}
	bad := 0
	for round := 0; round < 1000; round++ {
		var sb strings.Builder
		length := rng.Intn(12)
		for i := 0; i < length; i++ {
			sb.WriteString(vocabulary[rng.Intn(len(vocabulary))])
			if i%3 == 0 {
				sb.WriteString(" \t ")
			} else {
				sb.WriteString(" ")
			}
		}
		w1 := vocabulary[rng.Intn(len(vocabulary))]
		w2 := vocabulary[rng.Intn(len(vocabulary))]
		g, gok := MinWordDistance(sb.String(), w1, w2)
		e, eok := MinWordDistanceBruteForce(sb.String(), w1, w2)
		if gok != eok || (gok && g != e) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("1000 seeded random texts match the all-pairs oracle | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
