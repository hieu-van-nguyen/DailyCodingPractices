//go:build ignore

// This problem was asked by Microsoft.
//
// Given a string and a pattern, find the starting indices of all
// occurrences of the pattern in the string. For example, given the string
// "abracadabra" and the pattern "abr", you should return [0, 7]
//
// This problem was asked by Dropbox.
//
// Implement an efficient string matching algorithm.
//
// That is, given a string of length N and a pattern of length k, write a
// program that searches for the pattern in the string with less than
// O(N * k) worst-case time complexity.
//
// If the pattern is found, return the start index of its location. If not,
// return False.
//
// (The second prompt is the same KMP search, stopping at the first match:
// `FindFirstOccurrence`. In Go "False" is expressed as ok=false.)

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
	"time"
)

var errEmptyPattern = errors.New("pattern must not be empty")

// failureTable: fail[i] = length of the longest proper prefix of pattern[0..i] that is also its suffix.
func failureTable(pattern string) []int {
	fail := make([]int, len(pattern))
	k := 0
	for i := 1; i < len(pattern); i++ {
		for k > 0 && pattern[i] != pattern[k] {
			k = fail[k-1]
		}
		if pattern[i] == pattern[k] {
			k++
		}
		fail[i] = k
	}
	return fail
}

// FindAllOccurrences is Knuth-Morris-Pratt. First build fail, where fail[i] is the length of the longest
// proper prefix of pattern[0..i] that is also its suffix. While scanning the text, a mismatch falls back to
// fail[matched - 1] instead of restarting, so no text character is examined twice. After a full match, fall
// back the same way so overlapping occurrences are found too ("aa" occurs three times in "aaaa").
//
// Returns the start indices in increasing order. An empty pattern is rejected with an error because it
// matches at every position and the intended answer is unclear.
//
// Time Complexity: O(n + m)
// Space Complexity: O(m)
func FindAllOccurrences(text, pattern string) ([]int, error) {
	if pattern == "" {
		return nil, errEmptyPattern
	}
	fail := failureTable(pattern)
	matches := []int{}
	matched := 0
	for i := 0; i < len(text); i++ {
		c := text[i]
		for matched > 0 && c != pattern[matched] {
			matched = fail[matched-1]
		}
		if c == pattern[matched] {
			matched++
		}
		if matched == len(pattern) {
			matches = append(matches, i-len(pattern)+1)
			matched = fail[matched-1]
		}
	}
	return matches, nil
}

// FindFirstOccurrence is the same Knuth-Morris-Pratt scan, stopping at the first full match, so the worst
// case stays O(N + k) (never O(N * k)) and a match near the start returns without reading the rest of the
// text. Returns the start index of the first occurrence and ok=true, or ok=false when there is none (the
// Python returns False; the explicit ok keeps index 0 distinct from "not found"). An empty pattern returns an
// error, as in FindAllOccurrences.
//
// Time Complexity: O(N + k)
// Space Complexity: O(k)
func FindFirstOccurrence(text, pattern string) (int, bool, error) {
	if pattern == "" {
		return 0, false, errEmptyPattern
	}
	fail := failureTable(pattern)
	matched := 0
	for i := 0; i < len(text); i++ {
		c := text[i]
		for matched > 0 && c != pattern[matched] {
			matched = fail[matched-1]
		}
		if c == pattern[matched] {
			matched++
		}
		if matched == len(pattern) {
			return i - len(pattern) + 1, true, nil
		}
	}
	return 0, false, nil
}

