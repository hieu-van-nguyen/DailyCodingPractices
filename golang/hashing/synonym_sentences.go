//go:build ignore

// This problem was asked by Google.
//
// You are given a set of synonyms, such as (big, large) and (eat, consume).
//
// Using this set, determine if two sentences with the same number of words
// are equivalent.
//
// For example, the following two sentences are equivalent:
//
// "He wants to eat food."
// "He wants to consume food."
// Note that the synonyms (a, b) and (a, c) do not necessarily imply (b, c):
// consider the case of (coach, bus) and (coach, teacher).
//
// Follow-up: what if we can assume that (a, b) and (a, c) do in fact imply (b,
// c)?
//
// (Synonym pairs are passed as a [][2]string; EquivalentTransitive answers the follow-up.)

package main

import (
	"fmt"
	"math/rand"
	"os"
	"regexp"
	"strings"
)

var wordPattern = regexp.MustCompile(`[a-z0-9']+`)

// WordsOf returns the lower-cased words of a sentence; punctuation is dropped ("food." is "food").
func WordsOf(sentence string) []string {
	words := wordPattern.FindAllString(strings.ToLower(sentence), -1)
	if words == nil {
		words = []string{}
	}
	return words
}

// pairKey is an unordered pair key: the two lower-cased words in sorted order.
func pairKey(a, b string) [2]string {
	if a <= b {
		return [2]string{a, b}
	}
	return [2]string{b, a}
}

func pairSet(synonyms [][2]string) map[[2]string]struct{} {
	result := map[[2]string]struct{}{}
	for _, pair := range synonyms {
		result[pairKey(strings.ToLower(pair[0]), strings.ToLower(pair[1]))] = struct{}{}
	}
	return result
}

// Equivalent reports whether two sentences are equivalent under the given synonym pairs.
//
// Two sentences are equivalent when they have the same number of words and, position by position, the two
// words are identical or are listed together as a synonym pair. Synonymy here is NOT transitive: with
// (coach, bus) and (coach, teacher), "bus" and "teacher" are not synonyms of each other, so only the listed
// pairs count. The pairs are kept in a set of unordered pairs so each check is O(1), and the relation is
// symmetric ((a, b) also means (b, a)). Case and punctuation are ignored.
//
// Time Complexity: O(S + n), S = number of synonym pairs, n = words
// Space Complexity: O(S)
func Equivalent(first, second string, synonyms [][2]string) bool {
	pairs := pairSet(synonyms)
	a := WordsOf(first)
	b := WordsOf(second)
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		x, y := a[i], b[i]
		if x != y {
			if _, ok := pairs[pairKey(x, y)]; !ok {
				return false
			}
		}
	}
	return true
}

type unionFind struct {
	parent map[string]string
}

func newUnionFind() *unionFind {
	return &unionFind{parent: map[string]string{}}
}

func (u *unionFind) find(item string) string {
	if _, ok := u.parent[item]; !ok {
		u.parent[item] = item
	}
	root := item
	for u.parent[root] != root {
		root = u.parent[root]
	}
	current := item
	for u.parent[current] != root {
		next := u.parent[current]
		u.parent[current] = root
		current = next
	}
	return root
}

func (u *unionFind) union(a, b string) {
	u.parent[u.find(a)] = u.find(b)
}

// EquivalentTransitive answers the follow-up.
//
// If (a, b) and (a, c) imply (b, c), synonymy is an equivalence relation, so words fall into
// groups of mutual synonyms. A union-find structure merges the words of every pair into one group
// (near-constant time per operation, no graph search needed), and two words match when they have the same
// group representative. Everything else is as above.
//
// Time Complexity: O((S + n) * alpha)
// Space Complexity: O(S)
func EquivalentTransitive(first, second string, synonyms [][2]string) bool {
	groups := newUnionFind()
	for _, pair := range synonyms {
		groups.union(strings.ToLower(pair[0]), strings.ToLower(pair[1]))
	}
	xWords := WordsOf(first)
	yWords := WordsOf(second)
	if len(xWords) != len(yWords) {
		return false
	}
	for i := range xWords {
		x, y := xWords[i], yWords[i]
		if x != y && groups.find(x) != groups.find(y) {
			return false
		}
	}
	return true
}

