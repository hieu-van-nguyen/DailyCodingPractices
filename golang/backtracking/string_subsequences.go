//go:build ignore

// This problem was asked by Microsoft.
//
// Given a string, generate all possible subsequences of the string.
//
// For example, given the string xyz, return an array or set with the following strings:
//
// ```
// x
// y
// z
// xy
// xz
// yz
// xyz
// ```
//
// Note that zx is not a valid subsequence since it is not in the order of the given string.

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// Subsequences: a subsequence keeps some of the characters in their original order, so it is a choice of
// positions: for each length 1..n take every combination of that many positions (generated in increasing
// position order, which preserves the string's order). Results come out by length, then left to right,
// exactly as listed in the prompt for "xyz".
//
// The empty subsequence is left out, as in the prompt. When characters repeat ("aab") different position
// sets can spell the same text, so duplicates are dropped, keeping the first occurrence; the result is the
// list of DISTINCT non-empty subsequences. A string of n different characters has 2^n - 1 of them, so n
// beyond about 20 is impractical. Characters are runes (code points).
//
// Time Complexity: O(n * 2^n)
// Space Complexity: O(n * 2^n) for the result
func Subsequences(s string) []string {
	chars := []rune(s)
	n := len(chars)
	seen := map[string]struct{}{}
	var order []string // insertion order, like Java's LinkedHashSet
	for length := 1; length <= n; length++ {
		positions := make([]int, length)
		for i := range positions {
			positions[i] = i
		}
		for {
			text := make([]rune, 0, length)
			for _, position := range positions {
				text = append(text, chars[position])
			}
			key := string(text)
			if _, ok := seen[key]; !ok {
				seen[key] = struct{}{}
				order = append(order, key)
			}

			// advance to the next combination of positions in lexicographic order
			i := length - 1
			for i >= 0 && positions[i] == n-length+i {
				i--
			}
			if i < 0 {
				break
			}
			positions[i]++
			for j := i + 1; j < length; j++ {
				positions[j] = positions[j-1] + 1
			}
		}
	}
	return order
}

// SubsequencesByBitmask is an independent oracle: every bitmask over the positions selects one subsequence;
// collect the distinct non-empty ones as a set. Requires at most 30 characters.
func SubsequencesByBitmask(s string) (map[string]struct{}, error) {
	chars := []rune(s)
	if len(chars) > 30 {
		return nil, errors.New("string too long for the bitmask oracle")
	}
	result := map[string]struct{}{}
	for mask := 1; mask < 1<<len(chars); mask++ {
		var text []rune
		for i := range chars {
			if mask>>i&1 == 1 {
				text = append(text, chars[i])
			}
		}
		result[string(text)] = struct{}{}
	}
	return result, nil
}

// IsSubsequence reports whether candidate's characters appear in s in the same order.
func IsSubsequence(candidate, s string) bool {
	c := []rune(candidate)
	next := 0
	for _, ch := range s {
		if next >= len(c) {
			break
		}
		if ch == c[next] {
			next++
		}
	}
	return next == len(c)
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

// listStr formats a string slice like Java's List.toString: [a, b, c].
func listStr(items []string) string {
	return "[" + strings.Join(items, ", ") + "]"
}

func setEqualsSlice(set map[string]struct{}, items []string) bool {
	other := map[string]struct{}{}
	for _, it := range items {
		other[it] = struct{}{}
	}
	if len(set) != len(other) {
		return false
	}
	for k := range set {
		if _, ok := other[k]; !ok {
			return false
		}
	}
	return true
}

func main() {
	result := Subsequences("xyz")
	check(1, slices.Equal(result, []string{"x", "y", "z", "xy", "xz", "yz", "xyz"}),
		"prompt example in the prompt's order | Got: "+listStr(result))

	check(2, !slices.Contains(result, "zx") && !IsSubsequence("zx", "xyz") && IsSubsequence("xz", "xyz"),
		"zx is not a subsequence (order matters)")

	texts := []string{"", "a", "ab", "aa", "aab"}
	expected := [][]string{{}, {"a"}, {"a", "b", "ab"}, {"a", "aa"}, {"a", "b", "aa", "ab", "aab"}}
	number := 2
	for i := range texts {
		number++
		got := Subsequences(texts[i])
		check(number, slices.Equal(got, expected[i]),
			fmt.Sprintf("'%s' | Expected: %s, Got: %s", texts[i], listStr(expected[i]), listStr(got)))
	}

	number++
	var sizes []int
	sizesOk := true
	for n := 0; n <= 10; n++ {
		size := len(Subsequences("abcdefghij"[:n]))
		sizes = append(sizes, size)
		sizesOk = sizesOk && size == (1<<n)-1
	}
	check(number, sizesOk, fmt.Sprintf("n distinct characters give 2^n - 1 subsequences (n = 0..10) | Got: %v", sizes))

	number++
	rng := rand.New(rand.NewSource(185))
	var bad []string
	for round := 0; round < 500; round++ {
		var sb strings.Builder
		length := rng.Intn(10)
		for i := 0; i < length; i++ {
			sb.WriteByte("abc"[rng.Intn(3)])
		}
		text := sb.String()
		subs := Subsequences(text)
		oracle, err := SubsequencesByBitmask(text)
		ok := err == nil && setEqualsSlice(oracle, subs) && len(subs) == len(oracle)
		for _, sub := range subs {
			ok = ok && IsSubsequence(sub, text)
		}
		if !ok {
			bad = append(bad, text)
		}
	}
	if len(bad) > 3 {
		bad = bad[:3]
	}
	check(number, len(bad) == 0, "500 seeded random strings (many repeated letters): the same set as the "+
		"bitmask method, no duplicates, and every item is a real subsequence | Bad: "+listStr(bad))

	number++
	eight := Subsequences("abcdefgh")
	sorted := true
	for i := 1; i < len(eight); i++ {
		sorted = sorted && len(eight[i-1]) <= len(eight[i])
	}
	check(number, sorted, "results are ordered by length")

	if failures > 0 {
		os.Exit(1)
	}
}
