//go:build ignore

// This problem was asked by Slack.
//
// You are given a string formed by concatenating several words corresponding to
// the integers zero through nine and then anagramming.
//
// For example, the input could be 'niesevehrtfeev', which is an anagram of
// 'threefiveseven'. Note that there can be multiple instances of each integer.
//
// Given this string, return the original integers in sorted order. In the
// example above, this would be 357

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"sort"
	"strconv"
	"strings"
)

// Words are the English names of the digits 0..9.
var Words = []string{"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"}

// decodeDigits / decodeMarkers: (digit, a letter that identifies it among the digits not yet removed).
var decodeDigits = [10]int{0, 2, 4, 6, 8, 1, 3, 5, 7, 9}
var decodeMarkers = [10]byte{'z', 'w', 'u', 'x', 'g', // letters unique to one word
	'o', 'h', 'f', 's', 'i'} // unique once the earlier digits are gone

var errNotLowerCase = errors.New("expected a string of lower-case letters")
var errNotAnagram = errors.New("not an anagram of digit words")

// OriginalDigits recognises each digit by a letter that no other remaining word has: z only in zero, w only
// in two, u only in four, x only in six, g only in eight; after those are removed: o only in one, h only in
// three (eight is gone), f only in five (four is gone), s only in seven (six is gone) and i only in nine
// (five, six, eight are gone). Count the identifying letter, subtract that many copies of the whole word from
// the letter counts, and move on. Returns the digits in sorted order as a string
// ("niesevehrtfeev" -> "357"; the empty string -> "").
//
// Returns an error if the string contains anything but lower-case ASCII letters, or is not an anagram of
// concatenated digit words (a word's letters cannot be removed, or letters are left over at the end).
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func OriginalDigits(scrambled string) (string, error) {
	var letters [26]int
	for i := 0; i < len(scrambled); i++ {
		c := scrambled[i]
		if c < 'a' || c > 'z' {
			return "", errNotLowerCase
		}
		letters[c-'a']++
	}
	var copies [10]int
	for step := range decodeDigits {
		digit := decodeDigits[step]
		times := letters[decodeMarkers[step]-'a']
		copies[digit] = times
		for i := 0; i < len(Words[digit]); i++ {
			letter := Words[digit][i]
			letters[letter-'a'] -= times
			if letters[letter-'a'] < 0 {
				return "", errNotAnagram
			}
		}
	}
	for _, count := range letters {
		if count != 0 {
			return "", errNotAnagram
		}
	}
	var result strings.Builder
	for digit := 0; digit < 10; digit++ {
		for i := 0; i < copies[digit]; i++ {
			result.WriteByte(byte('0' + digit))
		}
	}
	return result.String(), nil
}

// OriginalDigitsPtr is the Java null-aware entry point: a nil input is rejected with an error.
func OriginalDigitsPtr(scrambled *string) (string, error) {
	if scrambled == nil {
		return "", errNotLowerCase
	}
	return OriginalDigits(*scrambled)
}

// OriginalDigitsBySearch is an independent oracle: exhaustive search over how many copies of each word to
// remove (words tried in increasing digit order), with memoisation on the remaining letter counts. Returns
// the digit string and ok=true, or ok=false when no decomposition exists.
func OriginalDigitsBySearch(scrambled string) (string, bool) {
	keySet := map[rune]struct{}{}
	for _, word := range Words {
		for _, c := range word {
			keySet[c] = struct{}{}
		}
	}
	for _, c := range scrambled {
		keySet[c] = struct{}{}
	}
	keys := make([]rune, 0, len(keySet))
	for c := range keySet {
		keys = append(keys, c)
	}
	slices.Sort(keys)
	indexOf := func(c rune) int {
		i, _ := slices.BinarySearch(keys, c)
		return i
	}
	start := make([]int, len(keys))
	for _, c := range scrambled {
		start[indexOf(c)]++
	}
	wordCounts := make([][]int, 10)
	for d := 0; d < 10; d++ {
		wordCounts[d] = make([]int, len(keys))
		for _, c := range Words[d] {
			wordCounts[d][indexOf(c)]++
		}
	}
	return solve(start, 0, wordCounts, map[string]memoEntry{})
}

type memoEntry struct {
	answer string
	ok     bool
}

