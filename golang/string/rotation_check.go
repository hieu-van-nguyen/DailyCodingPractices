//go:build ignore

// This problem was asked by Google.
//
// Given two strings A and B, return whether or not A can be shifted some
// number of times to get B.
//
// For example, if A is abcde and B is cdeab, return true. If A is abc and
// B is acb, return false.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// CanShiftTo: every rotation of A appears as a contiguous substring of A + A, and every length-len(A)
// substring of A + A is a rotation of A. So B is a rotation of A exactly when the lengths match and B occurs in
// A + A. Zero shifts counts as "some number of times", so a string is a rotation of itself.
//
// Time Complexity: O(n) with a linear-time substring search (strings.Contains is near-linear in practice)
// Space Complexity: O(n)
func CanShiftTo(a, b string) bool {
	return len(a) == len(b) && strings.Contains(a+a, b)
}

// CanShiftToByRotating is an independent oracle: try every rotation explicitly.
func CanShiftToByRotating(a, b string) bool {
	if len(a) != len(b) {
		return false
	}
	if a == "" {
		return true
	}
	for shift := 0; shift < len(a); shift++ {
		if a[shift:]+a[:shift] == b {
			return true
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

func randomString(rng *rand.Rand) string {
	length := rng.Intn(7)
	var sb strings.Builder
	for i := 0; i < length; i++ {
		sb.WriteByte(byte('a' + rng.Intn(2)))
	}
	return sb.String()
}

func rotate(s string, shift int) string {
	if s == "" {
		return s
	}
	shift %= len(s)
	return s[shift:] + s[:shift]
}

func main() {
	pairs := [][2]string{
		{"abcde", "cdeab"},
		{"abc", "acb"}, // same letters, not a rotation
		{"", ""},
		{"a", "a"},
		{"abc", "abcd"},  // different lengths
		{"abab", "baba"}, // periodic string
		{"aab", "aba"},
		{"abcde", "abced"},
	}
	expecteds := []bool{true, false, true, true, false, true, true, false}

	testNumber := 0
	for i := range pairs {
		testNumber++
		result := CanShiftTo(pairs[i][0], pairs[i][1])
		check(testNumber, result == expecteds[i], fmt.Sprintf("A='%s', B='%s' | Expected: %v, Got: %v",
			pairs[i][0], pairs[i][1], expecteds[i], result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(77))
	bad := 0
	for round := 0; round < 3000; round++ {
		a := randomString(rng)
		var b string
		if rng.Intn(2) == 0 {
			b = randomString(rng)
		} else {
			b = rotate(a, rng.Intn(len(a)+1))
		}
		if CanShiftTo(a, b) != CanShiftToByRotating(a, b) {
			bad++
		}
	}
	check(testNumber, bad == 0, fmt.Sprintf("3000 seeded random pairs match trying every rotation | Mismatches: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
