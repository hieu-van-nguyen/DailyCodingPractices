//go:build ignore

// This problem was asked by Dropbox.
//
// Spreadsheets often use this alphabetical encoding for its columns: "A",
// "B", "C", ..., "AA", "AB", ..., "ZZ", "AAA", "AAB", ....
//
// Given a column number, return its alphabetical column id. For example,
// given 1, return "A". Given 27, return "AA"

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
)

var (
	errInvalidColumn = errors.New("column id must be upper-case letters")
	errBadNumber     = errors.New("column numbers start at 1")
	errOverflow      = errors.New("column id too large for an int64")
)

// ColumnID converts a column number to its spreadsheet id.
//
// Bijective base 26: the digits are A..Z standing for 1..26, and there is no zero digit, which is why "Z" is
// followed by "AA" rather than "BA". Peel off the last letter with (number - 1) % 26 and continue with
// (number - 1) / 26; subtracting 1 first is what shifts the digit range from 1..26 to 0..25.
//
// Returns an error for numbers below 1. Takes an int64 (any value up to math.MaxInt64 works).
//
// Time Complexity: O(log26 number)
// Space Complexity: O(log26 number)
func ColumnID(number int64) (string, error) {
	if number < 1 {
		return "", errBadNumber
	}

	var letters []byte
	for number > 0 {
		remainder := (number - 1) % 26
		number = (number - 1) / 26
		letters = append(letters, byte('A'+remainder))
	}
	for i, j := 0, len(letters)-1; i < j; i, j = i+1, j-1 {
		letters[i], letters[j] = letters[j], letters[i]
	}
	return string(letters), nil
}

// ColumnNumber is the inverse: "AA" -> 27. Used to verify the round trip. Anything other than a non-empty
// run of letters A-Z returns an error; a column id too large for an int64 returns an overflow error.
func ColumnNumber(column string) (int64, error) {
	if column == "" {
		return 0, errInvalidColumn
	}
	var number int64
	for i := 0; i < len(column); i++ {
		letter := column[i]
		if letter < 'A' || letter > 'Z' {
			return 0, errInvalidColumn
		}
		digit := int64(letter-'A') + 1
		if number > math.MaxInt64/26 {
			return 0, errOverflow
		}
		number *= 26
		if number > math.MaxInt64-digit {
			return 0, errOverflow
		}
		number += digit
	}
	return number, nil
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

func columnIDOrEmpty(n int64) string {
	id, _ := ColumnID(n)
	return id
}

func main() {
	numbers := []int64{1, 2, 26, 27, 28, 52, 53, 702, 703, 704, 16384} // 16384: the last column of a modern spreadsheet
	expecteds := []string{"A", "B", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA", "AAB", "XFD"}

	testNumber := 0
	for i := range numbers {
		testNumber++
		result, err := ColumnID(numbers[i])
		check(testNumber, err == nil && result == expecteds[i],
			fmt.Sprintf("%d | Expected: %s, Got: %s", numbers[i], expecteds[i], result))
	}

	testNumber++
	var bad []int
	for n := 1; n < 20000; n++ {
		back, err := ColumnNumber(columnIDOrEmpty(int64(n)))
		if err != nil || back != int64(n) {
			bad = append(bad, n)
		}
	}
	if len(bad) > 3 {
		bad = bad[:3]
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("round trip through ColumnNumber for 1..19999 | Bad: %v", bad))

	testNumber++
	var ids []string
	for n := 1; n < 1000; n++ {
		ids = append(ids, columnIDOrEmpty(int64(n)))
	}
	seen := map[string]struct{}{}
	for _, id := range ids {
		seen[id] = struct{}{}
	}
	ok := len(seen) == len(ids)
	for i := 0; i+1 < len(ids) && ok; i++ {
		a := ids[i]
		b := ids[i+1]
		ok = len(a) < len(b) || (len(a) == len(b) && a < b) // shorter first, then alphabetical
	}
	check(testNumber, ok, "ids are unique and ordered by (length, alphabetical)")

	for _, number := range []int64{0, -3} {
		testNumber++
		_, err := ColumnID(number)
		check(testNumber, err != nil, fmt.Sprintf("%d raises an error", number))
	}

	testNumber++
	huge := columnIDOrEmpty(math.MaxInt64)
	back, err := ColumnNumber(huge)
	check(testNumber, err == nil && back == math.MaxInt64, fmt.Sprintf("math.MaxInt64 round-trips (%s)", huge))

	testNumber++
	_, err = ColumnNumber("aa")
	check(testNumber, err != nil, "ColumnNumber rejects lower-case input")

	if failures > 0 {
		os.Exit(1)
	}
}
