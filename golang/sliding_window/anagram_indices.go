//go:build ignore

// This problem was asked by Google.
//
// Given a word W and a string S, find all starting indices in S which are
// anagrams of W.
//
// For example, given that W is "ab", and S is "abxaba", return 0, 3, and 4.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// FindAnagramIndices uses a fixed-size sliding window of length len(W) over S. Keep a character count for the
// window and update it incrementally (add the entering character, drop the leaving one) instead of recounting from
// scratch; the window is an anagram whenever its counts equal W's. Zero counts are removed so map equality compares
// only real entries. Characters are runes (Unicode code points; Java used UTF-16 chars).
//
// An empty W has no meaningful anagram positions, so it returns an empty list.
//
// Time Complexity: O(n * k) in the worst case where k is the number of distinct characters (each step
// compares two small count tables)
// Space Complexity: O(k)
func FindAnagramIndices(w, s string) []int {
	wr, sr := []rune(w), []rune(s)
	size := len(wr)
	indices := []int{}
	if size == 0 || size > len(sr) {
		return indices
	}

	need := map[rune]int{}
	for i := 0; i < size; i++ {
		need[wr[i]]++
	}
	window := map[rune]int{}
	for i := 0; i < size; i++ {
		window[sr[i]]++
	}

	for start := 0; start <= len(sr)-size; start++ {
		if start > 0 {
			leaving := sr[start-1]
			window[leaving]--
			if window[leaving] == 0 {
				delete(window, leaving)
			}
			window[sr[start+size-1]]++
		}
		if sameCounts(window, need) {
			indices = append(indices, start)
		}
	}
	return indices
}

func sameCounts(a, b map[rune]int) bool {
	if len(a) != len(b) {
		return false
	}
	for k, v := range a {
		if bv, ok := b[k]; !ok || bv != v {
			return false
		}
	}
	return true
}

// FindAnagramIndicesBySorting is an independent oracle: sort every window and compare it with the sorted word.
func FindAnagramIndicesBySorting(w, s string) []int {
	indices := []int{}
	wr, sr := []rune(w), []rune(s)
	size := len(wr)
	if size == 0 || size > len(sr) {
		return indices
	}
	sortedW := slices.Clone(wr)
	slices.Sort(sortedW)
	for start := 0; start+size <= len(sr); start++ {
		window := slices.Clone(sr[start : start+size])
		slices.Sort(window)
		if slices.Equal(window, sortedW) {
			indices = append(indices, start)
		}
	}
	return indices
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
	ws := []string{"ab", "aa", "abc", "", "a", "abc", "ab"}
	ss := []string{"abxaba", "aaaa", "ab", "abc", "", "cbaebabacd", "abab"}
	expecteds := [][]int{
		{0, 3, 4},
		{0, 1, 2}, // overlapping matches
		{},        // W longer than S
		{},
		{},
		{0, 6},
		{0, 1, 2},
	}

	number := 0
	for i := range ws {
		number++
		result := FindAnagramIndices(ws[i], ss[i])
		check(number, slices.Equal(result, expecteds[i]),
			fmt.Sprintf("W=\"%s\", S=\"%s\" | Expected: %v, Got: %v", ws[i], ss[i], expecteds[i], result))
	}

	// Extra (Java): seeded random strings match the sort-every-window oracle.
	number++
	rng := rand.New(rand.NewSource(33))
	bad := 0
	for round := 0; round < 1000; round++ {
		var w, s []byte
		wl := rng.Intn(5)
		sl := rng.Intn(16)
		for i := 0; i < wl; i++ {
			w = append(w, byte('a'+rng.Intn(3)))
		}
		for i := 0; i < sl; i++ {
			s = append(s, byte('a'+rng.Intn(3)))
		}
		if !slices.Equal(FindAnagramIndices(string(w), string(s)), FindAnagramIndicesBySorting(string(w), string(s))) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("1000 seeded random strings match sorting every window | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
