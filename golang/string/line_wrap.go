//go:build ignore

// This problem was asked by Amazon.
//
// Given a string s and an integer k, break up the string into multiple
// lines such that each line has a length of k or less. You must break it
// up so that words don't break across lines. Each line has to have the
// maximum possible amount of words. If there's no way to break the text
// up, then return nil.
//
// You can assume that there are no spaces at the ends of the string and
// that there is exactly one space between each word.
//
// For example, given the string "the quick brown fox jumps over the lazy
// dog" and k = 10, you should return: ["the quick", "brown fox", "jumps
// over", "the lazy", "dog"]. No string in the list has a length of more
// than 10.

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
)

// WrapLines breaks s into lines of at most k characters (ok=false stands for Java's null).
//
// Not the same problem as TextJustification -- there is no space padding here, lines are just the
// greedy maximal run of words that fits within k characters (plus the single separating spaces).
//
// Greedy: walk the words left to right, packing as many as possible onto the current line (1 space
// between consecutive words) before it would exceed k, then start a new line. If any single word is longer
// than k, it can never fit on a line by itself, so return ok=false.
//
// Time Complexity: O(n), where n is the length of s
// Space Complexity: O(n) for the output lines
func WrapLines(s string, k int) ([]string, bool) {
	words := strings.Split(s, " ")

	for _, word := range words {
		if len(word) > k {
			return nil, false
		}
	}

	var lines []string
	var currentLine []string
	currentLength := 0

	for _, word := range words {
		extra := len(word)
		if len(currentLine) > 0 {
			extra = len(word) + 1
		}
		if currentLength+extra > k {
			lines = append(lines, strings.Join(currentLine, " "))
			currentLine = []string{word}
			currentLength = len(word)
		} else {
			currentLine = append(currentLine, word)
			currentLength += extra
		}
	}

	if len(currentLine) > 0 {
		lines = append(lines, strings.Join(currentLine, " "))
	}

	return lines, true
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

// listString renders lines like Java's List.toString (nil slice -> null).
func listString(lines []string, ok bool) string {
	if !ok {
		return "null"
	}
	return "[" + strings.Join(lines, ", ") + "]"
}

func main() {
	inputs := []string{"the quick brown fox jumps over the lazy dog", "a", "a b c", "hello", "one two three"}
	ks := []int{10, 1, 1, 3, 100}
	expecteds := [][]string{
		{"the quick", "brown fox", "jumps over", "the lazy", "dog"},
		{"a"},
		{"a", "b", "c"},
		nil, // word longer than k
		{"one two three"},
	}

	for i := range inputs {
		result, ok := WrapLines(inputs[i], ks[i])
		good := false
		if !ok {
			good = expecteds[i] == nil
		} else {
			good = slices.Equal(result, expecteds[i])
		}
		check(i+1, good, fmt.Sprintf("s=\"%s\", k=%d | Expected: %s, Got: %s", inputs[i], ks[i],
			listString(expecteds[i], expecteds[i] != nil), listString(result, ok)))
	}

	lines, ok := WrapLines("the quick brown fox jumps over the lazy dog", 10)
	allWithinLimit := true
	for _, line := range lines {
		allWithinLimit = allWithinLimit && len(line) <= 10
	}
	check(6, allWithinLimit, "All lines <= k=10 chars | Lines: "+listString(lines, ok))

	if failures > 0 {
		os.Exit(1)
	}
}
