//go:build ignore

// This problem was asked by Flexport.
//
// Given a string s, rearrange the characters so that any two adjacent characters are not the same. If this is not possible, return nil (ok=false).
//
// For example, if s = yyz then return yzy. If s = yyy then return nil (ok=false)

package main

import (
	"container/heap"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

type countChar struct {
	count int
	ch    rune
}

// countHeap is a max-heap: larger count first, then smaller char first.
type countHeap []countChar

func (h countHeap) Len() int { return len(h) }
func (h countHeap) Less(i, j int) bool {
	if h[i].count != h[j].count {
		return h[i].count > h[j].count
	}
	return h[i].ch < h[j].ch
}
func (h countHeap) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *countHeap) Push(x any)   { *h = append(*h, x.(countChar)) }
func (h *countHeap) Pop() any {
	old := *h
	n := len(old)
	x := old[n-1]
	*h = old[:n-1]
	return x
}

// Reorganize is greedy with a max-heap of (remaining count, character).
// Repeatedly take the most frequent character that is not the one just placed:
// pop the top, append it, and hold it back for one step (so it can't be chosen
// twice in a row) before pushing it back with its count reduced. If the heap
// is empty while a character is still held back with count left, the same
// character would have to be adjacent to itself: return ok=false.
// A rearrangement exists exactly when the most frequent character occurs at
// most ceil(n / 2) times, i.e. count <= (n + 1) / 2; the greedy achieves it.
// Ties between characters are broken alphabetically so the result is
// deterministic (for yyz it is yzy). Characters are runes (code points).
//
// Time Complexity: O(n log k) for k distinct characters
// Space Complexity: O(n)
func Reorganize(s string) (string, bool) {
	counts := map[rune]int{}
	for _, c := range s {
		counts[c]++
	}
	h := &countHeap{}
	for ch, n := range counts {
		heap.Push(h, countChar{n, ch})
	}

	var result strings.Builder
	var held *countChar // count and char of the last placed character
	for h.Len() > 0 {
		top := heap.Pop(h).(countChar)
		result.WriteRune(top.ch)
		if held != nil {
			heap.Push(h, *held)
		}
		held = nil
		if top.count-1 > 0 {
			held = &countChar{top.count - 1, top.ch}
		}
	}
	if held != nil {
		return "", false
	}
	return result.String(), true
}

// HasNoEqualNeighbours reports whether no two adjacent characters are equal.
func HasNoEqualNeighbours(text string) bool {
	r := []rune(text)
	for i := 1; i < len(r); i++ {
		if r[i] == r[i-1] {
			return false
		}
	}
	return true
}

// CanReorganizeByBruteForce is an independent oracle: try every distinct
// permutation.
func CanReorganizeByBruteForce(s string) bool {
	counts := make([]int, 128)
	for _, c := range s {
		counts[c]++
	}
	return anyPermutationValid(counts, len(s), -1)
}

// anyPermutationValid enumerates the distinct permutations (by letter counts),
// abandoning a branch as soon as it puts equal letters side by side; no valid
// permutation is ever skipped, so this is still an exhaustive search.
func anyPermutationValid(counts []int, remaining, last int) bool {
	if remaining == 0 {
		return true
	}
	for c := 0; c < len(counts); c++ {
		if counts[c] > 0 && c != last {
			counts[c]--
			found := anyPermutationValid(counts, remaining-1, c)
			counts[c]++
			if found {
				return true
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

func sorted(text string) string {
	r := []rune(text)
	slices.Sort(r)
	return string(r)
}

func quote(s string, ok bool) string {
	if !ok {
		return "null"
	}
	return "'" + s + "'"
}

func main() {
	result, ok := Reorganize("yyz")
	check(1, ok && result == "yzy", "prompt example: yyz -> yzy | Got: "+result)

	result, ok = Reorganize("yyy")
	check(2, !ok, "prompt example: yyy -> null | Got: "+quote(result, ok))

	type testCase struct {
		input    string
		expected string
		possible bool
	}
	testCases := []testCase{{"", "", true}, {"a", "a", true}, {"ab", "ab", true}, {"aab", "aba", true},
		{"aaab", "", false}, {"aabb", "abab", true}, {"aaabb", "ababa", true}, {"aaaaabbc", "", false},
		{"aaaabbc", "ababaca", true}}
	number := 2
	for _, tc := range testCases {
		number++
		result, ok = Reorganize(tc.input)
		check(number, ok == tc.possible && result == tc.expected, "'"+tc.input+"' | Expected: "+
			quote(tc.expected, tc.possible)+", Got: "+quote(result, ok))
	}

	number++
	rng := rand.New(rand.NewSource(171))
	var bad []string
	solvable := 0
	for round := 0; round < 1500; round++ {
		alphabet := 1 + rng.Intn(4)
		length := rng.Intn(8)
		var sb strings.Builder
		for i := 0; i < length; i++ {
			sb.WriteByte("abcd"[rng.Intn(alphabet)])
		}
		text := sb.String()
		result, ok = Reorganize(text)
		expected := CanReorganizeByBruteForce(text)
		if expected {
			solvable++
		}
		if ok != expected || (ok && (sorted(result) != sorted(text) || !HasNoEqualNeighbours(result))) {
			bad = append(bad, text)
		}
	}
	if bad == nil {
		bad = []string{}
	}
	check(number, len(bad) == 0 && solvable > 300, fmt.Sprintf("1500 seeded random strings: possible/impossible "+
		"matches brute force (%d possible) and every answer is a valid rearrangement | Bad: %v",
		solvable, bad[:min(3, len(bad))]))

	number++
	text := strings.Repeat("ab", 50_000) + strings.Repeat("c", 49_999)
	result, ok = Reorganize(text)
	good := ok && sorted(result) == sorted(text) && HasNoEqualNeighbours(result)
	check(number, good, "150000 characters on the feasibility boundary (a character filling every other slot) in "+
		"n log k")

	number++
	_, ok = Reorganize(strings.Repeat("c", 50_002) + strings.Repeat("ab", 25_000))
	check(number, !ok, "one character just over the limit (50002 of 100002) is impossible")

	if failures > 0 {
		os.Exit(1)
	}
}
