//go:build ignore

// This problem was asked by Facebook.
//
// Given a string of round, curly, and square open and closing brackets,
// return whether the brackets are balanced (well-formed).
//
// For example, given the string "([])[]({})", you should return true.
//
// Given the string "([)]" or "((()", you should return false.

package main

import (
	"fmt"
	"os"
	"strings"
)

// IsBalanced pushes every opening bracket. On a closing bracket, it must match the bracket on top of the
// stack (LIFO order); any mismatch, or a closing bracket with nothing left to match, means the string is
// invalid. Leftover openers at the end also mean the string is invalid. Any other character is ignored.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func IsBalanced(s string) bool {
	var stack []rune
	for _, c := range s {
		var opener rune
		switch c {
		case ')':
			opener = '('
		case ']':
			opener = '['
		case '}':
			opener = '{'
		}
		if c == '(' || c == '[' || c == '{' {
			stack = append(stack, c)
		} else if opener != 0 {
			if len(stack) == 0 {
				return false
			}
			top := stack[len(stack)-1]
			stack = stack[:len(stack)-1]
			if top != opener {
				return false
			}
		}
	}
	return len(stack) == 0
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
	inputs := []string{"([])[]({})", "([)]", "((()", "", "()", "(]", "([{}])", ")(", "(((())))"}
	expected := []bool{true, false, false, true, true, false, true, false, true}
	number := 0
	for i := range inputs {
		number++
		result := IsBalanced(inputs[i])
		check(number, result == expected[i], fmt.Sprintf("Input: \"%s\" | Expected: %v, Got: %v", inputs[i], expected[i], result))
	}

	// Extra checks: other characters are ignored, and very deep nesting works (the stack is iterative).
	number++
	check(number, IsBalanced("a(b[c]{d}e)f") && !IsBalanced("a(b]c") && IsBalanced("no brackets at all"),
		"characters other than brackets are ignored")

	number++
	depth := 500_000
	deep := strings.Repeat("([{", depth) + strings.Repeat("}])", depth)
	check(number, IsBalanced(deep) && !IsBalanced(deep+")"), fmt.Sprintf("%d nested brackets without recursion", 3*depth))

	if failures > 0 {
		os.Exit(1)
	}
}