// EquivalentByGraphSearch is an independent oracle: build the synonym graph and either look at direct
// neighbours or search for a path.
func EquivalentByGraphSearch(first, second string, synonyms [][2]string, transitive bool) bool {
	graph := map[string]map[string]struct{}{}
	add := func(from, to string) {
		if graph[from] == nil {
			graph[from] = map[string]struct{}{}
		}
		graph[from][to] = struct{}{}
	}
	for _, pair := range synonyms {
		a := strings.ToLower(pair[0])
		b := strings.ToLower(pair[1])
		add(a, b)
		add(b, a)
	}
	a := WordsOf(first)
	b := WordsOf(second)
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if !related(graph, a[i], b[i], transitive) {
			return false
		}
	}
	return true
}

func related(graph map[string]map[string]struct{}, x, y string, transitive bool) bool {
	if x == y {
		return true
	}
	if !transitive {
		_, ok := graph[x][y]
		return ok
	}
	seen := map[string]struct{}{x: {}}
	stack := []string{x}
	for len(stack) > 0 {
		top := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		for neighbour := range graph[top] {
			if neighbour == y {
				return true
			}
			if _, ok := seen[neighbour]; !ok {
				seen[neighbour] = struct{}{}
				stack = append(stack, neighbour)
			}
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

func randomSentence(rng *rand.Rand, vocabulary []string) string {
	count := rng.Intn(4)
	var sb strings.Builder
	for i := 0; i < count; i++ {
		if i > 0 {
			sb.WriteString(" ")
		}
		sb.WriteString(vocabulary[rng.Intn(len(vocabulary))])
	}
	return sb.String()
}

func main() {
	synonyms := [][2]string{{"big", "large"}, {"eat", "consume"}}
	first := "He wants to eat food."
	second := "He wants to consume food."
	check(1, Equivalent(first, second, synonyms), "prompt example: eat / consume | Expected: true")
	check(2, Equivalent(second, first, synonyms), "the relation is symmetric")
	check(3, Equivalent("A big dog.", "A large dog.", synonyms) && !Equivalent("A big dog.", "A tiny dog.", synonyms),
		"big / large works, big / tiny does not")
	check(4, !Equivalent("He eats", "He eats food", synonyms), "different numbers of words are never equivalent")
	check(5, Equivalent("The BIG one!", "the Large ONE", synonyms), "case and punctuation are ignored")
	check(6, Equivalent("same words", "same words", nil) && Equivalent("", "", nil),
		"identical sentences need no synonyms; two empty sentences match")

	coach := [][2]string{{"coach", "bus"}, {"coach", "teacher"}}
	direct := Equivalent("take the bus", "take the teacher", coach)
	transitive := EquivalentTransitive("take the bus", "take the teacher", coach)
	check(7, !direct && transitive,
		"the prompt's coach example: bus / teacher are NOT equivalent directly, but are in the transitive follow-up")
	check(8, Equivalent("a coach", "a bus", coach) && Equivalent("a coach", "a teacher", coach) &&
		EquivalentTransitive("a bus", "a coach", coach),
		"the listed pairs themselves work in both versions")

	chain := [][2]string{{"a", "b"}, {"b", "c"}, {"c", "d"}}
	check(9, EquivalentTransitive("a", "d", chain) && !Equivalent("a", "d", chain),
		"a chain a-b-c-d links a and d only in the transitive version")

	rng := rand.New(rand.NewSource(152))
	vocabulary := make([]string, 8)
	for i := range vocabulary {
		vocabulary[i] = fmt.Sprintf("w%d", i)
	}
	bad := 0
	for round := 0; round < 1500; round++ {
		pairs := make([][2]string, rng.Intn(7))
		for p := range pairs {
			i := rng.Intn(len(vocabulary))
			j := rng.Intn(len(vocabulary) - 1)
			if j >= i {
				j++ // two distinct words, like sampling without replacement
			}
			pairs[p] = [2]string{vocabulary[i], vocabulary[j]}
		}
		s1 := randomSentence(rng, vocabulary)
		s2 := randomSentence(rng, vocabulary)
		if Equivalent(s1, s2, pairs) != EquivalentByGraphSearch(s1, s2, pairs, false) ||
			EquivalentTransitive(s1, s2, pairs) != EquivalentByGraphSearch(s1, s2, pairs, true) {
			bad++
		}
	}
	check(10, bad == 0, fmt.Sprintf("1500 seeded random sentence pairs: both versions match a graph-search oracle | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
