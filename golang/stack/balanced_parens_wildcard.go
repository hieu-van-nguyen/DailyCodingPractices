//go:build ignore

// This problem was asked by Microsoft.
//
// You're given a string consisting solely of (, ), and *. * can represent
// either a (, ), or an empty string. Determine whether the parentheses are
// balanced.
//
// For example, (()* and (*) are balanced. )*( is not balanced
//
// (See balanced_brackets.go for the plain version with no wildcard and
// several bracket types.)

package main

import (
	"fmt"
	"os"
)

// IsBalanced tracks the range of possible open-parenthesis counts after each character, as [low, high]:
//   - '(' : both bounds +1
//   - ')' : both bounds -1
//   - '*' : low -1 (acts as ')'), high +1 (acts as '(')
//
// high is the most opens we could have; if it ever goes negative, even treating every '*' as '(' there are
// too many ')', so fail. low is clamped at 0 since a negative count means "treat that '*' as empty instead".
// At the end, 0 must be reachable, i.e. low == 0. As in the Python version, any character other than '('
// and ')' is treated like '*'.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func IsBalanced(s string) bool {
	low, high := 0, 0
	for i := 0; i < len(s); i++ {
		switch s[i] {
		case '(':
			low++
			high++
		case ')':
			low--
			high--
		default:
			low--
			high++
		}
		if high < 0 {
			return false
		}
		low = max(low, 0)
	}
	return low == 0
}

// IsBalancedByBruteForce is an independent oracle (exponential): try every way of turning each '*' into
// '(', ')' or nothing.
func IsBalancedByBruteForce(s string) bool {
	return tryFrom(s, 0, 0)
}

func tryFrom(s string, index, open int) bool {
	if open < 0 {
		return false
	}
	if index == len(s) {
		return open == 0
	}
	switch s[index] {
	case '(':
		return tryFrom(s, index+1, open+1)
	case ')':
		return tryFrom(s, index+1, open-1)
	}
	return tryFrom(s, index+1, open+1) || tryFrom(s, index+1, open-1) || tryFrom(s, index+1, open)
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
	inputs := []string{
		"(()*", "(*)", ")*(", "", "*", "***",
		"(((***", // each of the 3 stars acts as ')'
		"(((**",  // 3 opens but only 2 stars to close them
		"(", ")", "(*", "*)", "(*))", "(()",
		"())*", // the stars come too late to help the early ')'
		"*(",   // a star before '(' can't close it
	}
	expected := []bool{true, true, false, true, true, true, true, false, false, false, true, true, true, false,
		false, false}
	number := 0
	for i := range inputs {
		number++
		result := IsBalanced(inputs[i])
		check(number, result == expected[i], fmt.Sprintf("s=\"%s\" | Expected: %v, Got: %v", inputs[i], expected[i], result))
	}

	// Extra check: the range algorithm agrees with the exhaustive oracle on every string up to length 8.
	number++
	alphabet := []byte{'(', ')', '*'}
	mismatches := 0
	checked := 0
	for length := 0; length <= 8; length++ {
		total := 1
		for i := 0; i < length; i++ {
			total *= 3
		}
		for code := 0; code < total; code++ {
			sb := make([]byte, 0, length)
			rest := code
			for i := 0; i < length; i++ {
				sb = append(sb, alphabet[rest%3])
				rest /= 3
			}
			s := string(sb)
			checked++
			if IsBalanced(s) != IsBalancedByBruteForce(s) {
				mismatches++
			}
		}
	}
	check(number, mismatches == 0, fmt.Sprintf("%d strings of '(', ')' and '*' (every one up to length 8) match "+
		"the exhaustive oracle | Mismatches: %d", checked, mismatches))

	if failures > 0 {
		os.Exit(1)
	}
}
