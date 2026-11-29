//go:build ignore

// This problem was asked by Facebook.
//
// Given a number in Roman numeral format, convert it to decimal.
//
// The values of Roman numerals are as follows:
//
// {
//     'M': 1000,
//     'D': 500,
//     'C': 100,
//     'L': 50,
//     'X': 10,
//     'V': 5,
//     'I': 1
// }
//
// In addition, note that the Roman numeral system uses subtractive notation
// for numbers such as IV and XL.
//
// For the input XIV, for instance, you should return 14

package main

import (
	"fmt"
	"os"
	"strings"
)

var romanValues = map[rune]int{'M': 1000, 'D': 500, 'C': 100, 'L': 50, 'X': 10, 'V': 5, 'I': 1}

// RomanToDecimal scans from the right, remembering the largest symbol value seen so far. A symbol smaller than
// that value is subtracted (the subtractive notation: IV = 5 - 1, XC = 100 - 10); otherwise it is added. Going
// right to left means everything to the right is already known, so a single pass suffices.
//
// Only the seven symbols are checked: the result for non-canonical numerals like "IIII" or "VX" is whatever the
// rule above yields, and the function does not verify that the input is a properly formed numeral. Lower-case or
// unknown characters, and the empty string (or nil), return an error. The total is an int64, so even absurdly
// long numerals cannot overflow.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func RomanToDecimal(numeral string) (int64, error) {
	if numeral == "" {
		return 0, fmt.Errorf("numeral must not be empty")
	}

	var total int64
	previous := 0
	for i := len(numeral) - 1; i >= 0; i-- {
		symbol := rune(numeral[i])
		value, ok := romanValues[symbol]
		if !ok {
			return 0, fmt.Errorf("invalid Roman numeral symbol '%c'", symbol)
		}
		if value >= previous {
			total += int64(value)
		} else {
			total -= int64(value)
		}
		previous = max(previous, value)
	}
	return total, nil
}

// RomanToDecimalPtr is the nil-aware entry point: a nil pointer (Java null) is an error, like the empty string.
func RomanToDecimalPtr(numeral *string) (int64, error) {
	if numeral == nil {
		return 0, fmt.Errorf("numeral must not be empty")
	}
	return RomanToDecimal(*numeral)
}

// DecimalToRoman is an independent encoder (greedy over the standard value table) used by the round-trip test.
func DecimalToRoman(number int) string {
	values := []int{1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1}
	symbols := []string{"M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"}
	var sb strings.Builder
	for i := range values {
		count := number / values[i]
		number %= values[i]
		sb.WriteString(strings.Repeat(symbols[i], count))
	}
	return sb.String()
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

func throwsIllegalArgument(text string) bool {
	_, err := RomanToDecimal(text)
	return err != nil
}

func main() {
	numerals := []string{"XIV", "I", "III", "IV", "IX", "LVIII", "XL", "XC", "CD", "CM", "MCMXCIV", "MMXXVI",
		"MMMCMXCIX"}
	expecteds := []int64{14, 1, 3, 4, 9, 58, 40, 90, 400, 900, 1994, 2026, 3999}

	testNumber := 0
	for i := range numerals {
		testNumber++
		result, _ := RomanToDecimal(numerals[i])
		check(testNumber, result == expecteds[i],
			fmt.Sprintf("%s | Expected: %d, Got: %d", numerals[i], expecteds[i], result))
	}

	testNumber++
	var bad []int
	for n := 1; n < 4000; n++ {
		if got, _ := RomanToDecimal(DecimalToRoman(n)); got != int64(n) {
			bad = append(bad, n)
		}
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("round trip for every number 1..3999 | Bad: %v",
		bad[:min(3, len(bad))]))

	invalid := []string{"", "ABC", "xiv"}
	for _, text := range invalid {
		testNumber++
		check(testNumber, throwsIllegalArgument(text), fmt.Sprintf("'%s' raises an error", text))
	}

	testNumber++
	_, nilErr := RomanToDecimalPtr(nil)
	check(testNumber, nilErr != nil, "nil raises an error")

	testNumber++
	four, _ := RomanToDecimal("IIII")
	five, _ := RomanToDecimal("VX")
	check(testNumber, four == 4 && five == 5,
		"non-canonical numerals are not rejected: IIII = 4, VX = 5 (the single right-to-left rule)")

	testNumber++
	big, _ := RomanToDecimal(strings.Repeat("M", 3_000_000))
	check(testNumber, big == 3_000_000_000, "3,000,000 M's = 3000000000 (the total does not overflow an int32)")

	if failures > 0 {
		os.Exit(1)
	}
}
