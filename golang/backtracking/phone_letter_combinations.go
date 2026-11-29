//go:build ignore

// This problem was asked by Yelp.
//
// Given a mapping of digits to letters (as in a phone number), and a digit
// string, return all possible letters the number could represent. You can
// assume each valid number in the mapping is a single digit.
//
// For example if {"2": ["a", "b", "c"], "3": ["d", "e", "f"], ...} then
// "23" should return ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"].
//
// (Normalized the prompt's mapping to all-string keys -- the original text
// mixed a string key "2" with an int key 3.)

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
)

// DefaultMapping is the standard phone keypad mapping.
var DefaultMapping = map[string][]string{
	"2": {"a", "b", "c"},
	"3": {"d", "e", "f"},
	"4": {"g", "h", "i"},
	"5": {"j", "k", "l"},
	"6": {"m", "n", "o"},
	"7": {"p", "q", "r", "s"},
	"8": {"t", "u", "v"},
	"9": {"w", "x", "y", "z"},
}

// LetterCombinations is the same as LetterCombinationsWithMapping using
// DefaultMapping.
func LetterCombinations(digits string) []string {
	return LetterCombinationsWithMapping(digits, nil)
}

// LetterCombinationsWithMapping backtracks: build up one combination at a
// time, choosing each possible letter for the current digit before recursing
// into the rest of the digit string. The order digits/letters are explored in
// directly produces the combinations in lexicographic order. A nil mapping
// means DefaultMapping; an empty digit string returns an empty slice; a digit
// missing from the mapping has no letters, so the result is empty.
//
// Time Complexity: O(4^n), where n is the number of digits (4 is the max
// letters mapped to any one digit)
// Space Complexity: O(n) recursion depth, plus O(4^n) for the output
func LetterCombinationsWithMapping(digits string, mapping map[string][]string) []string {
	m := mapping
	if m == nil {
		m = DefaultMapping
	}
	result := []string{}
	if len(digits) == 0 {
		return result
	}
	var current strings.Builder
	letterBacktrack([]rune(digits), 0, &current, m, &result)
	return result
}

func letterBacktrack(digits []rune, index int, current *strings.Builder, mapping map[string][]string, result *[]string) {
	if index == len(digits) {
		*result = append(*result, current.String())
		return
	}
	for _, letter := range mapping[string(digits[index])] {
		prefix := current.String()
		current.WriteString(letter)
		letterBacktrack(digits, index+1, current, mapping, result)
		current.Reset()
		current.WriteString(prefix)
	}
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
	inputs := []string{"23", "", "2", "7"}
	expected := [][]string{
		{"ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"},
		{},
		{"a", "b", "c"},
		{"p", "q", "r", "s"},
	}
	for i, input := range inputs {
		result := LetterCombinations(input)
		check(i+1, slices.Equal(result, expected[i]),
			fmt.Sprintf("digits='%s' | Expected: %v, Got: %v", input, expected[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
