//go:build ignore

// This problem was asked by Microsoft.
//
// Given a dictionary of words and a string made up of those words (no
// spaces), return the original sentence in a list. If there is more than
// one possible reconstruction, return any of them. If there is no possible
// reconstruction, then return nil.
//
// For example, given the set of words 'quick', 'brown', 'the', 'fox', and
// the string "thequickbrownfox", you should return
// ['the', 'quick', 'brown', 'fox'].
//
// Given the set of words 'bed', 'bath', 'bedbath', 'and', 'beyond', and the
// string "bedbathandbeyond", return either
// ['bed', 'bath', 'and', 'beyond'] or ['bedbath', 'and', 'beyond'].

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
)

// WordBreak: top-down search with memoization keyed on the starting index. At each index, try every prefix of the
// remaining suffix that is a dictionary word; if the rest of the string can also be broken up, we have a
// reconstruction. Failed indices are memoized as nil so we never re-explore a dead suffix.
//
// Returns the slice of words, an empty non-nil slice for the empty string, or nil when no reconstruction exists.
//
// Time Complexity: O(n^2) states (start index) times O(n) work per state to slice/check prefixes -> O(n^3)
// worst case.
// Space Complexity: O(n) for the memo and recursion stack.
func WordBreak(s string, words map[string]struct{}) []string {
	return wordBreakHelper(s, words, 0, map[int][]string{})
}

func wordBreakHelper(s string, words map[string]struct{}, start int, memo map[int][]string) []string {
	if start == len(s) {
		return []string{}
	}
	if cached, ok := memo[start]; ok {
		return cached
	}

	var result []string
	for end := start + 1; end <= len(s); end++ {
		word := s[start:end]
		if _, ok := words[word]; ok {
			rest := wordBreakHelper(s, words, end, memo)
			if rest != nil {
				result = append([]string{word}, rest...)
				break
			}
		}
	}

	memo[start] = result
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

func wordSet(words ...string) map[string]struct{} {
	set := make(map[string]struct{}, len(words))
	for _, w := range words {
		set[w] = struct{}{}
	}
	return set
}

// show prints a result like Java's List.toString(), or "null" for nil.
func show(list []string) string {
	if list == nil {
		return "null"
	}
	return "[" + strings.Join(list, ", ") + "]"
}

func main() {
	words1 := wordSet("quick", "brown", "the", "fox")
	words2 := wordSet("bed", "bath", "bedbath", "and", "beyond")
	words3 := wordSet("a", "aa")

	result := WordBreak("thequickbrownfox", words1)
	check(1, slices.Equal([]string{"the", "quick", "brown", "fox"}, result),
		"Input: \"thequickbrownfox\" | Expected: [the, quick, brown, fox], Got: "+show(result))

	// Two valid answers, so either is accepted.
	result = WordBreak("bedbathandbeyond", words2)
	ok := slices.Equal([]string{"bed", "bath", "and", "beyond"}, result) ||
		slices.Equal([]string{"bedbath", "and", "beyond"}, result)
	check(2, ok, "Input: \"bedbathandbeyond\" | Got: "+show(result))

	result = WordBreak("aaab", words3)
	check(3, result == nil, "Input: \"aaab\" (no valid reconstruction) | Expected: null, Got: "+show(result))

	result = WordBreak("", words1)
	check(4, result != nil && len(result) == 0,
		"Input: \"\" (empty string reconstructs to no words) | Expected: [], Got: "+show(result))

	if failures > 0 {
		os.Exit(1)
	}
}
