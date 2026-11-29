//go:build ignore

// This problem was asked by IBM.
//
// Given a string with repeated characters, rearrange the string so that no
// two adjacent characters are the same. If this is not possible, return
// nil (ok=false).
//
// For example, given "aaabbc", you could return "ababac". Given "aaab",
// return nil (ok=false)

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

// RearrangeNoAdjacent is greedy with a max-heap of (remaining count,
// character). Each step takes the most frequent character that is not the one
// just placed: pop the top, append it, and hold it OUT of the heap for one
// step so it cannot be chosen twice in a row; the character held from the
// previous step goes back in. Always spending the most frequent letter first
// keeps the remaining counts as even as possible, so a valid arrangement is
// found exactly when one exists. If the heap is empty while a held character
// still has copies left, only that character remains and it would have to sit
// next to itself, so the answer is ok=false.
//
// Ties between equal counts are broken alphabetically, which gives the
// prompt's "ababac" for "aaabbc". Characters are runes (code points).
//
// Time Complexity: O(n log k) for k distinct characters
// Space Complexity: O(k)
func RearrangeNoAdjacent(s string) (string, bool) {
	counts := map[rune]int{}
	for _, c := range s {
		counts[c]++
	}
	h := &countHeap{}
	for ch, n := range counts {
		heap.Push(h, countChar{n, ch})
	}

	var result strings.Builder
	var held *countChar // skipped this step
	for h.Len() > 0 || held != nil {
		if h.Len() == 0 {
			return "", false // only the held character is left
		}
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
	return result.String(), true
}

// CanRearrange is an independent feasibility rule: the most common character
// may fill at most every other slot.
func CanRearrange(s string) bool {
	if s == "" {
		return true
	}
	counts := map[rune]int{}
	maxCount := 0
	n := 0
	for _, c := range s {
		counts[c]++
		maxCount = max(maxCount, counts[c])
		n++
	}
	return maxCount <= (n+1)/2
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

func noEqualNeighbours(text string) bool {
	r := []rune(text)
	for i := 1; i < len(r); i++ {
		if r[i] == r[i-1] {
			return false
		}
	}
	return true
}

func sorted(text string) string {
	r := []rune(text)
	slices.Sort(r)
	return string(r)
}

func valid(original, result string) bool {
	return sorted(result) == sorted(original) && noEqualNeighbours(result)
}

// existsByPermutations is an exhaustive search over the distinct permutations
// of s (counts-based; adjacency checked as they are built).
func existsByPermutations(s string) bool {
	counts := make([]int, 128)
	for _, c := range s {
		counts[c]++
	}
	return search(counts, len(s), -1)
}

func search(counts []int, remaining, last int) bool {
	if remaining == 0 {
		return true
	}
	for c := 0; c < len(counts); c++ {
		if counts[c] > 0 && c != last {
			counts[c]--
			found := search(counts, remaining-1, c)
			counts[c]++
			if found {
				return true
			}
		}
	}
	return false
}

func firstThree(list []string) []string {
	return list[:min(3, len(list))]
}

func main() {
	result, ok := RearrangeNoAdjacent("aaabbc")
	check(1, ok && result == "ababac", "prompt example | Expected: ababac, Got: "+result)

	result, ok = RearrangeNoAdjacent("aaab")
	check(2, !ok, fmt.Sprintf("prompt example, impossible | Expected: nil, Got: %q (ok=%v)", result, ok))

	result, ok = RearrangeNoAdjacent("")
	check(3, ok && result == "", "empty string")
	result, ok = RearrangeNoAdjacent("a")
	check(4, ok && result == "a", "single character")
	_, ok = RearrangeNoAdjacent("aa")
	check(5, !ok, "two equal characters | Expected: nil")

	result, ok = RearrangeNoAdjacent("aab")
	check(6, ok && result == "aba", "the tightest possible fit | Expected: aba, Got: "+result)

	result, ok = RearrangeNoAdjacent("abcabc")
	check(7, ok && valid("abcabc", result), "already balanced | Got: "+result)

	bad := []string{}
	for _, letters := range []string{"ab", "abc"} {
		for length := 0; length < 8; length++ {
			total := 1
			for i := 0; i < length; i++ {
				total *= len(letters)
			}
			for code := 0; code < total; code++ {
				var sb strings.Builder
				rest := code
				for i := 0; i < length; i++ {
					sb.WriteByte(letters[rest%len(letters)])
					rest /= len(letters)
				}
				s := sb.String()
				r, rok := RearrangeNoAdjacent(s)
				exists := existsByPermutations(s)
				if exists != rok || (rok && !valid(s, r)) {
					bad = append(bad, s)
				}
			}
		}
	}
	check(8, len(bad) == 0, fmt.Sprintf("every string up to length 7 over 'ab' and 'abc' agrees with an exhaustive "+
		"search over permutations | Bad: %v", firstThree(bad)))

	rng := rand.New(rand.NewSource(51))
	bad = []string{}
	possible := 0
	for round := 0; round < 500; round++ {
		var sb strings.Builder
		length := rng.Intn(31)
		for i := 0; i < length; i++ {
			sb.WriteByte("abcde"[rng.Intn(5)])
		}
		s := sb.String()
		r, rok := RearrangeNoAdjacent(s)
		if rok {
			possible++
		}
		if rok != CanRearrange(s) || (rok && !valid(s, r)) {
			bad = append(bad, s)
		}
	}
	check(9, len(bad) == 0, fmt.Sprintf("500 seeded random strings agree with the max-count <= ceil(n/2) rule (%d "+
		"possible) | Bad: %v", possible, firstThree(bad)))

	// A large input on the feasibility boundary.
	var big strings.Builder
	for i := 0; i < 100_000; i++ {
		if i%2 == 0 {
			big.WriteByte('a')
		} else {
			big.WriteByte('b')
		}
	}
	big.WriteString(strings.Repeat("c", 99_999))
	bigResult, bigOk := RearrangeNoAdjacent(big.String())
	check(10, bigOk && valid(big.String(), bigResult),
		"199999 characters near the feasibility boundary are rearranged validly")

	if failures > 0 {
		os.Exit(1)
	}
}
