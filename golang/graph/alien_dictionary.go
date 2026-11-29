//go:build ignore

// This problem was asked by Airbnb.
//
// You come across a dictionary of sorted words in a language you've never
// seen before. Write a program that returns the correct order of letters in
// this language.
//
// For example, given ['xww', 'wxyz', 'wxyw', 'ywx', 'ywz'], you should
// return ['x', 'z', 'w', 'y']

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"sort"
	"strings"
)

// AlienOrder: each pair of ADJACENT words reveals at most one ordering fact: at the first position where they
// differ, the letter in the earlier word comes before the letter in the later one. Letters after that position
// say nothing. Collect these facts as edges, then topologically sort the letters (Kahn's algorithm). Letters
// never compared with anything are still part of the language and are placed by their first appearance in
// the words, which also decides ties between independent letters, so the output is deterministic.
//
// Returns an error for an impossible dictionary: a word followed by its own proper prefix ("abc" before "ab"
// can't be sorted), or facts that contradict each other (a cycle).
//
// Time Complexity: O(total characters)
// Space Complexity: O(alphabet size^2) in the worst case for edges
func AlienOrder(words []string) ([]rune, error) {
	position := map[rune]int{} // first-appearance order
	var letters []rune
	for _, word := range words {
		for _, ch := range word {
			if _, ok := position[ch]; !ok {
				position[ch] = len(position)
				letters = append(letters, ch)
			}
		}
	}
	after := map[rune]map[rune]struct{}{}
	inDegree := map[rune]int{}
	for _, ch := range letters {
		after[ch] = map[rune]struct{}{}
		inDegree[ch] = 0
	}

	for i := 0; i+1 < len(words); i++ {
		earlier := []rune(words[i])
		later := []rune(words[i+1])
		common := min(len(earlier), len(later))
		differed := false
		for j := 0; j < common; j++ {
			a := earlier[j]
			b := later[j]
			if a != b {
				if _, seen := after[a][b]; !seen {
					after[a][b] = struct{}{}
					inDegree[b]++
				}
				differed = true
				break
			}
		}
		if !differed && len(earlier) > len(later) {
			return nil, fmt.Errorf("\"%s\" cannot come before its own prefix \"%s\"", string(earlier), string(later))
		}
	}

	var queue []rune
	for _, ch := range letters {
		if inDegree[ch] == 0 {
			queue = append(queue, ch)
		}
	}
	order := []rune{}
	for head := 0; head < len(queue); head++ {
		ch := queue[head]
		order = append(order, ch)
		successors := make([]rune, 0, len(after[ch]))
		for next := range after[ch] {
			successors = append(successors, next)
		}
		sort.Slice(successors, func(x, y int) bool { return position[successors[x]] < position[successors[y]] })
		for _, next := range successors {
			inDegree[next]--
			if inDegree[next] == 0 {
				queue = append(queue, next)
			}
		}
	}

	if len(order) != len(letters) {
		return nil, fmt.Errorf("the ordering facts contradict each other")
	}
	return order, nil
}

// IsSortedUnder is an independent check: are the words in non-decreasing order when letters are ranked by order?
func IsSortedUnder(words []string, order []rune) bool {
	rank := map[rune]int{}
	for i, ch := range order {
		rank[ch] = i
	}
	for i := 0; i+1 < len(words); i++ {
		if compareByRank(words[i], words[i+1], rank) > 0 {
			return false
		}
	}
	return true
}

func compareInts(a, b int) int {
	if a < b {
		return -1
	}
	if a > b {
		return 1
	}
	return 0
}

