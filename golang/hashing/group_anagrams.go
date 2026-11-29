//go:build ignore

// This problem was asked by Robinhood.
//
// Given an array of strings, group anagrams together.
//
// For example, given the following array:
//
// ["eat", "ate", "apt", "pat", "tea", "now"]
//
// Return:
//
// [["eat", "ate", "tea"],
//  ["apt", "pat"],
//  ["now"]]

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// GroupAnagrams: two words are anagrams exactly when they have the same letters in some order, i.e. the same
// sorted letters. Use the sorted letters as a map key and collect words under it. An insertion-ordered map
// (a slice of keys next to a Go map) keeps first-appearance order, so groups appear in the order their first
// word appeared and words inside a group keep input order: for the prompt's list this reproduces its answer
// exactly. Repeated words are kept (each occurrence is listed). Matching is case sensitive. Letters are
// Unicode code points (runes).
//
// Time Complexity: O(n * k log k) for n words of length up to k
// Space Complexity: O(n * k)
func GroupAnagrams(words []string) [][]string {
	groups := map[string][]string{}
	var keys []string
	for _, word := range words {
		letters := []rune(word)
		slices.Sort(letters)
		key := string(letters)
		if _, seen := groups[key]; !seen {
			keys = append(keys, key)
		}
		groups[key] = append(groups[key], word)
	}
	result := make([][]string, 0, len(keys))
	for _, key := range keys {
		result = append(result, groups[key])
	}
	return result
}

// GroupAnagramsByCounts is the same grouping with an O(k) key per word instead of sorting: a table of letter
// counts (for any characters, a code point to count table rendered in sorted code point order). Used as the
// independent check.
func GroupAnagramsByCounts(words []string) [][]string {
	groups := map[string][]string{}
	var keys []string
	for _, word := range words {
		counts := map[rune]int{}
		for _, r := range word {
			counts[r]++
		}
		distinct := make([]rune, 0, len(counts))
		for r := range counts {
			distinct = append(distinct, r)
		}
		slices.Sort(distinct)
		var sb strings.Builder
		for _, r := range distinct {
			fmt.Fprintf(&sb, "%d:%d,", r, counts[r])
		}
		key := sb.String()
		if _, seen := groups[key]; !seen {
			keys = append(keys, key)
		}
		groups[key] = append(groups[key], word)
	}
	result := make([][]string, 0, len(keys))
	for _, key := range keys {
		result = append(result, groups[key])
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

func sortedLetters(word string) string {
	letters := []rune(word)
	slices.Sort(letters)
	return string(letters)
}

func equalGroups(a, b [][]string) bool {
	return slices.EqualFunc(a, b, slices.Equal[[]string])
}

func main() {
	words := []string{"eat", "ate", "apt", "pat", "tea", "now"}
	result := GroupAnagrams(words)
	check(1, equalGroups(result, [][]string{{"eat", "ate", "tea"}, {"apt", "pat"}, {"now"}}),
		fmt.Sprintf("prompt example | Got: %v", result))

	itemsList := [][]string{
		{}, {"a"}, {"", ""}, {"ab", "ba", "ab"}, {"abc", "abd"}, {"Ab", "bA", "ab"}, {"aab", "aba", "abb"},
	}
	expecteds := [][][]string{
		{}, {{"a"}}, {{"", ""}}, {{"ab", "ba", "ab"}}, {{"abc"}, {"abd"}}, {{"Ab", "bA"}, {"ab"}},
		{{"aab", "aba"}, {"abb"}},
	}
	testNumber := 1
	for i, items := range itemsList {
		testNumber++
		expected := expecteds[i]
		result = GroupAnagrams(items)
		check(testNumber, equalGroups(result, expected) && equalGroups(expected, GroupAnagramsByCounts(items)),
			fmt.Sprintf("%v | Expected: %v, Got: %v", items, expected, result))
	}

	testNumber++
	// Seed 195 kept from Java.
	rng := rand.New(rand.NewSource(195))
	var bad [][]string
	for round := 0; round < 1500; round++ {
		items := []string{}
		count := rng.Intn(13)
		for w := 0; w < count; w++ {
			var word strings.Builder
			length := rng.Intn(5)
			for c := 0; c < length; c++ {
				word.WriteByte("abc"[rng.Intn(3)])
			}
			items = append(items, word.String())
		}
		result = GroupAnagrams(items)
		var flat []string
		sameGroupOk := true
		keys := map[string]struct{}{}
		for _, group := range result {
			flat = append(flat, group...)
			for _, w := range group {
				sameGroupOk = sameGroupOk && sortedLetters(w) == sortedLetters(group[0])
			}
			keys[sortedLetters(group[0])] = struct{}{}
		}
		sortedItems := slices.Clone(items)
		slices.Sort(flat)
		slices.Sort(sortedItems)
		distinctGroupsOk := len(keys) == len(result)
		if !equalGroups(result, GroupAnagramsByCounts(items)) || !slices.Equal(flat, sortedItems) || !sameGroupOk ||
			!distinctGroupsOk {
			bad = append(bad, items)
		}
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("1500 seeded random word lists: every word appears once, each group holds "+
		"true anagrams, no two groups are anagrams of each other, and the count-key method agrees | Bad: %v",
		bad[:min(1, len(bad))]))

	testNumber++
	many := make([]string, 0, 50000)
	for i := 0; i < 50000; i++ {
		letters := []byte("abcdefghij")
		shuffler := rand.New(rand.NewSource(int64(i % 500)))
		shuffler.Shuffle(len(letters), func(a, b int) { letters[a], letters[b] = letters[b], letters[a] })
		many = append(many, string(letters[:6]))
	}
	placed := 0
	for _, group := range GroupAnagrams(many) {
		placed += len(group)
	}
	check(testNumber, placed == 50000, "50000 words are all placed")

	if failures > 0 {
		os.Exit(1)
	}
}
