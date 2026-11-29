//go:build ignore

// This problem was asked by Grammarly.
//
// Soundex is an algorithm used to categorize phonetically, such that two names
// that sound alike but are spelled differently have the same representation.
//
// Soundex maps every name to a string consisting of one letter and three
// numbers, like M460.
//
// One version of the algorithm is as follows:
//
// 1. Remove consecutive consonants with the same sound (for example, change ck
//    -> c).
// 2. Keep the first letter. The remaining steps only apply to the rest of the
//    string.
// 3. Remove all vowels, including y, w, and h.
// 4. Replace all consonants with the following digits:
//    - b, f, p, v -> 1
//    - c, g, j, k, q, s, x, z -> 2
//    - d, t -> 3
//    - l -> 4
//    - m, n -> 5
//    - r -> 6
// 5. If you don't have three numbers yet, append zeros until you do. Keep the
//    first three numbers.
//
// Using this scheme, Jackson and Jaxen both map to J250.
//
// Implement Soundex

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// errNoLetters is returned for a name that contains no letters at all.
var errNoLetters = errors.New("the name must contain at least one letter")

// codes[x-'a'] is the digit of consonant x, or 0 for vowels, y, w and h.
var codes [26]byte

func init() {
	groups := []string{"bfpv", "cgjkqsxz", "dt", "l", "mn", "r"}
	for d, group := range groups {
		for i := 0; i < len(group); i++ {
			codes[group[i]-'a'] = byte('1' + d)
		}
	}
}

func codeOf(letter byte) byte {
	return codes[letter-'a']
}

// lettersOf lower-cases the name and keeps only the letters a-z.
func lettersOf(name string) string {
	var letters []byte
	for _, c := range []byte(strings.ToLower(name)) {
		if c >= 'a' && c <= 'z' {
			letters = append(letters, c)
		}
	}
	return string(letters)
}

func upper(c byte) byte {
	return c - 'a' + 'A'
}

// Soundex follows the prompt's steps literally.
//
//  1. Collapse each run of ADJACENT consonants that share a digit (c, k and s in "Jackson" all sound alike)
//     into its first letter. This happens on the original spelling, so a vowel, y, w or h between two
//     same-sounding consonants keeps them apart (they are not consecutive).
//  2. Keep the first letter, upper-cased.
//  3. Drop the vowels and y, w, h from the rest.
//  4. Turn the remaining consonants into digits.
//  5. Pad with zeros (or cut) to exactly three digits.
//
// Case and any non-letters (spaces, apostrophes, hyphens; accents are NOT transliterated: they are simply
// skipped) are ignored. A name with no letters returns an error.
//
// This is the prompt's variant. The classic NARA/Knuth rules differ in small ways (for example h and w do
// not separate same-sounding consonants there), so "Ashcraft" is A226 here, and A261 in the classic version.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func Soundex(name string) (string, error) {
	letters := lettersOf(name)
	if len(letters) == 0 {
		return "", errNoLetters
	}
	collapsed := []byte{letters[0]}
	for i := 1; i < len(letters); i++ {
		letter := letters[i]
		previous := collapsed[len(collapsed)-1]
		if codeOf(letter) != 0 && codeOf(previous) != 0 && codeOf(letter) == codeOf(previous) {
			continue
		}
		collapsed = append(collapsed, letter)
	}
	var digits []byte
	for i := 1; i < len(collapsed); i++ {
		if code := codeOf(collapsed[i]); code != 0 {
			digits = append(digits, code)
		}
	}
	padded := string(digits) + "000"
	return string(upper(collapsed[0])) + padded[:3], nil
}

// SoundexByScanning is an independent oracle: one left-to-right pass over the letters that keeps the
// "digit of the previous letter" in a variable instead of building intermediate lists, written differently
// from Soundex.
func SoundexByScanning(name string) (string, error) {
	var first byte
	var output []byte
	var previousDigit byte
	for _, c := range []byte(strings.ToLower(name)) {
		if c < 'a' || c > 'z' {
			continue
		}
		digit := codeOf(c) // 0 for vowels, y, w, h
		if first == 0 {
			first = upper(c)
			previousDigit = digit
			continue
		}
		if digit != 0 && digit != previousDigit {
			output = append(output, digit)
		}
		previousDigit = digit
	}
	if first == 0 {
		return "", errors.New("no letters")
	}
	return string(first) + (string(output) + "000")[:3], nil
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

// mustSoundex returns the code, or "<error>" if the name was rejected.
func mustSoundex(name string) string {
	result, err := Soundex(name)
	if err != nil {
		return "<error>"
	}
	return result
}

func mustScanning(name string) string {
	result, err := SoundexByScanning(name)
	if err != nil {
		return "<error>"
	}
	return result
}

func main() {
	check(1, mustSoundex("Jackson") == "J250" && mustSoundex("Jaxen") == "J250",
		fmt.Sprintf("prompt example: Jackson and Jaxen both map to J250 | Got: %s, %s", mustSoundex("Jackson"), mustSoundex("Jaxen")))

	cases := [][2]string{
		{"Robert", "R163"}, {"Rupert", "R163"}, {"Rubin", "R150"}, {"Tymczak", "T522"}, {"Pfister", "P236"},
		{"Lee", "L000"}, {"A", "A000"}, {"Smith", "S530"}, {"Smythe", "S530"}, {"Ashcraft", "A226"},
		{"Honeyman", "H555"}, {"Washington", "W252"}, {"Lloyd", "L300"}, {"Gutierrez", "G362"},
	}
	testNumber := 1
	for _, c := range cases {
		testNumber++
		result := mustSoundex(c[0])
		check(testNumber, result == c[1] && result == mustScanning(c[0]),
			fmt.Sprintf("%s | Expected: %s, Got: %s, scanning: %s", c[0], c[1], result, mustScanning(c[0])))
	}

	testNumber++
	check(testNumber, mustSoundex("JACKSON") == mustSoundex("jackson") && mustSoundex("jackson") == mustSoundex("  Jack-son ") &&
		mustSoundex("jackson") == "J250", "case, spaces and hyphens do not matter")

	testNumber++
	var accepted []string
	// Java also tried null here; a Go string cannot be nil, so only the string inputs are exercised.
	for _, bad := range []string{"", "123", " - "} {
		if _, err := Soundex(bad); err == nil {
			accepted = append(accepted, bad)
		}
	}
	check(testNumber, len(accepted) == 0,
		fmt.Sprintf("a name with no letters raises an error (Go has no null string) | Accepted: %q", accepted))

	testNumber++
	rng := rand.New(rand.NewSource(156))
	var bad []string
	onlyFourChars := true
	for round := 0; round < 3000; round++ {
		length := 1 + rng.Intn(10)
		sb := make([]byte, length)
		for i := range sb {
			sb[i] = byte('a' + rng.Intn(26))
		}
		name := string(sb)
		result := mustSoundex(name)
		onlyFourChars = onlyFourChars && len(result) == 4
		digitsOk := len(result) == 4
		for i := 1; i < len(result); i++ {
			if result[i] < '0' || result[i] > '9' {
				digitsOk = false
			}
		}
		if result != mustScanning(name) || len(result) != 4 || result[0] < 'A' || result[0] > 'Z' ||
			!digitsOk || result[0] != upper(name[0]) {
			bad = append(bad, name)
		}
	}
	if len(bad) > 3 {
		bad = bad[:3]
	}
	check(testNumber, len(bad) == 0 && onlyFourChars, fmt.Sprintf("3000 seeded random names: always one letter + three digits, "+
		"first letter kept, and the two implementations agree | Bad: %q", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
