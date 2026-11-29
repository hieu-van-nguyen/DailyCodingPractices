//go:build ignore

// This problem was asked by Bloomberg.
//
// Determine whether there exists a one-to-one character mapping from one
// string s1 to another s2.
//
// For example, given s1 = abc and s2 = bcd, return true since we can map a
// to b, b to c, and c to d.
//
// Given s1 = foo and s2 = bar, return false since the o cannot map to two
// characters

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// HasOneToOneMapping walks both strings together, recording the forward mapping (s1 char to s2 char) and the
// reverse mapping (s2 char to s1 char). Both must stay consistent: a character may never map to two different
// characters (foo to bar fails on the second 'o'), and two different characters may never map to the same one
// (ab to cc fails, since "one-to-one" also forbids merging). Strings of different lengths can't be mapped
// position by position. Characters are Unicode code points (runes).
//
// Time Complexity: O(n)
// Space Complexity: O(k), k = distinct characters
func HasOneToOneMapping(s1, s2 string) bool {
	a := []rune(s1)
	b := []rune(s2)
	if len(a) != len(b) {
		return false
	}

	forward := map[rune]rune{}
	backward := map[rune]rune{}
	for i := range a {
		if mapped, seen := forward[a[i]]; seen {
			if mapped != b[i] {
				return false
			}
		} else {
			forward[a[i]] = b[i]
		}
		if source, seen := backward[b[i]]; seen {
			if source != a[i] {
				return false
			}
		} else {
			backward[b[i]] = a[i]
		}
	}
	return true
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

// pattern is an independent oracle: both strings follow the same first-occurrence pattern.
func pattern(s string) string {
	firstSeen := map[rune]int{}
	var sb strings.Builder
	for _, r := range s {
		id, seen := firstSeen[r]
		if !seen {
			id = len(firstSeen)
			firstSeen[r] = id
		}
		fmt.Fprintf(&sb, "%d,", id)
	}
	return sb.String()
}

func main() {
	testCases := []struct {
		s1, s2   string
		expected bool
	}{
		{"abc", "bcd", true},
		{"foo", "bar", false}, // 'o' would map to both 'a' and 'r'
		{"egg", "add", true},
		{"ab", "cc", false}, // two characters can't map to one
		{"aa", "bb", true},
		{"", "", true},
		{"abc", "ab", false}, // lengths differ
		{"a", "a", true},     // identity mapping
		{"paper", "title", true},
		{"badc", "baba", false},
		{"ab", "ba", true}, // a swap is still one-to-one
	}

	number := 0
	for _, tc := range testCases {
		number++
		result := HasOneToOneMapping(tc.s1, tc.s2)
		check(number, result == tc.expected,
			fmt.Sprintf("s1=\"%s\", s2=\"%s\" | Expected: %v, Got: %v", tc.s1, tc.s2, tc.expected, result))
	}

	// Extra (Java-only) checks: supplementary characters count as one character, and random strings agree with
	// the first-occurrence-pattern oracle. (Runes are code points in Go, so the surrogate remark is moot.)
	number++
	smileA := "\U0001F600"
	smileB := "\U0001F601"
	check(number, HasOneToOneMapping(smileA+smileB, "ab") && !HasOneToOneMapping(smileA+smileB, "aa") &&
		!HasOneToOneMapping(smileA+smileA, "ab") && !HasOneToOneMapping(smileA, "ab"),
		"emoji count as single characters (they share a high surrogate)")

	number++
	// Seed 58 kept from Java.
	rng := rand.New(rand.NewSource(58))
	bad := 0
	trues := 0
	for round := 0; round < 3000; round++ {
		length := rng.Intn(7)
		var x, y strings.Builder
		for i := 0; i < length; i++ {
			x.WriteByte(byte('a' + rng.Intn(3)))
			y.WriteByte(byte('p' + rng.Intn(3)))
		}
		oracle := pattern(x.String()) == pattern(y.String())
		if oracle {
			trues++
		}
		if HasOneToOneMapping(x.String(), y.String()) != oracle {
			bad++
		}
	}
	check(number, bad == 0 && trues > 100,
		fmt.Sprintf("3000 seeded random string pairs agree with the first-occurrence-pattern oracle (%d isomorphic) | Mismatches: %d",
			trues, bad))

	if failures > 0 {
		os.Exit(1)
	}
}
