//go:build ignore

// This problem was asked by Pivotal.
//
// A step word is formed by taking a given word, adding a letter, and
// anagramming the result. For example, starting with the word "APPLE", you
// can add an "A" and anagram to get "APPEAL".
//
// Given a dictionary of words and an input word, create a function that
// returns all valid step words.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
	"unicode/utf8"
)

func letterCounts(s string) map[rune]int {
	counts := map[rune]int{}
	for _, r := range strings.ToLower(s) {
		counts[r]++
	}
	return counts
}

// StepWords returns the dictionary words that are step words of word.
//
// A dictionary word is a step word of word exactly when it is one letter longer and its multiset of
// letters contains all of the input's letters plus one extra. Compare letter counts rather than trying
// every added letter and every anagram: subtracting the input's counts from the candidate's must leave
// exactly one letter, and the input must have nothing left over. An anagram may be the identity
// arrangement, so "APPLES" (APPLE plus S, in order) counts.
//
// Matching is case-insensitive; words are returned as spelled in the dictionary, in dictionary order,
// without duplicates.
//
// Time Complexity: O(D * L) for D dictionary words of length about L
// Space Complexity: O(alphabet) per comparison
func StepWords(dictionary []string, word string) []string {
	target := letterCounts(word)
	size := utf8.RuneCountInString(word) + 1
	found := []string{}
	seen := map[string]struct{}{}
	for _, candidate := range dictionary {
		if _, dup := seen[candidate]; dup || utf8.RuneCountInString(candidate) != size {
			continue
		}
		counts := letterCounts(candidate)
		targetCovered := true // target - counts is empty
		for r, n := range target {
			if counts[r] < n {
				targetCovered = false
				break
			}
		}
		extra := 0 // sum of (counts - target)
		for r, n := range counts {
			extra += max(0, n-target[r])
		}
		if targetCovered && extra == 1 {
			found = append(found, candidate)
			seen[candidate] = struct{}{}
		}
	}
	return found
}

func sortedLetters(s string) string {
	runes := []rune(strings.ToLower(s))
	slices.Sort(runes)
	return string(runes)
}

// StepWordsByTryingLetters is an independent oracle: add each letter a-z to the word, sort the letters, and
// compare with sorted dictionary words.
func StepWordsByTryingLetters(dictionary []string, word string) []string {
	reachable := map[string]struct{}{}
	for letter := 'a'; letter <= 'z'; letter++ {
		reachable[sortedLetters(strings.ToLower(word)+string(letter))] = struct{}{}
	}
	found := []string{}
	seen := map[string]struct{}{}
	for _, candidate := range dictionary {
		_, isReachable := reachable[sortedLetters(candidate)]
		_, dup := seen[candidate]
		if isReachable && utf8.RuneCountInString(candidate) == utf8.RuneCountInString(word)+1 && !dup {
			found = append(found, candidate)
			seen[candidate] = struct{}{}
		}
	}
	return found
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
	dictionary := []string{"APPEAL", "APPLES", "APPLE", "LAPPED", "PAPALE", "ORANGE", "PEAL", "PAPERS", "APPLY"}
	result := StepWords(dictionary, "APPLE")
	expected := []string{"APPEAL", "APPLES", "LAPPED", "PAPALE"}
	check(1, slices.Equal(result, expected), fmt.Sprintf("prompt word APPLE (APPEAL = APPLE + A) | Expected: %v, Got: %v", expected, result))

	result = StepWords([]string{"ABC", "ABCD", "ABDC", "XBCD", "ABCDE"}, "ABC")
	check(2, slices.Equal(result, []string{"ABCD", "ABDC"}), fmt.Sprintf("same letters plus D, in any order | Got: %v", result))

	check(3, len(StepWords(dictionary, "ZZZZ")) == 0, "no step words")
	check(4, len(StepWords([]string{}, "APPLE")) == 0, "empty dictionary")

	result = StepWords([]string{"aa", "ab", "ba"}, "a")
	check(5, slices.Equal(result, []string{"aa", "ab", "ba"}), fmt.Sprintf("a one-letter word | Got: %v", result))

	result = StepWords([]string{"Apples", "APPLES", "apples"}, "apple")
	check(6, slices.Equal(result, []string{"Apples", "APPLES", "apples"}), fmt.Sprintf("case-insensitive, original spelling kept | Got: %v", result))

	result = StepWords([]string{"APPLES", "APPLES"}, "APPLE")
	check(7, slices.Equal(result, []string{"APPLES"}), fmt.Sprintf("duplicates in the dictionary appear once | Got: %v", result))

	ok := slices.Equal(StepWords([]string{"ABB"}, "AB"), []string{"ABB"}) && slices.Equal(StepWords([]string{"AAB"}, "AB"), []string{"AAB"}) &&
		len(StepWords([]string{"ABC"}, "AA")) == 0
	check(8, ok, "repeated letters need the right counts (ABB from AB, but not ABC from AA)")

	rng := rand.New(rand.NewSource(94))
	bad := 0
	for round := 0; round < 500; round++ {
		var sb strings.Builder
		length := rng.Intn(4) + 1
		for i := 0; i < length; i++ {
			sb.WriteByte("abc"[rng.Intn(3)])
		}
		word := sb.String()
		var words []string
		for w := 0; w < 12; w++ {
			var candidate strings.Builder
			candidateLength := rng.Intn(6) + 1
			for i := 0; i < candidateLength; i++ {
				candidate.WriteByte("abcd"[rng.Intn(4)])
			}
			words = append(words, candidate.String())
		}
		if !slices.Equal(StepWords(words, word), StepWordsByTryingLetters(words, word)) {
			bad++
		}
	}
	check(9, bad == 0, fmt.Sprintf("500 seeded random cases match the add-a-letter-and-sort oracle | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
