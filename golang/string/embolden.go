//go:build ignore

// This problem was asked by Gusto.
//
// Implement the function `embolden(s, lst)` which takes in a string s and list of substrings lst, and wraps all substrings in s with an HTML bold tag `<b>` and `</b>`.
//
// If two bold tags overlap or are contiguous, they should be merged.
//
// For example, given `s = abcdefg` and `lst = ["bc", "ef"]`, return the string `a<b>bc</b>d<b>ef</b>g`.
//
// Given `s = abcdefg` and `lst = ["bcd", "def"]`, return the string `a<b>bcdef</b>g`, since they overlap

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// Embolden marks which characters of s must be bold, then emits one tag pair per run of marked characters:
//
//  1. For every substring in lst, find every occurrence in s (overlapping occurrences included: "aa" in
//     "aaa" occurs at 0 and 1) and mark all of its characters.
//  2. Walk through s; each maximal run of consecutive marked characters becomes <b>...</b>. Overlapping
//     substrings and substrings that touch (the end of one right next to the start of the next) form one
//     run, so they are merged automatically, as the prompt requires.
//
// Empty substrings are ignored. Matching is case sensitive. Works on bytes (the tests are ASCII).
//
// Time Complexity: O(n * m) for m substrings of length up to n (strings.Index is used for each start)
// Space Complexity: O(n)
func Embolden(s string, lst []string) string {
	bold := make([]bool, len(s))
	for _, word := range lst {
		if word == "" {
			continue
		}
		offset := 0
		for {
			idx := strings.Index(s[offset:], word)
			if idx < 0 {
				break
			}
			start := offset + idx
			for i := start; i < start+len(word); i++ {
				bold[i] = true
			}
			offset = start + 1
		}
	}
	var pieces strings.Builder
	for i := 0; i < len(s); i++ {
		if bold[i] && (i == 0 || !bold[i-1]) {
			pieces.WriteString("<b>")
		}
		pieces.WriteByte(s[i])
		if bold[i] && (i == len(s)-1 || !bold[i+1]) {
			pieces.WriteString("</b>")
		}
	}
	return pieces.String()
}

// EmboldenByIntervals is an independent oracle: collect [start, end) intervals, merge overlapping or touching
// ones, then wrap them.
func EmboldenByIntervals(s string, lst []string) string {
	var intervals [][2]int
	for _, word := range lst {
		if word != "" {
			for i := 0; i <= len(s)-len(word); i++ {
				if strings.HasPrefix(s[i:], word) {
					intervals = append(intervals, [2]int{i, i + len(word)})
				}
			}
		}
	}
	slices.SortFunc(intervals, func(a, b [2]int) int {
		if a[0] != b[0] {
			return a[0] - b[0]
		}
		return a[1] - b[1]
	})
	var merged [][2]int
	for _, interval := range intervals {
		if len(merged) > 0 && interval[0] <= merged[len(merged)-1][1] {
			last := &merged[len(merged)-1]
			last[1] = max(last[1], interval[1])
		} else {
			merged = append(merged, interval)
		}
	}
	var result strings.Builder
	position := 0
	for _, interval := range merged {
		result.WriteString(s[position:interval[0]])
		result.WriteString("<b>")
		result.WriteString(s[interval[0]:interval[1]])
		result.WriteString("</b>")
		position = interval[1]
	}
	result.WriteString(s[position:])
	return result.String()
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

func randomString(rng *rand.Rand, letters string, length int) string {
	var sb strings.Builder
	for i := 0; i < length; i++ {
		sb.WriteByte(letters[rng.Intn(len(letters))])
	}
	return sb.String()
}

func main() {
	strs := []string{"abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "aaa", "abab", "",
		"Hello hello", "abcabc"}
	lists := [][]string{
		{"bc", "ef"},
		{"bcd", "def"},
		{"bc", "de"}, // contiguous: merged
		{},
		{"xyz"},
		{""},
		{"abcdefg"},
		{"aa"}, // overlapping occurrences of one substring
		{"ab"},
		{"a"},
		{"hello"},
		{"c", "a"},
	}
	expecteds := []string{"a<b>bc</b>d<b>ef</b>g", "a<b>bcdef</b>g", "a<b>bcde</b>fg", "abcdefg", "abcdefg", "abcdefg",
		"<b>abcdefg</b>", "<b>aaa</b>", "<b>abab</b>", "", "Hello <b>hello</b>", "<b>a</b>b<b>ca</b>b<b>c</b>"}
	number := 0
	for i := range strs {
		number++
		result := Embolden(strs[i], lists[i])
		check(number, result == expecteds[i] && result == EmboldenByIntervals(strs[i], lists[i]),
			fmt.Sprintf("s='%s', lst=%v | Expected: %s, Got: %s", strs[i], lists[i], expecteds[i], result))
	}

	number++
	rng := rand.New(rand.NewSource(187))
	bad := 0
	for round := 0; round < 2000; round++ {
		s := randomString(rng, "abc", rng.Intn(15))
		var lst []string
		count := rng.Intn(5)
		for i := 0; i < count; i++ {
			lst = append(lst, randomString(rng, "abc", rng.Intn(4)))
		}
		result := Embolden(s, lst)
		stripped := strings.ReplaceAll(strings.ReplaceAll(result, "<b>", ""), "</b>", "")
		if result != EmboldenByIntervals(s, lst) || stripped != s || strings.Contains(result, "</b><b>") {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("2000 seeded random strings: equals the interval-merge method, the text itself is unchanged, and no </b><b> seam is ever left | Bad: %d", bad))

	number++
	s := strings.Repeat("ab", 50_000)
	result := Embolden(s, []string{"ab", "ba"})
	check(number, result == "<b>"+s+"</b>", "100000 characters, overlapping substrings merge into one tag pair")

	if failures > 0 {
		os.Exit(1)
	}
}
