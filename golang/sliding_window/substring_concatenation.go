//go:build ignore

// This problem was asked by Dropbox.
//
// Given a string s and a list of words words, where each word is the same
// length, find all starting indices of substrings in s that is a
// concatenation of every word in words exactly once.
//
// For example, given s = "dogcatcatcodecatdog" and words = ["cat", "dog"],
// return [0, 13], since "dogcat" starts at index 0 and "catdog" starts at
// index 13.
//
// Given s = "barfoobazbitbyte" and words = ["dog", "cat"], return [] since
// there are no substrings composed of "dog" and "cat" in s.
//
// The order of the indices does not matter.

package main

import (
	"fmt"
	"maps"
	"math/rand"
	"os"
	"slices"
	"strings"
)

func countWords(words []string) map[string]int {
	counts := make(map[string]int)
	for _, word := range words {
		counts[word]++
	}
	return counts
}

// FindConcatenations: let L be the common word length and m the number of words. A match is a window of
// length L * m that splits into m consecutive L-sized chunks whose multiset equals words. Any start index
// falls into one of L residue classes mod L, so slide a word-sized window separately within each class: add
// the word entering on the right, and whenever a word is over-represented drop words from the left until it
// is fine again. When the window holds exactly m valid words, record the start. Repeated words in words are
// handled by counting multiplicities, and a word must be used exactly as many times as it appears.
//
// Returns the matching start indices in increasing order. An empty words slice (or an empty string)
// returns an empty slice. The input is treated as ASCII (byte indices).
//
// Time Complexity: O(n * L) (each of the L offsets scans n / L words in O(L) each)
// Space Complexity: O(m)
func FindConcatenations(s string, words []string) []int {
	results := []int{}
	if len(words) == 0 || len(s) == 0 {
		return results
	}

	wordLen := len(words[0])
	totalWords := len(words)
	need := countWords(words)

	for offset := 0; offset < wordLen; offset++ {
		left := offset
		window := make(map[string]int)
		matched := 0
		for right := offset; right < len(s)-wordLen+1; right += wordLen {
			word := s[right : right+wordLen]
			if _, ok := need[word]; ok {
				window[word]++
				matched++
				for window[word] > need[word] {
					dropped := s[left : left+wordLen]
					window[dropped]--
					matched--
					left += wordLen
				}
				if matched == totalWords {
					results = append(results, left)
					dropped := s[left : left+wordLen]
					window[dropped]--
					matched--
					left += wordLen
				}
			} else {
				clear(window)
				matched = 0
				left = right + wordLen
			}
		}
	}

	slices.Sort(results)
	return results
}

// FindConcatenationsBruteForce is an independent oracle: test every start by chunking and comparing
// multisets.
func FindConcatenationsBruteForce(s string, words []string) []int {
	results := []int{}
	if len(words) == 0 || len(s) == 0 {
		return results
	}
	wordLen := len(words[0])
	total := len(words)
	need := countWords(words)
	for i := 0; i <= len(s)-wordLen*total; i++ {
		chunks := make([]string, 0, total)
		for k := 0; k < total; k++ {
			chunks = append(chunks, s[i+k*wordLen:i+(k+1)*wordLen])
		}
		if maps.Equal(countWords(chunks), need) {
			results = append(results, i)
		}
	}
	return results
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

// javaStrings formats like Java's List.toString: [cat, dog].
func javaStrings(values []string) string {
	return "[" + strings.Join(values, ", ") + "]"
}

// javaInts formats like Java's List.toString: [0, 13].
func javaInts(values []int) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	cases := []struct {
		s        string
		words    []string
		expected []int
	}{
		{"dogcatcatcodecatdog", []string{"cat", "dog"}, []int{0, 13}},
		{"barfoobazbitbyte", []string{"dog", "cat"}, []int{}},
		{"barfoothefoobarman", []string{"foo", "bar"}, []int{0, 9}},
		{"wordgoodgoodgoodbestword", []string{"word", "good", "best", "word"}, []int{}},
		{"wordgoodgoodgoodbestword", []string{"word", "good", "best", "good"}, []int{8}},
		{"aaaa", []string{"aa", "aa"}, []int{0}}, // non-overlapping chunks only
		{"aaa", []string{"a", "a"}, []int{0, 1}}, // overlapping windows both count
		{"", []string{"a"}, []int{}},
		{"abc", []string{}, []int{}},
		{"lingmindraboofooowingdingbarrwingmonkeypoundcake", []string{"fooo", "barr", "wing", "ding", "wing"},
			[]int{13}},
		{"catcat", []string{"cat", "dog"}, []int{}}, // each word must be used exactly once
	}
	number := 0
	for _, c := range cases {
		number++
		result := FindConcatenations(c.s, c.words)
		check(number, slices.Equal(result, c.expected), fmt.Sprintf("s=\"%s\", words=%s | Expected: %s, Got: %s",
			c.s, javaStrings(c.words), javaInts(c.expected), javaInts(result)))
	}

	number++
	rng := rand.New(rand.NewSource(4))
	ab := func() byte {
		if rng.Intn(2) == 0 {
			return 'a'
		}
		return 'b'
	}
	var mismatches []string
	for round := 0; round < 400; round++ {
		var sb strings.Builder
		length := rng.Intn(15)
		for i := 0; i < length; i++ {
			sb.WriteByte(ab())
		}
		s := sb.String()
		wordLen := 1 + rng.Intn(2)
		var words []string
		count := 1 + rng.Intn(3)
		for w := 0; w < count; w++ {
			var word strings.Builder
			for i := 0; i < wordLen; i++ {
				word.WriteByte(ab())
			}
			words = append(words, word.String())
		}
		if !slices.Equal(FindConcatenations(s, words), FindConcatenationsBruteForce(s, words)) {
			mismatches = append(mismatches, s+" "+javaStrings(words))
		}
	}
	check(number, len(mismatches) == 0, fmt.Sprintf("400 seeded random cases (repeated words included) match the oracle | "+
		"Mismatches: %v", mismatches[:min(2, len(mismatches))]))

	if failures > 0 {
		os.Exit(1)
	}
}
