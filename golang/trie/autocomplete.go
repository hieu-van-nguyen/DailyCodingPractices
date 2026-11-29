//go:build ignore

// This problem was asked by Twitter.
//
// Implement an autocomplete system. That is, given a query string s and a set
// of all possible query strings, return all strings in the set that have s as
// a prefix.
//
// For example, given the query string de and the set of strings
// [dog, deer, deal], return [deer, deal].
//
// Hint: Try preprocessing the dictionary into a more efficient data structure
// to speed up queries.

package main

import (
	"fmt"
	"os"
	"slices"
)

// trieNode keeps its children in insertion order (like Java's LinkedHashMap): a map plus a slice of keys.
type trieNode struct {
	children map[rune]*trieNode
	keys     []rune
	isWord   bool
}

func newTrieNode() *trieNode {
	return &trieNode{children: map[rune]*trieNode{}}
}

// Autocomplete stores a dictionary in a trie.
type Autocomplete struct {
	root *trieNode
}

// NewAutocomplete preprocesses the dictionary into a trie so a query only needs to walk down len(prefix)
// characters and then collect everything below that node, instead of scanning every word.
//
// Time Complexity: build O(total characters); query O(p + m) where p is the prefix length and m is the
// number of characters in all matches.
// Space Complexity: O(total characters) for the trie.
func NewAutocomplete(words []string) *Autocomplete {
	a := &Autocomplete{root: newTrieNode()}
	for _, word := range words {
		a.Add(word)
	}
	return a
}

// Add inserts a word (duplicates are stored once).
func (a *Autocomplete) Add(word string) {
	node := a.root
	for _, c := range word {
		child, ok := node.children[c]
		if !ok {
			child = newTrieNode()
			node.children[c] = child
			node.keys = append(node.keys, c)
		}
		node = child
	}
	node.isWord = true
}

// Query returns every stored word that starts with the prefix (the empty prefix matches everything).
func (a *Autocomplete) Query(prefix string) []string {
	node := a.root
	for _, c := range prefix {
		child, ok := node.children[c]
		if !ok {
			return []string{}
		}
		node = child
	}

	matches := []string{}
	collect(node, []rune(prefix), &matches)
	return matches
}

func collect(node *trieNode, path []rune, matches *[]string) {
	if node.isWord {
		*matches = append(*matches, string(path))
	}
	for _, key := range node.keys {
		collect(node.children[key], append(path, key), matches)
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

func sorted(list []string) []string {
	cp := slices.Clone(list)
	slices.Sort(cp)
	return cp
}

func main() {
	words := []string{"dog", "deer", "deal"}
	ac := NewAutocomplete(words)

	prefixes := []string{"de", "d", "dog", "cat", ""}
	expecteds := [][]string{
		{"deal", "deer"},
		{"deal", "deer", "dog"},
		{"dog"},
		{},                      // no matches
		{"deal", "deer", "dog"}, // empty prefix matches everything
	}

	number := 0
	for i := range prefixes {
		number++
		result := sorted(ac.Query(prefixes[i]))
		check(number, slices.Equal(result, sorted(expecteds[i])), fmt.Sprintf("Prefix: '%s' | Expected: %v, Got: %v",
			prefixes[i], sorted(expecteds[i]), result))
	}

	grown := NewAutocomplete([]string{"car", "car", "cart"})
	grown.Add("cat")
	number++
	check(number, slices.Equal(sorted(grown.Query("car")), []string{"car", "cart"}) && len(sorted(grown.Query("ca"))) == 3 &&
		len(grown.Query("cars")) == 0, "duplicates are stored once, words can be added later, longer prefix misses")

	number++
	check(number, len(NewAutocomplete(nil).Query("")) == 0 && len(NewAutocomplete(nil).Query("a")) == 0,
		"an empty autocomplete returns nothing")

	if failures > 0 {
		os.Exit(1)
	}
}
