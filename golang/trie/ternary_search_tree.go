//go:build ignore

// This problem was asked by Zillow.
//
// A ternary search tree is a trie-like data structure where each node may
// have up to three children. Here is an example which represents the words
// code, cob, be, ax, war, and we.
//
//        c
//     /  |  \
//    b   o   w
//  / |   |   |
// a  e   d   a
// |    / |   | \
// x   b  e   r  e
//
// The tree is structured according to the following rules:
//
// - left child nodes link to words lexicographically earlier than the parent
//   prefix
// - right child nodes link to words lexicographically later than the parent
//   prefix
// - middle child nodes continue the current word
//
// For instance, since code is the first word inserted in the tree, and cob
// lexicographically precedes cod, cob is represented as a left child
// extending from cod.
//
// Implement insertion and search functions for a ternary search tree.

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"sort"
	"strings"
)

type tstNode struct {
	ch     rune
	left   *tstNode
	middle *tstNode
	right  *tstNode
	isWord bool
}

// TernarySearchTree: each node holds ONE character and three links. While matching a word, compare its current
// character with the node's: smaller goes to the LEFT link, larger to the RIGHT link (both stay on the same
// character position of the word, just trying a different sibling), and equal follows the MIDDLE link to the
// next character. A node marked isWord ends a stored word, which is how "be" and "bed" can both live on the
// same path.
//
// The shape depends on insertion order, exactly as in the prompt, where code goes in first so its letters form
// the central spine and the later words hang off it (cob branches left from the 'd' of "cod"). Everything is
// iterative, so long words cannot overflow the stack. Characters are compared as runes (Java used UTF-16 chars;
// identical for BMP text).
//
// Words must be non-empty strings (Insert returns an error otherwise). Insertion is idempotent.
// n = number of words, L = word length: Insert / Search / StartsWith: O(L + depth of sibling chains),
// O(log n + L) on average for random insertion order, O(n * L) worst case.
type TernarySearchTree struct {
	root *tstNode
	size int
}

// NewTernarySearchTree creates an empty tree.
func NewTernarySearchTree() *TernarySearchTree {
	return &TernarySearchTree{}
}

// Size returns the number of distinct words stored.
func (t *TernarySearchTree) Size() int {
	return t.size
}

// Insert adds word; returns true if it was new, false if it was already stored.
func (t *TernarySearchTree) Insert(word string) (bool, error) {
	if word == "" {
		return false, errors.New("a word must be a non-empty string")
	}
	runes := []rune(word)
	if t.root == nil {
		t.root = &tstNode{ch: runes[0]}
	}
	node := t.root
	index := 0
	for {
		c := runes[index]
		if c < node.ch {
			if node.left == nil {
				node.left = &tstNode{ch: c}
			}
			node = node.left
		} else if c > node.ch {
			if node.right == nil {
				node.right = &tstNode{ch: c}
			}
			node = node.right
		} else {
			if index == len(runes)-1 {
				isNew := !node.isWord
				node.isWord = true
				if isNew {
					t.size++
				}
				return isNew, nil
			}
			index++
			if node.middle == nil {
				node.middle = &tstNode{ch: runes[index]}
			}
			node = node.middle
		}
	}
}

// find returns the node reached after matching all of text (non-empty), or nil.
func (t *TernarySearchTree) find(text string) *tstNode {
	runes := []rune(text)
	node := t.root
	index := 0
	for node != nil {
		c := runes[index]
		if c < node.ch {
			node = node.left
		} else if c > node.ch {
			node = node.right
		} else if index == len(runes)-1 {
			return node
		} else {
			index++
			node = node.middle
		}
	}
	return nil
}

// Search reports whether exactly word was inserted (a mere prefix of a stored word does not count).
func (t *TernarySearchTree) Search(word string) bool {
	if word == "" {
		return false
	}
	node := t.find(word)
	return node != nil && node.isWord
}

// Contains is the same as Search (the Python `in` operator).
func (t *TernarySearchTree) Contains(word string) bool {
	return t.Search(word)
}

type tstFrame struct {
	node *tstNode
	text string
	emit bool
}

