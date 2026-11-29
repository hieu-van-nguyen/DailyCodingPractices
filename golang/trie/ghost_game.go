//go:build ignore

// This problem was asked by Two Sigma.
//
// Ghost is a two-person word game where players alternate appending letters
// to a word. The first person who spells out a word, or creates a prefix for
// which there is no possible continuation, loses. Here is a sample game:
//
// Player 1: g
// Player 2: h
// Player 1: o
// Player 2: s
// Player 1: t [loses]
//
// Given a dictionary of words, determine the letters the first player should
// start with, such that with optimal play they cannot lose.
//
// For example, if the dictionary is ["cat", "calf", "dog", "bear"], the only
// winning start letter would be b
//
// Erratum: under the rules as stated the winning start letters for that
// dictionary are b AND c. After "c" the second player is forced to play "a";
// the first player then plays "l" (not "t", which spells "cat" and loses),
// and the second player is forced to finish "calf" and loses. Only "d" loses
// (d-o-g: the first player is forced to spell "dog"). The tests below
// confirm this with an independent search that works on plain strings.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// trieNode holds children by letter; sorted letters are produced on demand.
type trieNode struct {
	children map[rune]*trieNode
	isWord   bool
}

func newTrieNode() *trieNode {
	return &trieNode{children: map[rune]*trieNode{}}
}

func sortedKeys[V any](m map[rune]V) []rune {
	keys := make([]rune, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	slices.Sort(keys)
	return keys
}

// WinningFirstLetters is a game-tree search over a trie of the words. At a prefix, the player to move must append
// a letter; a letter that completes a dictionary word loses on the spot, and a letter that does not continue
// towards any word creates a prefix with no continuation and also loses, so only letters that lead to a longer,
// still incomplete prefix can ever be worth playing. The mover WINS from a prefix if some such letter leads to a
// prefix from which the opponent loses; a mover with no such letter (every move completes a word) loses. The
// first player's winning start letters are those first letters whose resulting prefix is a loss for the second
// player (and which do not themselves spell a one-letter word).
//
// Returns the letters as a sorted slice (empty if the first player has no safe start). Words are assumed to
// be non-empty; duplicates are fine.
//
// Time Complexity: O(total letters in the dictionary)
// Space Complexity: O(total letters in the dictionary)
func WinningFirstLetters(dictionary []string) []rune {
	root := newTrieNode()
	for _, word := range dictionary {
		node := root
		for _, c := range word {
			child, ok := node.children[c]
			if !ok {
				child = newTrieNode()
				node.children[c] = child
			}
			node = child
		}
		node.isWord = true
	}

	memo := map[*trieNode]bool{}
	result := []rune{}
	for _, letter := range sortedKeys(root.children) { // sorted for deterministic output
		child := root.children[letter]
		if !child.isWord && !moverWins(child, memo) {
			result = append(result, letter)
		}
	}
	return result
}

func moverWins(node *trieNode, memo map[*trieNode]bool) bool {
	if known, ok := memo[node]; ok {
		return known
	}
	wins := false
	for _, child := range node.children {
		if !child.isWord && !moverWins(child, memo) {
			wins = true
			break
		}
	}
	memo[node] = wins
	return wins
}

// WinningFirstLettersByStrings is an independent oracle, no trie: the same game played on plain strings, looking
// up the dictionary by scanning it.
func WinningFirstLettersByStrings(dictionary []string) []rune {
	words := map[string]struct{}{}
	for _, w := range dictionary {
		words[w] = struct{}{}
	}
	first := map[rune]struct{}{}
	for w := range words {
		first[[]rune(w)[0]] = struct{}{}
	}
	result := []rune{}
	for _, letter := range sortedKeys(first) {
		_, isWord := words[string(letter)]
		if !isWord && !moverWinsByStrings(words, string(letter)) {
			result = append(result, letter)
		}
	}
	return result
}

func moverWinsByStrings(words map[string]struct{}, prefix string) bool {
	letters := map[rune]struct{}{}
	for w := range words {
		if strings.HasPrefix(w, prefix) && len(w) > len(prefix) {
			letters[rune(w[len(prefix)])] = struct{}{}
		}
	}
	for _, letter := range sortedKeys(letters) {
		newPrefix := prefix + string(letter)
		if _, ok := words[newPrefix]; ok {
			continue // spells a word: loses
		}
		if !moverWinsByStrings(words, newPrefix) {
			return true
		}
	}
	return false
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

func letters(s string) []rune {
	return []rune(s)
}

// show formats a letter list like Java's List<Character>.toString().
func show(rs []rune) string {
	parts := make([]string, len(rs))
	for i, r := range rs {
		parts[i] = string(r)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	result := WinningFirstLetters([]string{"cat", "calf", "dog", "bear"})
	check(1, slices.Equal(result, letters("bc")),
		"prompt dictionary: b and c win (the prompt says only b; see the erratum) | Expected: [b, c], Got: "+show(result))

	// The prompt's sample game: with "ghost" the fifth letter is typed by Player 1, so Player 1 loses.
	result = WinningFirstLetters([]string{"ghost"})
	check(2, len(result) == 0, "one five-letter word: Player 1 types the 1st, 3rd and 5th letters, so Player 1 "+
		"must finish it | Expected: [], Got: "+show(result))

	result = WinningFirstLetters([]string{"ghos"})
	check(3, slices.Equal(result, letters("g")),
		"a four-letter word: Player 2 types the last letter and loses | Expected: [g], Got: "+show(result))

	result = WinningFirstLetters([]string{"a", "bc"})
	check(4, slices.Equal(result, letters("b")),
		"a one-letter word is a losing start; 'bc' ends on Player 2's letter | Got: "+show(result))

	result = WinningFirstLetters([]string{"abc", "abd"})
	check(5, len(result) == 0,
		"both words end on the third letter, which Player 1 must type | Expected: [], Got: "+show(result))

	check(6, len(WinningFirstLetters([]string{})) == 0, "empty dictionary")

	result = WinningFirstLetters([]string{"car", "cart"})
	check(7, len(result) == 0,
		"a word that is the prefix of another: whoever types the r of car loses | Got: "+show(result))

	rng := rand.New(rand.NewSource(78))
	alphabet := "abc"
	var bad [][]string
	nonempty := 0
	for round := 0; round < 500; round++ {
		unique := map[string]struct{}{}
		wordCount := rng.Intn(8)
		for w := 0; w < wordCount; w++ {
			var sb strings.Builder
			length := 1 + rng.Intn(5)
			for i := 0; i < length; i++ {
				sb.WriteByte(alphabet[rng.Intn(len(alphabet))])
			}
			unique[sb.String()] = struct{}{}
		}
		words := make([]string, 0, len(unique))
		for w := range unique {
			words = append(words, w)
		}
		slices.Sort(words)
		ours := WinningFirstLetters(words)
		theirs := WinningFirstLettersByStrings(words)
		if len(ours) > 0 {
			nonempty++
		}
		if !slices.Equal(ours, theirs) {
			bad = append(bad, words)
		}
	}
	ok := len(bad) == 0 && nonempty > 20 && nonempty < 480
	if len(bad) > 2 {
		bad = bad[:2]
	}
	check(8, ok, fmt.Sprintf("500 seeded random dictionaries match the plain-string game search (%d have a winning letter) | Bad: %v",
		nonempty, bad))

	if failures > 0 {
		os.Exit(1)
	}
}
