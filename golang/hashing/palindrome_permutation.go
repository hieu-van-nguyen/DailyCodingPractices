//go:build ignore

// This problem was asked by Amazon.
//
// Given a string, determine whether any permutation of it is a palindrome.
//
// For example, carrace should return true, since it can be rearranged to
// form racecar, which is a palindrome. daily should return false, since
// there's no rearrangement that can form a palindrome

package main

import (
	"fmt"
	"os"
)

// CanFormPalindrome reports whether some permutation of s is a palindrome.
//
// A string can be rearranged into a palindrome exactly when at most one character has an odd count: every
// character needs a partner on the other half, except possibly one in the middle (and only when the length
// is odd). Characters (Unicode code points) are compared exactly, so 'A' and 'a' differ and spaces count as
// characters.
//
// Time Complexity: O(n)
// Space Complexity: O(k), where k is the number of distinct characters
func CanFormPalindrome(s string) bool {
	counts := map[rune]int{}
	for _, r := range s {
		counts[r]++
	}
	oddCounts := 0
	for _, count := range counts {
		if count%2 == 1 {
			oddCounts++
		}
	}
	return oddCounts <= 1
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
	inputs := []string{"carrace", "daily", "", "a", "aa", "ab", "aab", "aabb", "aabbc", "aabbcd", "Aa", "a a", "abcabc", "abcabd"}
	expecteds := []bool{true, false, true, true, true, false,
		true,                                    // odd length, one odd count
		true,                                    // even length, all even counts
		true, false /* two odd counts */, false, /* case-sensitive */
		true, // the space is a character: a, ' ', a
		true, false /* c and d each appear once */}
	number := 0
	for i := range inputs {
		number++
		result := CanFormPalindrome(inputs[i])
		check(number, result == expecteds[i], fmt.Sprintf("s=\"%s\" | Expected: %v, Got: %v", inputs[i], expecteds[i], result))
	}

	number++
	smiley := "\U0001F600" // one character outside the BMP (two UTF-16 units in Java, one rune in Go)
	grin := "\U0001F601"
	check(number, CanFormPalindrome(smiley+smiley) && CanFormPalindrome(smiley+"a"+smiley) &&
		!CanFormPalindrome(smiley+grin),
		"characters outside the BMP are counted as single characters, not as UTF-16 halves")

	if failures > 0 {
		os.Exit(1)
	}
}
