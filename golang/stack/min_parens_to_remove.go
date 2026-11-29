//go:build ignore

// This problem was asked by Google.
//
// Given a string of parentheses, write a function to compute the minimum
// number of parentheses to be removed to make the string valid (i.e. each
// open parenthesis is eventually closed).
//
// For example, given the string "()())()", you should return 1. Given the
// string ")(", you should return 2, since we must remove all of them.

package main

import (
	"fmt"
	"os"
)

// MinRemovalsToValid uses a stack to track unmatched '(' characters. Every ')'
// either matches the most recent unmatched '(' (pop it) or is itself unmatched (no
// '(' to pair with, so it must be removed). Whatever '(' remains on the stack at the
// end never found a match either and must also be removed. The total removal count
// is the unmatched ')' seen plus whatever is left on the stack. Characters other
// than parentheses are ignored.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func MinRemovalsToValid(s string) int {
	var stack []byte
	unmatchedClose := 0

	for i := 0; i < len(s); i++ {
		c := s[i]
		if c == '(' {
			stack = append(stack, c)
		} else if c == ')' {
			if len(stack) > 0 {
				stack = stack[:len(stack)-1]
			} else {
				unmatchedClose++
			}
		}
	}

	return unmatchedClose + len(stack)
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
	inputs := []string{"()())()", ")(", "", "()", "(((", ")))", "()()()"}
	expecteds := []int{1, 2, 0, 0, 3, 3, 0}

	number := 0
	for i := range inputs {
		number++
		result := MinRemovalsToValid(inputs[i])
		check(number, result == expecteds[i], fmt.Sprintf("s=\"%s\" | Expected: %d, Got: %d", inputs[i], expecteds[i], result))
	}

	number++
	ignored := MinRemovalsToValid("a(b)c)d(")
	check(number, ignored == 2, fmt.Sprintf("non-parenthesis characters are ignored | Expected: 2, Got: %d", ignored))

	if failures > 0 {
		os.Exit(1)
	}
}
