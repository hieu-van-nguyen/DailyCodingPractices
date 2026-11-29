//go:build ignore

// This problem was asked by LinkedIn.
//
// Given a string, return whether it represents a number. Here are the
// different kinds of numbers:
//
// - "10", a positive integer
// - "-10", a negative integer
// - "10.1", a positive real number
// - "-10.1", a negative real number
// - "1e5", a number in scientific notation
//
// And here are examples of non-numbers:
//
// - "a"
// - "x 1"
// - "a -2"
// - "-"

package main

import (
	"fmt"
	"os"
)

func isDigit(c byte) bool {
	return c >= '0' && c <= '9'
}

// IsNumber is a hand-written scanner for: [sign] digits-with-optional-dot [e [sign] digits].
//
// Decisions where the prompt is silent: a leading '+' is allowed; "5." and ".5" are numbers but "." alone
// is not (at least one digit must appear around the dot); 'e' or 'E' must be followed by an optionally signed
// run of at least one digit; no whitespace is tolerated. Only the ASCII digits 0-9 count (not other Unicode
// digits). The scanner is deliberately not strconv.ParseFloat, which would also accept things like
// "Infinity", "NaN", "0x1p3" and underscores.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func IsNumber(s string) bool {
	i := 0
	n := len(s)

	if i < n && (s[i] == '+' || s[i] == '-') {
		i++
	}

	digitsBefore := 0
	for i < n && isDigit(s[i]) {
		i++
		digitsBefore++
	}

	digitsAfter := 0
	if i < n && s[i] == '.' {
		i++
		for i < n && isDigit(s[i]) {
			i++
			digitsAfter++
		}
	}

	if digitsBefore+digitsAfter == 0 {
		return false
	}

	if i < n && (s[i] == 'e' || s[i] == 'E') {
		i++
		if i < n && (s[i] == '+' || s[i] == '-') {
			i++
		}
		exponentDigits := 0
		for i < n && isDigit(s[i]) {
			i++
			exponentDigits++
		}
		if exponentDigits == 0 {
			return false
		}
	}

	return i == n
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
	valid := []string{"10", "-10", "10.1", "-10.1", "1e5", "+3", "5.", ".5", "1e+5", "-1.5E-3", "0"}
	invalid := []string{"a", "x 1", "a -2", "-", "", ".", " 1", "1 ", "1e", "e5", "1e5.5",
		"--1", "1_0", "inf", "nan", "+.", "1.2.3", "-e3", "1e-"}

	testNumber := 0
	for _, s := range valid {
		testNumber++
		result := IsNumber(s)
		check(testNumber, result, fmt.Sprintf("IsNumber(%q) | Expected: true, Got: %v", s, result))
	}

	for _, s := range invalid {
		testNumber++
		result := IsNumber(s)
		check(testNumber, !result, fmt.Sprintf("IsNumber(%q) | Expected: false, Got: %v", s, result))
	}

	// Java-specific: Unicode digits and Java's own float syntax are not numbers here.
	testNumber++
	check(testNumber, !IsNumber("\u0661\u0662") && !IsNumber("1d") && !IsNumber("0x10") && !IsNumber("Infinity") &&
		!IsNumber("NaN") && !IsNumber("1f"),
		"non-ASCII digits and Java literal syntax (1d, 0x10, Infinity, NaN, 1f) are rejected")

	if failures > 0 {
		os.Exit(1)
	}
}