// StartsWith returns all stored words beginning with prefix, in alphabetical order (the empty prefix lists
// everything).
func (t *TernarySearchTree) StartsWith(prefix string) []string {
	words := []string{}
	var start *tstNode
	var base string
	if prefix == "" {
		start = t.root
		base = ""
	} else {
		node := t.find(prefix)
		if node == nil {
			return []string{}
		}
		if node.isWord {
			words = append(words, prefix)
		}
		start = node.middle
		base = prefix
	}
	stack := []tstFrame{{start, base, false}}
	// in-order walk: left subtree, this character (and the word ending here), middle subtree, then right subtree
	for len(stack) > 0 {
		frame := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		node := frame.node
		if node == nil {
			continue
		}
		if !frame.emit {
			stack = append(stack, tstFrame{node.right, frame.text, false})
			stack = append(stack, tstFrame{node.middle, frame.text + string(node.ch), false})
			if node.isWord {
				stack = append(stack, tstFrame{node, frame.text + string(node.ch), true})
			}
			stack = append(stack, tstFrame{node.left, frame.text, false})
		} else {
			words = append(words, frame.text)
		}
	}
	return words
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

func randomWord(rng *rand.Rand, length int) string {
	var sb strings.Builder
	for i := 0; i < length; i++ {
		sb.WriteByte("abc"[rng.Intn(3)])
	}
	return sb.String()
}

// chIs reports whether n is non-nil and holds character c (Java caught the NullPointerException instead).
func chIs(n *tstNode, c rune) bool {
	return n != nil && n.ch == c
}

func shapeMatchesPrompt(tree *TernarySearchTree) bool {
	r := tree.root
	if r == nil || r.ch != 'c' || r.left == nil || r.middle == nil || r.right == nil {
		return false
	}
	l, m, rt := r.left, r.middle, r.right
	return chIs(l, 'b') && chIs(rt, 'w') && chIs(m, 'o') &&
		chIs(l.left, 'a') && chIs(l.middle, 'e') && l.left != nil && chIs(l.left.middle, 'x') &&
		chIs(m.middle, 'd') && m.middle != nil && chIs(m.middle.left, 'b') &&
		chIs(m.middle.middle, 'e') && chIs(rt.middle, 'a') &&
		rt.middle != nil && chIs(rt.middle.middle, 'r') && chIs(rt.middle.right, 'e')
}

func main() {
	promptWords := []string{"code", "cob", "be", "ax", "war", "we"}
	tree := NewTernarySearchTree()
	allNew := true
	for _, w := range promptWords {
		isNew, _ := tree.Insert(w)
		allNew = allNew && isNew
	}
	check(1, allNew && tree.Size() == 6, "the prompt's six words are all inserted as new")

	allFound := true
	for _, w := range promptWords {
		allFound = allFound && tree.Search(w)
	}
	check(2, allFound, "every inserted word is found")

	absent := []string{"co", "cod", "codes", "b", "a", "wa", "w", "x", "cat", "zebra", "wars", "web"}
	wronglyFound := []string{}
	for _, w := range absent {
		if tree.Search(w) {
			wronglyFound = append(wronglyFound, w)
		}
	}
	check(3, len(wronglyFound) == 0,
		fmt.Sprintf("prefixes and unrelated words are not found | Wrongly found: %v", wronglyFound))

	check(4, shapeMatchesPrompt(tree), "the tree has exactly the prompt's shape (b, o, w under c; cob hangs LEFT "+
		"of the d in cod; 'we' is the RIGHT sibling of the a in war)")

	again, _ := tree.Insert("code")
	check(5, !again && tree.Size() == 6, "inserting a word again is a no-op that reports false")
	tree.Insert("codes")
	tree.Insert("co")
	check(6, tree.Search("co") && tree.Search("code") && tree.Search("codes") && !tree.Search("cod") &&
		tree.Size() == 8,
		"words that are prefixes of each other coexist (co, code, codes) while the unstored 'cod' is still "+
			"absent")

	check(7, slices.Equal(tree.StartsWith("co"), []string{"co", "cob", "code", "codes"}) &&
		slices.Equal(tree.StartsWith("w"), []string{"war", "we"}) && len(tree.StartsWith("zz")) == 0,
		fmt.Sprintf("prefix listing in alphabetical order | Got: %v", tree.StartsWith("co")))
	check(8, slices.Equal(tree.StartsWith(""), []string{"ax", "be", "co", "cob", "code", "codes", "war", "we"}),
		"the empty prefix lists every word, sorted")

	// The Java test also passes null, which a Go string cannot be; only "" remains (nearest case).
	notRaised := []string{}
	badWords := []string{""}
	for _, bad := range badWords {
		if _, err := tree.Insert(bad); err == nil {
			notRaised = append(notRaised, bad)
		}
	}
	check(9, len(notRaised) == 0 && !tree.Search("") && !NewTernarySearchTree().Search("x"),
		"empty words return an error on insert; searching an empty tree or for \"\" is just false")

	rng := rand.New(rand.NewSource(155))
	bad := 0
	for round := 0; round < 300; round++ {
		count := rng.Intn(26)
		random := NewTernarySearchTree()
		set := map[string]bool{}
		for i := 0; i < count; i++ {
			word := randomWord(rng, 1+rng.Intn(5))
			random.Insert(word)
			set[word] = true
		}
		stored := make([]string, 0, len(set))
		for w := range set {
			stored = append(stored, w)
		}
		sort.Strings(stored)
		probes := []string{}
		for i := 0; i < 40; i++ {
			probes = append(probes, randomWord(rng, 1+rng.Intn(6)))
		}
		prefix := probes[rng.Intn(len(probes))]
		ok := random.Size() == len(stored)
		for _, p := range probes {
			ok = ok && random.Search(p) == set[p]
		}
		ok = ok && slices.Equal(random.StartsWith(""), stored)
		expectedWithPrefix := []string{}
		for _, w := range stored {
			if strings.HasPrefix(w, prefix) {
				expectedWithPrefix = append(expectedWithPrefix, w)
			}
		}
		ok = ok && slices.Equal(random.StartsWith(prefix), expectedWithPrefix)
		if !ok {
			bad++
		}
	}
	check(10, bad == 0, fmt.Sprintf("300 seeded random dictionaries: size, search, prefix listing and full listing "+
		"all match a sorted set | Bad: %d", bad))

	longTree := NewTernarySearchTree()
	longWord := strings.Repeat("a", 50000)
	longTree.Insert(longWord)
	check(11, longTree.Search(longWord) && !longTree.Search(strings.Repeat("a", 49999)),
		"a 50000-letter word (no recursion)")

	if failures > 0 {
		os.Exit(1)
	}
}
