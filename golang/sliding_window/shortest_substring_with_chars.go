//go:build ignore

// This problem was asked by Square.
//
// Given a string and a set of characters, return the shortest substring
// containing all the characters in the set.
//
// For example, given the string "figehaeci" and the set of characters
// {a, e, i}, you should return "aeci".
//
// If there is no substring containing all the characters in the set,
// return nil (ok = false).

package main

import (
	"fmt"
	"math/rand"
	"os"
	"sort"
	"strings"
)

// ShortestSubstring is a variable-size sliding window. Expand right one character at a time, tracking how
// many times each needed character appears in the window and how many distinct needed characters are
// currently covered (formed). Whenever every needed character is covered, record the window if it is the
// shortest so far, then shrink from left until coverage breaks, and keep expanding.
//
// An empty character set is trivially satisfied by the empty string. Ties for shortest return the leftmost
// window. Returns ok=false when no substring contains every character of the set. Characters are bytes
// (the inputs are ASCII).
//
// Time Complexity: O(n)
// Space Complexity: O(k), where k is the size of the character set
func ShortestSubstring(s string, chars map[byte]struct{}) (string, bool) {
	need := chars
	if len(need) == 0 {
		return "", true
	}

	counts := make(map[byte]int)
	formed := 0
	bestStart := -1
	bestEnd := -1
	left := 0

	for right := 0; right < len(s); right++ {
		ch := s[right]
		if _, ok := need[ch]; ok {
			counts[ch]++
			if counts[ch] == 1 {
				formed++
			}
		}

		for formed == len(need) {
			if bestStart < 0 || right-left+1 < bestEnd-bestStart {
				bestStart = left
				bestEnd = right + 1
			}
			leftCh := s[left]
			if _, ok := need[leftCh]; ok {
				counts[leftCh]--
				if counts[leftCh] == 0 {
					formed--
				}
			}
			left++
		}
	}

	if bestStart < 0 {
		return "", false
	}
	return s[bestStart:bestEnd], true
}

// ShortestSubstringBruteForce is an independent oracle: check every substring, shortest first, leftmost
// first.
func ShortestSubstringBruteForce(s string, chars map[byte]struct{}) (string, bool) {
	if len(chars) == 0 {
		return "", true
	}
	for length := 1; length <= len(s); length++ {
		for start := 0; start+length <= len(s); start++ {
			candidate := s[start : start+length]
			all := true
			for c := range chars {
				if strings.IndexByte(candidate, c) < 0 {
					all = false
					break
				}
			}
			if all {
				return candidate, true
			}
		}
	}
	return "", false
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

func charSet(chars ...byte) map[byte]struct{} {
	set := make(map[byte]struct{}, len(chars))
	for _, c := range chars {
		set[c] = struct{}{}
	}
	return set
}

// showSet formats like Java's TreeSet.toString: [a, e, i].
func showSet(set map[byte]struct{}) string {
	keys := make([]int, 0, len(set))
	for c := range set {
		keys = append(keys, int(c))
	}
	sort.Ints(keys)
	parts := make([]string, len(keys))
	for i, c := range keys {
		parts[i] = string(rune(c))
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

// showResult formats a (string, ok) result like Java's String/null concatenation.
func showResult(s string, ok bool) string {
	if !ok {
		return "null"
	}
	return s
}

func main() {
	strs := []string{"figehaeci", "abc", "a", "aab", "", "abc", "ADOBECODEBANC"}
	sets := []map[byte]struct{}{charSet('a', 'e', 'i'), charSet('z'), charSet('a'), charSet('a', 'b'), charSet('a'),
		charSet(), charSet('A', 'B', 'C')}
	expecteds := []string{"aeci", "", "a", "ab", "", "", "BANC"}
	expectedOk := []bool{true, false, true, true, false, true, true} // "aab" shrinks past the duplicate 'a'

	number := 0
	for i := range strs {
		number++
		result, ok := ShortestSubstring(strs[i], sets[i])
		pass := ok == expectedOk[i] && result == expecteds[i]
		check(number, pass, fmt.Sprintf("s=\"%s\", chars=%s | Expected: %s, Got: %s", strs[i], showSet(sets[i]),
			showResult(expecteds[i], expectedOk[i]), showResult(result, ok)))
	}

	// Extra: seeded random strings match the exhaustive oracle.
	number++
	rng := rand.New(rand.NewSource(61))
	bad := 0
	for round := 0; round < 1000; round++ {
		var sb strings.Builder
		length := rng.Intn(16)
		for i := 0; i < length; i++ {
			sb.WriteByte(byte('a' + rng.Intn(5)))
		}
		chars := make(map[byte]struct{})
		count := rng.Intn(4)
		for i := 0; i < count; i++ {
			chars[byte('a'+rng.Intn(5))] = struct{}{}
		}
		s := sb.String()
		got, gotOk := ShortestSubstring(s, chars)
		want, wantOk := ShortestSubstringBruteForce(s, chars)
		if gotOk != wantOk || got != want {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("1000 seeded random strings match the exhaustive oracle | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
