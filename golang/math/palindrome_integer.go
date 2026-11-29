//go:build ignore

// This problem was asked by Palantir.
//
// Write a program that checks whether an integer is a palindrome. For
// example, 121 is a palindrome, as well as 888. 678 is not a palindrome. Do
// not convert the integer into a string.

package main

import (
	"fmt"
	"math"
	"os"
	"slices"
	"strconv"
)

// IsPalindromeNumber reverses only the second half of the digits and compares it with the first half.
// Repeatedly move the last digit of n onto reversedHalf until reversedHalf >= n, which happens after half the
// digits have moved; an odd digit count leaves the middle digit in reversedHalf, so drop it with / 10 before
// comparing. Reversing just half also means there is no overflow risk with fixed-width integers (this holds for
// every int64, including math.MaxInt64).
//
// Negative numbers are not palindromes (the minus sign has no mirror). A number ending in 0 can't be one
// either, unless it is 0 itself.
//
// Time Complexity: O(log10 n)
// Space Complexity: O(1)
func IsPalindromeNumber(n int64) bool {
	if n < 0 || (n%10 == 0 && n != 0) {
		return false
	}

	var reversedHalf int64
	for n > reversedHalf {
		reversedHalf = reversedHalf*10 + n%10
		n /= 10
	}
	return n == reversedHalf || n == reversedHalf/10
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

// palindromeByString: the prompt forbids converting to a string in the solution; a string oracle is fine in a test.
func palindromeByString(n int64) bool {
	s := strconv.FormatInt(n, 10)
	r := []byte(s)
	slices.Reverse(r)
	return n >= 0 && s == string(r)
}

func main() {
	inputs := []int64{121, 888, 678, 0, 7, 10, 100, 11, 12, 1221, 12321, 123321, -121, 1000021,
		2147447412, // larger than a 32-bit-safe full reversal
		1000000000000000001}
	expected := []bool{true, true, false, true, true, false, false, true, false, true, true, true, false, false,
		true, true}
	number := 0
	for i := range inputs {
		number++
		result := IsPalindromeNumber(inputs[i])
		check(number, result == expected[i], fmt.Sprintf("n=%d | Expected: %t, Got: %t", inputs[i], expected[i], result))
	}

	number++
	bad := []int64{}
	for n := int64(-50); n < 20000; n++ {
		if IsPalindromeNumber(n) != palindromeByString(n) {
			bad = append(bad, n)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("every integer from -50 to 19999 matches a string-based oracle | Bad: %v", bad[:min(5, len(bad))]))

	// Fixed-width extremes must neither overflow nor misreport.
	number++
	check(number, !IsPalindromeNumber(math.MaxInt64) && !IsPalindromeNumber(math.MinInt64) &&
		IsPalindromeNumber(9_000_000_000_000_000_009) &&
		IsPalindromeNumber(9_223_372_036_302_763_229) == palindromeByString(9_223_372_036_302_763_229),
		"extreme int64 values (math.MaxInt64, math.MinInt64, 19-digit palindrome) are handled without overflow")

	if failures > 0 {
		os.Exit(1)
	}
}