// FindAllOccurrencesBruteForce is an independent oracle: compare the pattern at every start position.
func FindAllOccurrencesBruteForce(text, pattern string) []int {
	result := []int{}
	for i := 0; i <= len(text)-len(pattern); i++ {
		if strings.HasPrefix(text[i:], pattern) {
			result = append(result, i)
		}
	}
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

func randomString(rng *rand.Rand, length int) string {
	var sb strings.Builder
	for i := 0; i < length; i++ {
		if rng.Intn(2) == 0 {
			sb.WriteByte('a')
		} else {
			sb.WriteByte('b')
		}
	}
	return sb.String()
}

// showFirst renders a (index, ok) pair the way Java prints an Integer: the number or null.
func showFirst(idx int, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprint(idx)
}

func main() {
	cases := [][2]string{
		{"abracadabra", "abr"}, {"abracadabra", "a"}, {"aaaa", "aa"}, {"abcdef", "xyz"}, {"abc", "abc"},
		{"abc", "abcd"}, {"", "a"}, {"ababababab", "abab"}, {"aabaaabaaac", "aabaaac"}, {"mississippi", "issi"},
	}
	expecteds := [][]int{
		{0, 7}, {0, 3, 5, 7, 10}, {0, 1, 2}, // overlapping matches
		{}, {0}, {}, // pattern longer than text
		{}, {0, 2, 4, 6}, {4}, // forces KMP fallbacks
		{1, 4},
	}
	number := 0
	for i := range cases {
		number++
		result, _ := FindAllOccurrences(cases[i][0], cases[i][1])
		check(number, slices.Equal(result, expecteds[i]), fmt.Sprintf("text='%s', pattern='%s' | Expected: %v, Got: %v",
			cases[i][0], cases[i][1], expecteds[i], result))
	}

	number++
	_, err := FindAllOccurrences("abc", "")
	check(number, err != nil, "empty pattern raises IllegalArgumentException (error)")

	number++
	rng := rand.New(rand.NewSource(36))
	bad := 0
	for round := 0; round < 600; round++ {
		text := randomString(rng, rng.Intn(17))
		pattern := randomString(rng, 1+rng.Intn(5))
		got, _ := FindAllOccurrences(text, pattern)
		if !slices.Equal(got, FindAllOccurrencesBruteForce(text, pattern)) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("600 seeded random cases match the brute-force scan | Bad: %d", bad))

	firstCases := []struct {
		text, pattern string
		expected      int // -1 means null
	}{
		{"abracadabra", "cad", 4}, {"abracadabra", "abr", 0}, {"abracadabra", "xyz", -1}, {"aaaa", "aa", 0},
		{"mississippi", "issip", 4}, {"abc", "abcd", -1}, {"", "a", -1},
	}
	for _, c := range firstCases {
		number++
		result, found, _ := FindFirstOccurrence(c.text, c.pattern)
		var ok bool
		if c.expected == -1 {
			ok = !found
		} else {
			ok = found && result == c.expected
		}
		expectedText := "null"
		if c.expected != -1 {
			expectedText = fmt.Sprint(c.expected)
		}
		check(number, ok, fmt.Sprintf("first occurrence of '%s' in '%s' | Expected: %s, Got: %s", c.pattern, c.text,
			expectedText, showFirst(result, found)))
	}

	number++
	bad = 0
	for round := 0; round < 600; round++ {
		text := randomString(rng, rng.Intn(17))
		pattern := randomString(rng, 1+rng.Intn(5))
		expected := strings.Index(text, pattern)
		result, found, _ := FindFirstOccurrence(text, pattern)
		if found != (expected != -1) || (expected != -1 && result != expected) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("600 seeded random cases match strings.Index, with ok=false (not 0) for no match | Bad: %d", bad))

	number++
	// Worst case for a naive scan: "aaaa...ab" against "aaaa...b" re-reads the pattern at every start.
	text := strings.Repeat("a", 200000)
	pattern := strings.Repeat("a", 1000) + "b"
	started := time.Now()
	_, found, _ := FindFirstOccurrence(text, pattern)
	elapsed := time.Since(started).Seconds()
	check(number, !found && elapsed < 2, fmt.Sprintf("a naive-scan worst case (200000 x 1001) finishes in linear time | %.3fs", elapsed))

	number++
	_, _, err = FindFirstOccurrence("abc", "")
	check(number, err != nil, "empty pattern raises IllegalArgumentException (error)")

	if failures > 0 {
		os.Exit(1)
	}
}
