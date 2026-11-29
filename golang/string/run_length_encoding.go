//go:build ignore

// This problem was asked by Amazon.
//
// Run-length encoding is a fast and simple method of encoding strings. The
// basic idea is to represent repeated successive characters as a single
// count and character. For example, the string "AAAABBBCCDAA" would be
// encoded as "4A3B2C1D2A".
//
// Implement run-length encoding and decoding. You can assume the string to
// be encoded have no digits and consists solely of alphabetic characters.
// You can assume the string to be decoded is valid.

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"strconv"
	"strings"
)

// Encode makes a single pass, tracking the current run's character and length; it flushes "<count><char>" to
// the output whenever the run breaks (or at the end of the string). Characters are handled as runes.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func Encode(s string) string {
	chars := []rune(s)
	if len(chars) == 0 {
		return ""
	}

	var parts strings.Builder
	current := chars[0]
	count := 1

	for _, c := range chars[1:] {
		if c == current {
			count++
		} else {
			parts.WriteString(strconv.Itoa(count))
			parts.WriteRune(current)
			current = c
			count = 1
		}
	}

	parts.WriteString(strconv.Itoa(count))
	parts.WriteRune(current)
	return parts.String()
}

// Decode makes a single pass, accumulating consecutive digit characters into a (possibly multi-digit) count
// before reading the single letter that terminates the run and repeating it that many times. A count that does
// not fit an int32 (the decoded text could not exist anyway, matching Java's int) returns an error.
// Only ASCII digits are treated as digits.
//
// Time Complexity: O(n) where n is the length of the decoded output
// Space Complexity: O(n)
func Decode(s string) (string, error) {
	var parts strings.Builder
	count := 0

	for _, c := range s {
		if c >= '0' && c <= '9' {
			count = count*10 + int(c-'0')
			if count > math.MaxInt32 {
				return "", fmt.Errorf("run length too large")
			}
		} else {
			parts.WriteString(strings.Repeat(string(c), count))
			count = 0
		}
	}

	return parts.String(), nil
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
	encodeCases := [][2]string{
		{"AAAABBBCCDAA", "4A3B2C1D2A"},
		{"", ""},
		{"A", "1A"},
		{"ABCD", "1A1B1C1D"},
		{"AAAAAAAAAAAA", "12A"}, // 12 As -- exercises multi-digit counts
	}

	testNumber := 0
	for _, c := range encodeCases {
		testNumber++
		result := Encode(c[0])
		check(testNumber, result == c[1],
			fmt.Sprintf("Encode | Input: '%s' | Expected: '%s', Got: '%s'", c[0], c[1], result))
	}

	decodeCases := [][2]string{
		{"4A3B2C1D2A", "AAAABBBCCDAA"},
		{"", ""},
		{"1A", "A"},
		{"1A1B1C1D", "ABCD"},
		{"12A", "AAAAAAAAAAAA"}, // multi-digit count must be accumulated, not just the last digit
	}

	for _, c := range decodeCases {
		testNumber++
		result, _ := Decode(c[0])
		check(testNumber, result == c[1],
			fmt.Sprintf("Decode | Input: '%s' | Expected: '%s', Got: '%s'", c[0], c[1], result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(88))
	bad := 0
	for round := 0; round < 2000; round++ {
		var sb strings.Builder
		length := rng.Intn(40)
		for i := 0; i < length; i++ {
			sb.WriteByte(byte('A' + rng.Intn(3)))
		}
		text := sb.String()
		if decoded, _ := Decode(Encode(text)); decoded != text {
			bad++
		}
	}
	check(testNumber, bad == 0, fmt.Sprintf("2000 seeded random strings survive Decode(Encode(s)) | Bad: %d", bad))

	testNumber++
	run := strings.Repeat("Z", 100_000) + "Y"
	decodedRun, _ := Decode("100000Z1Y")
	check(testNumber, Encode(run) == "100000Z1Y" && decodedRun == run,
		"a run of 100000 characters round-trips (multi-digit count)")

	testNumber++
	_, err := Decode("99999999999A")
	check(testNumber, err != nil, "a run length beyond an int32 returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
