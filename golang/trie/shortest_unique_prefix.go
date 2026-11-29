//go:build ignore

// This problem was asked by Square.
//
// Given a list of words, return the shortest unique prefix of each word.
// For example, given the list:
//
// dog
// cat
// apple
// apricot
// fish
//
// Return the list:
//
// d
// c
// app
// apr
// f

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
)

type uniqueNode struct {
	children  map[rune]*uniqueNode
	passCount int // how many words go through this node
}

func newUniqueNode() *uniqueNode {
	return &uniqueNode{children: map[rune]*uniqueNode{}}
}

// ShortestUniquePrefixes inserts every word into a trie, counting how many words pass through each node. The
// shortest unique prefix of a word is the path up to and including the first node that only that word passes
// through (passCount == 1).
//
// If no such node exists -- the word is a prefix of another word (e.g. "app" next to "apple") or appears
// twice -- it cannot be told apart by any proper prefix, so the whole word is returned. The input slice is not
// modified.
//
// Time Complexity: O(total characters)
// Space Complexity: O(total characters)
func ShortestUniquePrefixes(words []string) []string {
	root := newUniqueNode()
	for _, word := range words {
		node := root
		for _, c := range word {
			next, ok := node.children[c]
			if !ok {
				next = newUniqueNode()
				node.children[c] = next
			}
			node = next
			node.passCount++
		}
	}

	prefixes := []string{}
	for _, word := range words {
		node := root
		end := len(word)
		for i, c := range word {
			node = node.children[c]
			if node.passCount == 1 {
				end = i + len(string(c))
				break
			}
		}
		prefixes = append(prefixes, word[:end])
	}
	return prefixes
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

func countStartingWith(words []string, prefix string) int {
	count := 0
	for _, other := range words {
		if strings.HasPrefix(other, prefix) {
			count++
		}
	}
	return count
}

func main() {
	inputs := [][]string{
		{"dog", "cat", "apple", "apricot", "fish"},
		{},
		{"solo"},
		{"abc", "abd"},   // differ only at the last letter
		{"app", "apple"}, // a word that is a prefix of another keeps all of itself
		{"same", "same"}, // duplicates can't be told apart
		{"a", "b", "c"},
		{"zebra", "zoo", "zen"},
	}
	expecteds := [][]string{
		{"d", "c", "app", "apr", "f"},
		{},
		{"s"},
		{"abc", "abd"},
		{"app", "appl"},
		{"same", "same"},
		{"a", "b", "c"},
		{"zeb", "zo", "zen"},
	}

	for i := range inputs {
		words := inputs[i]
		snapshot := slices.Clone(words)
		result := ShortestUniquePrefixes(words)
		ok := slices.Equal(result, expecteds[i]) && slices.Equal(words, snapshot)
		check(i+1, ok, fmt.Sprintf("words=%v | Expected: %v, Got: %v", words, expecteds[i], result))
	}

	// Every returned prefix of a non-nested, non-duplicate word must really be unique: no other word starts
	// with it.
	words := []string{"dog", "cat", "apple", "apricot", "fish", "dove"}
	prefixes := ShortestUniquePrefixes(words)
	unique := true
	shortest := true
	for _, p := range prefixes {
		unique = unique && countStartingWith(words, p) == 1
		shortest = shortest && (len(p) == 1 || countStartingWith(words, p[:len(p)-1]) > 1)
	}
	check(len(inputs)+1, unique && shortest,
		fmt.Sprintf("prefixes are unique and one letter shorter would not be | Got: %v", prefixes))

	if failures > 0 {
		os.Exit(1)
	}
}