func solve(remaining []int, firstDigit int, wordCounts [][]int, memo map[string]memoEntry) (string, bool) {
	empty := true
	for _, count := range remaining {
		if count != 0 {
			empty = false
			break
		}
	}
	if empty {
		return "", true
	}
	memoKey := fmt.Sprint(remaining) + "|" + strconv.Itoa(firstDigit)
	if e, found := memo[memoKey]; found {
		return e.answer, e.ok
	}
	answer, found := "", false
	for digit := firstDigit; digit < 10 && !found; digit++ {
		after := make([]int, len(remaining))
		possible := true
		for i := range remaining {
			after[i] = remaining[i] - wordCounts[digit][i]
			if after[i] < 0 {
				possible = false
				break
			}
		}
		if !possible {
			continue
		}
		if rest, ok := solve(after, digit, wordCounts, memo); ok {
			answer, found = strconv.Itoa(digit)+rest, true
		}
	}
	memo[memoKey] = memoEntry{answer, found}
	return answer, found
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

func reverse(s string) string {
	r := []rune(s)
	slices.Reverse(r)
	return string(r)
}

func shuffledWords(rng *rand.Rand, digits []int) string {
	var letters []byte
	for _, d := range digits {
		letters = append(letters, Words[d]...)
	}
	rng.Shuffle(len(letters), func(i, j int) { letters[i], letters[j] = letters[j], letters[i] })
	return string(letters)
}

func sortedDigits(digits []int) string {
	sorted := slices.Clone(digits)
	sort.Ints(sorted)
	var sb strings.Builder
	for _, d := range sorted {
		sb.WriteString(strconv.Itoa(d))
	}
	return sb.String()
}

func throwsIllegalArgument(text string) bool {
	_, err := OriginalDigits(text)
	return err != nil
}

// digits returns the decoded digits, ignoring the error (tests only use it where success is expected).
func digits(text string) string {
	r, _ := OriginalDigits(text)
	return r
}

func main() {
	result := digits("niesevehrtfeev")
	check(1, result == "357", "prompt example: 'niesevehrtfeev' | Expected: 357, Got: "+result)

	cases := [][2]string{
		{"", ""}, {"zero", "0"}, {"orez", "0"}, {"owt", "2"}, {"eno" + "owt", "12"}, {"enin", "9"},
		{reverse("eightnineeight"), "889"}, {reverse(strings.Join(Words, "")), "0123456789"},
		{reverse("zeroone"), "01"}, {"nnnniiee", "99"},
	}
	number := 1
	for _, c := range cases {
		number++
		result = digits(c[0])
		oracle, _ := OriginalDigitsBySearch(c[0])
		check(number, result == c[1] && result == oracle, fmt.Sprintf("'%s' | Expected: '%s', Got: '%s'", c[0], c[1], result))
	}

	number++
	rng := rand.New(rand.NewSource(163))
	bad := 0
	seen := map[int]struct{}{}
	for round := 0; round < 3000; round++ {
		var ds []int
		count := rng.Intn(13)
		for i := 0; i < count; i++ {
			ds = append(ds, rng.Intn(10))
		}
		text := shuffledWords(rng, ds)
		for _, d := range ds {
			seen[d] = struct{}{}
		}
		if digits(text) != sortedDigits(ds) {
			bad++
		}
	}
	check(number, bad == 0 && len(seen) == 10, fmt.Sprintf("3000 seeded random multisets of digit words, shuffled: the sorted digits are recovered | Bad: %d", bad))

	number++
	bad = 0
	for round := 0; round < 600; round++ {
		var ds []int
		count := 1 + rng.Intn(4)
		for i := 0; i < count; i++ {
			ds = append(ds, rng.Intn(10))
		}
		text := shuffledWords(rng, ds)
		oracle, _ := OriginalDigitsBySearch(text)
		if digits(text) != oracle {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("600 short cases agree with the exhaustive-search decoder | Bad: %d", bad))

	number++
	invalid := []string{"abc", "zer", "zeroo", "onee", "tw", "x", "ninee", "threeon", "ZERO", "ze ro", "0", "zero1"}
	var accepted []string
	agree := true
	for _, text := range invalid {
		if !throwsIllegalArgument(text) {
			accepted = append(accepted, text)
		}
		lower := true
		for i := 0; i < len(text); i++ {
			if text[i] < 'a' || text[i] > 'z' {
				lower = false
			}
		}
		if lower {
			_, found := OriginalDigitsBySearch(text)
			agree = agree && !found
		}
	}
	check(number, len(accepted) == 0 && agree, fmt.Sprintf("strings that are not anagrams of digit words (or not lower-case letters) raise IllegalArgumentException; the search oracle finds no decomposition for the letter-only ones | Accepted: %v", accepted))

	number++
	// Python rejects non-string input (None, 357, ['zero']); Go's nearest equivalents are a nil *string and non-ASCII letters.
	var errs []string
	if _, err := OriginalDigitsPtr(nil); err == nil {
		errs = append(errs, "<nil>")
	}
	for _, badInput := range []string{"z\u00e9ro", "\u0437ero"} {
		if !throwsIllegalArgument(badInput) {
			errs = append(errs, badInput)
		}
	}
	check(number, len(errs) == 0, fmt.Sprintf("null and non-ASCII input raise IllegalArgumentException | Accepted: %v", errs))

	number++
	var text, expected strings.Builder
	for d := 0; d < 10; d++ {
		text.WriteString(strings.Repeat(Words[d], 20_000))
		expected.WriteString(strings.Repeat(strconv.Itoa(d), 20_000))
	}
	check(number, digits(text.String()) == expected.String(), "200000 digit words (about 750000 letters) in linear time")

	if failures > 0 {
		os.Exit(1)
	}
}
