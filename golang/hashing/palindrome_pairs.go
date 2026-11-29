//go:build ignore

// This problem was asked by Airbnb.
//
// Given a list of words, find all pairs of unique indices such that the
// concatenation of the two words is a palindrome.
//
// For example, given the list ["code", "edoc", "da", "d"], return
// [(0, 1), (1, 0), (2, 3)]
//
// (Each pair is returned as a [2]int{i, j}; the result slice is sorted.)

package main

import (
	"fmt"
	"math/rand"
	"os"
	"sort"
	"strings"
)

func isPalindrome(s string) bool {
	for i, j := 0, len(s)-1; i < j; i, j = i+1, j-1 {
		if s[i] != s[j] {
			return false
		}
	}
	return true
}

// reverse reverses a string byte by byte (the words are ASCII).
func reverse(s string) string {
	b := []byte(s)
	for i, j := 0, len(b)-1; i < j; i, j = i+1, j-1 {
		b[i], b[j] = b[j], b[i]
	}
	return string(b)
}

// PalindromePairs returns all ordered index pairs whose word concatenation is a palindrome.
//
// Pairs are ordered: (i, j) means words[i] + words[j] is a palindrome, and both (0, 1) and (1, 0) are
// reported when both orders work. The words are assumed distinct (a duplicate word would collapse in the
// lookup table).
//
// For each word, try every split into (left, right). If left is itself a palindrome, then any
// other word equal to reverse(right), placed before this word, completes a palindrome:
// reverse(right) + left + right. Symmetrically, if right is a palindrome, a word equal to
// reverse(left) placed after works: left + right + reverse(left). The lookup is a hash map from
// word to index, so each candidate is O(1). Results are collected in a set (some pairs are
// discovered from both sides) and returned sorted.
//
// Time Complexity: O(n * k^2), where k is the maximum word length
// Space Complexity: O(n * k)
func PalindromePairs(words []string) [][2]int {
	indexOf := map[string]int{}
	for i, w := range words {
		indexOf[w] = i
	}
	pairs := map[[2]int]struct{}{}

	for i, word := range words {
		for cut := 0; cut <= len(word); cut++ {
			left := word[:cut]
			right := word[cut:]
			if isPalindrome(left) {
				if j, ok := indexOf[reverse(right)]; ok && j != i {
					pairs[[2]int{j, i}] = struct{}{}
				}
			}
			if isPalindrome(right) {
				if j, ok := indexOf[reverse(left)]; ok && j != i {
					pairs[[2]int{i, j}] = struct{}{}
				}
			}
		}
	}
	return sortedPairs(pairs)
}

// PalindromePairsBruteForce is an independent O(n^2 * k) oracle used only to cross-check small inputs.
func PalindromePairsBruteForce(words []string) [][2]int {
	pairs := map[[2]int]struct{}{}
	for i := range words {
		for j := range words {
			if i != j && isPalindrome(words[i]+words[j]) {
				pairs[[2]int{i, j}] = struct{}{}
			}
		}
	}
	return sortedPairs(pairs)
}

func sortedPairs(set map[[2]int]struct{}) [][2]int {
	result := make([][2]int, 0, len(set))
	for p := range set {
		result = append(result, p)
	}
	sort.Slice(result, func(a, b int) bool {
		if result[a][0] != result[b][0] {
			return result[a][0] < result[b][0]
		}
		return result[a][1] < result[b][1]
	})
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

func show(pairs [][2]int) string {
	var sb strings.Builder
	sb.WriteString("[")
	for i, p := range pairs {
		if i > 0 {
			sb.WriteString(", ")
		}
		fmt.Fprintf(&sb, "(%d, %d)", p[0], p[1])
	}
	sb.WriteString("]")
	return sb.String()
}

func main() {
	inputs := [][]string{
		{"code", "edoc", "da", "d"},
		{},
		{"a"},
		{"abc"},
		{"bat", "tab", "cat"},
		{"abcd", "dcba", "lls", "s", "sssll"},
		{"a", ""},       // the empty word pairs with any palindrome, both orders
		{"race", "car"}, // only one direction works: racecar, not carrace
	}
	expecteds := []string{"[(0, 1), (1, 0), (2, 3)]", "[]", "[]", "[]", "[(0, 1), (1, 0)]",
		"[(0, 1), (1, 0), (2, 4), (3, 2)]", "[(0, 1), (1, 0)]", "[(0, 1)]"}

	number := 0
	for i := range inputs {
		number++
		result := show(PalindromePairs(inputs[i]))
		check(number, result == expecteds[i], fmt.Sprintf("words=[%s] | Expected: %s, Got: %s", strings.Join(inputs[i], ", "), expecteds[i], result))
	}

	number++
	rng := rand.New(rand.NewSource(8))
	mismatches := 0
	alphabet := "ab"
	for round := 0; round < 300; round++ {
		pool := map[string]struct{}{}
		draws := rng.Intn(9)
		for d := 0; d < draws; d++ {
			var sb strings.Builder
			length := rng.Intn(5)
			for c := 0; c < length; c++ {
				sb.WriteByte(alphabet[rng.Intn(len(alphabet))])
			}
			pool[sb.String()] = struct{}{}
		}
		words := make([]string, 0, len(pool))
		for w := range pool {
			words = append(words, w)
		}
		sort.Strings(words) // fixed order before the seeded shuffle keeps runs reproducible
		rng.Shuffle(len(words), func(a, b int) { words[a], words[b] = words[b], words[a] })
		if show(PalindromePairs(words)) != show(PalindromePairsBruteForce(words)) {
			mismatches++
		}
	}
	check(number, mismatches == 0, fmt.Sprintf("300 seeded random distinct-word lists match the brute-force oracle | Mismatches: %d", mismatches))

	if failures > 0 {
		os.Exit(1)
	}
}
