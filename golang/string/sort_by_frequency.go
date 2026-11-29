//go:build ignore

// This problem was asked by Twitter.
//
// Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
//
// For example, given the string tweet, return tteew. eettw would also be acceptable
//
// This problem was asked by Twitter.
//
// Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
//
// For example, given the string tweet, return tteew. eettw would also be acceptable

package main

import (
	"cmp"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// SortByFrequency counts the characters (Unicode code points), then writes each character repeated by its
// count, most frequent first. Equal counts are ordered by first appearance in the input (the prompt allows any
// order), which makes the output deterministic: "tweet" -> "tteew" (t and e both occur twice, t came first).
// All copies of a character stay together, as in the prompt's examples.
//
// Time Complexity: O(n + k log k) for k distinct characters
// Space Complexity: O(n)
func SortByFrequency(s string) string {
	counts, order := countCodePoints(s) // order = first appearance
	ordered := slices.Clone(order)
	// stable sort: ties keep first-appearance order
	slices.SortStableFunc(ordered, func(a, b rune) int { return cmp.Compare(counts[b], counts[a]) })
	var sb strings.Builder
	sb.Grow(len(s))
	for _, cp := range ordered {
		for i := counts[cp]; i > 0; i-- {
			sb.WriteRune(cp)
		}
	}
	return sb.String()
}

func countCodePoints(s string) (map[rune]int, []rune) {
	counts := make(map[rune]int)
	var order []rune
	for _, cp := range s {
		if _, ok := counts[cp]; !ok {
			order = append(order, cp)
		}
		counts[cp]++
	}
	return counts, order
}

// IsValidFrequencySort is true if result is a rearrangement of original with each character's copies together
// and counts never increasing.
func IsValidFrequencySort(original, result string) bool {
	a := []rune(original)
	b := []rune(result)
	slices.Sort(a)
	slices.Sort(b)
	if !slices.Equal(a, b) {
		return false
	}
	counts, _ := countCodePoints(original)
	var groups []rune
	for _, cp := range result {
		if len(groups) == 0 || groups[len(groups)-1] != cp {
			groups = append(groups, cp)
		}
	}
	if len(groups) != len(counts) {
		return false
	}
	for i := 0; i+1 < len(groups); i++ {
		if counts[groups[i]] < counts[groups[i+1]] {
			return false
		}
	}
	return true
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
	result := SortByFrequency("tweet")
	check(1, result == "tteew", "prompt example: tweet -> tteew | Got: "+result)

	check(2, IsValidFrequencySort("tweet", "tteew") && IsValidFrequencySort("tweet", "eettw") &&
		!IsValidFrequencySort("tweet", "tewet") && !IsValidFrequencySort("tweet", "wtteee"),
		"sanity check of the validator (the prompt's two answers are valid; split groups and wrong letters are not)")

	cases := [][2]string{{"", ""}, {"a", "a"}, {"aab", "aab"}, {"baa", "aab"}, {"abc", "abc"}, {"cccaaa", "cccaaa"},
		{"Aabb", "bbAa"}, {"112233", "112233"}, {"mississippi", "iiiissssppm"}}
	testNumber := 2
	for _, c := range cases {
		testNumber++
		result = SortByFrequency(c[0])
		check(testNumber, result == c[1] && IsValidFrequencySort(c[0], result),
			fmt.Sprintf("'%s' | Expected: '%s', Got: '%s'", c[0], c[1], result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(189))
	alphabet := "abcdeAB 1"
	var bad []string
	for round := 0; round < 2000; round++ {
		var sb strings.Builder
		length := rng.Intn(31)
		for i := 0; i < length; i++ {
			sb.WriteByte(alphabet[rng.Intn(len(alphabet))])
		}
		text := sb.String()
		if !IsValidFrequencySort(text, SortByFrequency(text)) {
			bad = append(bad, text)
		}
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("2000 seeded random strings give a valid frequency ordering | Bad: %v",
		bad[:min(2, len(bad))]))

	testNumber++
	var bigBuilder strings.Builder
	for rep := 0; rep < 400; rep++ {
		for i := 0; i < 26; i++ {
			bigBuilder.WriteString(strings.Repeat(string(rune('a'+i)), i+1))
		}
	}
	text := bigBuilder.String()
	result = SortByFrequency(text)
	check(testNumber, IsValidFrequencySort(text, result) && result[0] == 'z',
		fmt.Sprintf("%d characters in O(n + k log k)", len(text)))

	testNumber++
	emoji := "a\U0001F600\U0001F600b" // the Java surrogate pair U+1F600 is one code point in Go
	sorted := SortByFrequency(emoji)
	check(testNumber, sorted == "\U0001F600\U0001F600ab" && IsValidFrequencySort(emoji, sorted),
		"characters outside the BMP (surrogate pairs) are kept whole")

	if failures > 0 {
		os.Exit(1)
	}
}
