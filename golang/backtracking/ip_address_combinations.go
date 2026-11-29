//go:build ignore

// This problem was asked by Snapchat.
//
// Given a string of digits, generate all possible valid IP address
// combinations.
//
// IP addresses must follow the format A.B.C.D, where A, B, C, and D are
// numbers between 0 and 255. Zero-prefixed numbers, such as 01 and 065, are
// not allowed, except for 0 itself.
//
// For example, given "2542540123", you should return ['254.25.40.123',
// '254.254.0.123']

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strconv"
	"strings"
)

// ValidIPAddresses backtracks over the four segments. Each segment takes 1 to 3
// digits and must be 0..255 without a leading zero (the single digit "0" is
// fine). Prune early: the digits left over must fit the segments still to come
// (at least 1 and at most 3 digits each). Trying shorter segments first yields
// the results in the prompt's order.
//
// Returns a slice of dotted strings; an empty slice when none exist (including
// a string that is too short or too long, or contains anything other than the
// ASCII digits 0-9).
//
// Time Complexity: O(1) -- at most 3^4 segment choices
// Space Complexity: O(1)
func ValidIPAddresses(digits string) []string {
	results := []string{}
	if !isAllDigits(digits) || len(digits) < 4 || len(digits) > 12 {
		return results
	}
	place(digits, 0, nil, &results)
	return results
}

func isAllDigits(s string) bool {
	if len(s) == 0 {
		return false
	}
	for i := 0; i < len(s); i++ {
		if s[i] < '0' || s[i] > '9' {
			return false
		}
	}
	return true
}

func validSegment(segment string) bool {
	if len(segment) == 1 {
		return true
	}
	value, err := strconv.Atoi(segment)
	return segment[0] != '0' && err == nil && value <= 255
}

func place(digits string, start int, parts []string, results *[]string) {
	remainingSegments := 4 - len(parts)
	remainingDigits := len(digits) - start
	if remainingDigits < remainingSegments || remainingDigits > 3*remainingSegments {
		return
	}
	if remainingSegments == 0 {
		*results = append(*results, strings.Join(parts, "."))
		return
	}
	for length := 1; length <= 3; length++ {
		if start+length > len(digits) {
			break
		}
		segment := digits[start : start+length]
		if validSegment(segment) {
			place(digits, start+length, append(parts, segment), results)
		}
	}
}

// ValidIPAddressesBruteForce is an independent oracle: try every way to place
// three cuts, then validate each piece.
func ValidIPAddressesBruteForce(digits string) []string {
	found := []string{}
	n := len(digits)
	for a := 1; a < n; a++ {
		for b := a + 1; b < n; b++ {
			for c := b + 1; c < n; c++ {
				parts := []string{digits[:a], digits[a:b], digits[b:c], digits[c:]}
				ok := true
				for _, p := range parts {
					if len(p) == 0 || len(p) > 3 || !(p == "0" || p[0] != '0') {
						ok = false
						break
					}
					if v, _ := strconv.Atoi(p); v > 255 {
						ok = false
						break
					}
				}
				if ok {
					found = append(found, strings.Join(parts, "."))
				}
			}
		}
	}
	return found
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

func sorted(list []string) []string {
	cp := slices.Clone(list)
	slices.Sort(cp)
	return cp
}

func main() {
	inputs := []string{"2542540123", "0000", "1111", "25525511135", "010010", "999", "1234567890123",
		"256256256256", "", "12a4"}
	expecteds := [][]string{
		{"254.25.40.123", "254.254.0.123"},
		{"0.0.0.0"},
		{"1.1.1.1"},
		{"255.255.11.135", "255.255.111.35"},
		{"0.10.0.10", "0.100.1.0"}, // no zero-prefixed segments
		{},                         // too short
		{},                         // too long
		{},                         // every segment is above 255
		{},
		{},
	}

	testNumber := 0
	for i := range inputs {
		testNumber++
		result := ValidIPAddresses(inputs[i])
		check(testNumber, slices.Equal(result, expecteds[i]), fmt.Sprintf("'%s' | Expected: %v, Got: %v",
			inputs[i], expecteds[i], result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(37))
	bad := []string{}
	for round := 0; round < 600; round++ {
		length := 4 + rng.Intn(9)
		var sb strings.Builder
		for i := 0; i < length; i++ {
			sb.WriteByte("0125"[rng.Intn(4)])
		}
		digits := sb.String()
		if !slices.Equal(sorted(ValidIPAddresses(digits)), sorted(ValidIPAddressesBruteForce(digits))) {
			bad = append(bad, digits)
		}
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("600 seeded random digit strings match the cut-placement oracle | Bad: %v",
		bad[:min(3, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