// compareByRank is a lexicographic comparison of the rank sequences (a shorter prefix sorts first), like Python
// list comparison.
func compareByRank(a, b string, rank map[rune]int) int {
	ra, rb := []rune(a), []rune(b)
	common := min(len(ra), len(rb))
	for i := 0; i < common; i++ {
		if c := compareInts(rank[ra[i]], rank[rb[i]]); c != 0 {
			return c
		}
	}
	return compareInts(len(ra), len(rb))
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

// show prints letters like Java's List<Character>.toString().
func show(letters []rune) string {
	parts := make([]string, len(letters))
	for i, ch := range letters {
		parts[i] = string(ch)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func chars(s string) []rune {
	return []rune(s)
}

// order is AlienOrder for inputs known to be valid (nil on error).
func order(words []string) []rune {
	result, err := AlienOrder(words)
	if err != nil {
		return nil
	}
	return result
}

func main() {
	words := []string{"xww", "wxyz", "wxyw", "ywx", "ywz"}
	result := order(words)
	check(1, slices.Equal(result, chars("xzwy")), "prompt example | Expected: [x, z, w, y], Got: "+show(result))

	empty, err := AlienOrder([]string{})
	check(2, err == nil && len(empty) == 0, "no words")
	check(3, slices.Equal(order([]string{"abc"}), chars("abc")), "one word: letters in order of appearance")

	classic := []string{"wrt", "wrf", "er", "ett", "rftt"}
	result = order(classic)
	ok := slices.Equal(result, chars("wertf")) && IsSortedUnder(classic, result)
	check(4, ok, "classic example | Expected: [w, e, r, t, f], Got: "+show(result))

	result = order([]string{"abc", "abd"})
	check(5, slices.Equal(result, chars("abcd")), "only c < d is known; the rest keeps first-appearance order | Got: "+show(result))

	result = order([]string{"ab", "abc"})
	check(6, slices.Equal(result, chars("abc")), "a prefix may come before the longer word | Got: "+show(result))

	names := []string{"a word before its own prefix", "a cycle (a < b < a)", "a three-letter cycle"}
	impossible := [][]string{{"abc", "ab"}, {"ab", "ba", "ab"}, {"a", "b", "c", "a"}}
	for i := range impossible {
		_, err := AlienOrder(impossible[i])
		check(7+i, err != nil, names[i]+" returns an error")
	}

	rng := rand.New(rand.NewSource(45))
	bad := 0
	for round := 0; round < 400; round++ {
		shuffled := chars("abcdef")
		rng.Shuffle(len(shuffled), func(i, j int) { shuffled[i], shuffled[j] = shuffled[j], shuffled[i] })
		alphabet := slices.Clone(shuffled[:rng.Intn(6)+1])
		rank := map[rune]int{}
		for i, ch := range alphabet {
			rank[ch] = i
		}
		var generated []string
		seen := map[string]bool{}
		wordCount := rng.Intn(9)
		for w := 0; w < wordCount; w++ {
			var sb strings.Builder
			length := rng.Intn(4) + 1
			for c := 0; c < length; c++ {
				sb.WriteRune(alphabet[rng.Intn(len(alphabet))])
			}
			if word := sb.String(); !seen[word] {
				seen[word] = true
				generated = append(generated, word) // insertion order, like a LinkedHashSet
			}
		}
		sortedWords := slices.Clone(generated)
		sort.SliceStable(sortedWords, func(x, y int) bool { return compareByRank(sortedWords[x], sortedWords[y], rank) < 0 })
		got, err := AlienOrder(sortedWords)
		usedSet := map[rune]bool{}
		for _, w := range sortedWords {
			for _, ch := range w {
				usedSet[ch] = true
			}
		}
		used := make([]rune, 0, len(usedSet))
		for ch := range usedSet {
			used = append(used, ch)
		}
		slices.Sort(used)
		sortedOrder := slices.Clone(got)
		slices.Sort(sortedOrder)
		if err != nil || !slices.Equal(sortedOrder, used) || !IsSortedUnder(sortedWords, got) {
			bad++
		}
	}
	check(10, bad == 0, fmt.Sprintf("400 seeded random dictionaries: the order contains every letter and sorts the words | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
