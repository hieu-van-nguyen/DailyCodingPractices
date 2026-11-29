//go:build ignore

// This problem was asked by Palantir.
//
// Write an algorithm to justify text. Given a sequence of words and an
// integer line length k, return a list of strings which represents each
// line, fully justified.
//
// More specifically, you should have as many words as possible in each
// line. There should be at least one space between each word. Pad extra
// spaces when necessary so that each line has exactly length k. Spaces
// should be distributed as equally as possible, with the extra spaces, if
// any, distributed starting from the left.
//
// If you can only fit one word on a line, then you should pad the
// right-hand side with spaces.
//
// Each word is guaranteed not to be longer than k.
//
// For example, given the list of words
// ["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"]
// and k = 16, you should return the following:
//
// ["the  quick brown",  # 1 extra space on the left
//  "fox  jumps  over",  # 2 extra spaces distributed evenly
//  "the   lazy   dog"]  # 4 extra spaces distributed evenly

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
)

// Justify greedily packs as many words as fit on each line (word lengths plus one mandatory space per gap),
// then distributes k minus the words' total length across the gaps as evenly as possible, giving the
// left-most gaps the extra space when it doesn't divide evenly. Every line -- including the last -- is
// justified this way; a single-word line has no gaps to distribute into, so it is simply padded on the right.
//
// Time Complexity: O(n * k) where n is the number of words
// Space Complexity: O(n) for the output lines
func Justify(words []string, k int) []string {
	lines := []string{}
	i := 0
	n := len(words)

	for i < n {
		lineWords := []string{words[i]}
		length := len(words[i])
		i++

		for i < n && length+1+len(words[i]) <= k {
			length += 1 + len(words[i])
			lineWords = append(lineWords, words[i])
			i++
		}

		gaps := len(lineWords) - 1
		if gaps == 0 {
			lines = append(lines, lineWords[0]+strings.Repeat(" ", max(0, k-len(lineWords[0]))))
			continue
		}

		totalLetters := 0
		for _, w := range lineWords {
			totalLetters += len(w)
		}
		totalSpaces := k - totalLetters
		// Java used floorDiv/floorMod; with totalSpaces >= 0 here they equal Go's / and %, but keep the fix-up.
		base := totalSpaces / gaps
		extra := totalSpaces % gaps
		if extra < 0 {
			extra += gaps
			base--
		}

		var sb strings.Builder
		sb.WriteString(lineWords[0])
		for gapIndex := 0; gapIndex < gaps; gapIndex++ {
			spaces := base
			if gapIndex < extra {
				spaces++
			}
			sb.WriteString(strings.Repeat(" ", max(0, spaces)))
			sb.WriteString(lineWords[gapIndex+1])
		}
		lines = append(lines, sb.String())
	}

	return lines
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
	wordLists := [][]string{
		{"the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"},
		{"a"},
		{"hi", "there"},
		{},
	}
	ks := []int{16, 5, 10, 10}
	expecteds := [][]string{
		{"the  quick brown", "fox  jumps  over", "the   lazy   dog"},
		{"a    "},      // single word, right-padded
		{"hi   there"}, // single line, extra space at the (only) gap
		{},             // no words at all
	}

	for i := range wordLists {
		result := Justify(wordLists[i], ks[i])
		check(i+1, slices.Equal(result, expecteds[i]), fmt.Sprintf("Input: %q, k=%d | Expected: %q, Got: %q",
			wordLists[i], ks[i], expecteds[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
