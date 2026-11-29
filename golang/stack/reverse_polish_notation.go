//go:build ignore

// This problem was asked by Jane Street.
//
// Given an arithmetic expression in Reverse Polish Notation, write a
// program to evaluate it.
//
// The expression is given as a list of numbers and operands. For example:
// [5, 3, '+'] should return 5 + 3 = 8.
//
// For example, [15, 7, 1, 1, '+', '-', '/', 3, '*', 2, 1, 1, '+', '+', '-']
// should return 5, since it is equivalent to
// ((15 / (7 - (1 + 1))) * 3) - (2 + (1 + 1)) = 5.
//
// You can assume the given expression is always valid.

package main

import (
	"errors"
	"fmt"
	"os"
	"slices"
	"strings"
)

// Sentinel errors, the Go counterparts of the Java exception types.
var (
	// ErrNoSuchElement: operator without two operands, or an empty expression.
	ErrNoSuchElement = errors.New("no such element")
	// ErrIllegalArgument: a token that is neither a number nor an operator.
	ErrIllegalArgument = errors.New("illegal argument")
	// ErrDivisionByZero: division by zero.
	ErrDivisionByZero = errors.New("division by zero")
)

// toFloat converts any Go numeric token to float64.
func toFloat(token any) (float64, bool) {
	switch v := token.(type) {
	case int:
		return float64(v), true
	case int8:
		return float64(v), true
	case int16:
		return float64(v), true
	case int32:
		return float64(v), true
	case int64:
		return float64(v), true
	case uint:
		return float64(v), true
	case uint8:
		return float64(v), true
	case uint16:
		return float64(v), true
	case uint32:
		return float64(v), true
	case uint64:
		return float64(v), true
	case float32:
		return float64(v), true
	case float64:
		return v, true
	}
	return 0, false
}

// EvaluateRpn scans left to right with a stack: a number (any Go numeric type) is
// pushed; an operator (one of the strings "+", "-", "*", "/") pops the top two
// values (the right operand first, then the left), applies itself, and pushes the
// result. The single value left at the end is the answer. All arithmetic is done in
// float64, and division is true division, so 7 2 / gives 3.5 (Python's ints and
// floats collapse to one numeric type; 5.0 equals 5).
//
// The expression is assumed valid, as in the prompt; malformed input fails with
// ErrNoSuchElement (operator without two operands, empty expression) or
// ErrIllegalArgument (a token that is neither a number nor an operator). Dividing by
// zero returns ErrDivisionByZero, like Python's ZeroDivisionError. The token slice
// is not modified. (If a malformed expression leaves several values, the Java
// original returned the bottom of the stack, i.e. the first pushed; so does this.)
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func EvaluateRpn(tokens []any) (float64, error) {
	var stack []float64
	for _, token := range tokens {
		if num, ok := toFloat(token); ok {
			stack = append(stack, num)
		} else if op, ok := token.(string); ok && (op == "+" || op == "-" || op == "*" || op == "/") {
			if len(stack) < 2 {
				return 0, ErrNoSuchElement
			}
			right := stack[len(stack)-1]
			left := stack[len(stack)-2]
			stack = stack[:len(stack)-2]
			value, err := apply(op, left, right)
			if err != nil {
				return 0, err
			}
			stack = append(stack, value)
		} else {
			return 0, fmt.Errorf("%w: unexpected token %v", ErrIllegalArgument, token)
		}
	}
	if len(stack) == 0 {
		return 0, fmt.Errorf("%w: empty expression", ErrNoSuchElement)
	}
	return stack[0], nil
}

func apply(operator string, left, right float64) (float64, error) {
	switch operator {
	case "+":
		return left + right, nil
	case "-":
		return left - right, nil
	case "*":
		return left * right, nil
	default:
		if right == 0 {
			return 0, ErrDivisionByZero
		}
		return left / right, nil
	}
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

// showTokens renders tokens like Java's Arrays.toString: [5, 3, +].
func showTokens(tokens []any) string {
	parts := make([]string, len(tokens))
	for i, t := range tokens {
		parts[i] = fmt.Sprint(t)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	tokenLists := [][]any{
		{5, 3, "+"},
		{15, 7, 1, 1, "+", "-", "/", 3, "*", 2, 1, 1, "+", "+", "-"},
		{42},
		{2, 3, "-"}, // operand order matters for '-'
		{8, 2, "/"}, // ... and for '/'
		{7, 2, "/"},
		{3, 4, "*", 5, "+"},
		{5, 1, 2, "+", 4, "*", "+", 3, "-"},
		{-3, 2, "*"},  // negative numbers
		{1.5, 2, "*"}, // float operands
	}
	expecteds := []float64{8, 5, 42, -1, 4, 3.5, 17, 14, -6, 3.0}

	for i, tokens := range tokenLists {
		snapshot := slices.Clone(tokens)
		result, err := EvaluateRpn(tokens)
		ok := err == nil && result == expecteds[i] && slices.Equal(tokens, snapshot)
		check(i+1, ok, fmt.Sprintf("%s | Expected: %.1f, Got: %.1f", showTokens(tokens), expecteds[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
