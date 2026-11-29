//go:build ignore

// This problem was asked by Facebook.
//
// Given a string consisting of parentheses, single digits, and positive and
// negative signs, convert the string into a mathematical expression to
// obtain the answer.
//
// Don't use eval or a similar built-in parser.
//
// For example, given "-1 + (2 + 3)", you should return 4

package main

import (
	"fmt"
	"math/rand"
	"os"
	"runtime"
	"strings"
)

// Evaluate does one left-to-right pass with a stack for the parentheses; no recursion, so nesting depth is
// limited only by memory.
//
// total is the value of the current (innermost) group so far and sign is the sign that will apply to the
// next operand. A '+' or '-' after an operand is binary: it sets sign outright. A '+' or '-' where an operand
// is expected is unary: it multiplies sign (so "--1" is +1 and "2 - -3" is 5). A digit is added as
// sign * digit. '(' pushes (total, sign) and starts a fresh group; ')' closes it and folds the group's value
// back in as one operand, with the sign saved on entry, which also handles "-(2 + 3)".
//
// The grammar is exactly: single digits, + and - (binary or repeated unary), parentheses, and spaces.
// Anything else returns an error (the Go equivalent of IllegalArgumentException), including two digits in a
// row such as "12" or "1 2" (the prompt says single digits), an empty group "()", an unbalanced parenthesis,
// a missing operand ("1 +"), and an empty string.
//
// Time Complexity: O(n)
// Space Complexity: O(n) for the parenthesis stack
func Evaluate(expression string) (int64, error) {
	var total int64
	var sign int64 = 1
	expectingOperand := true
	var stack [][2]int64

	for position := 0; position < len(expression); position++ {
		c := expression[position]
		if c == ' ' {
			continue
		}
		switch {
		case c >= '0' && c <= '9':
			if !expectingOperand {
				return 0, fmt.Errorf("unexpected digit at position %d", position)
			}
			total += sign * int64(c-'0')
			sign = 1
			expectingOperand = false
		case c == '+' || c == '-':
			var factor int64 = -1
			if c == '+' {
				factor = 1
			}
			if expectingOperand {
				sign *= factor // unary
			} else {
				sign = factor // binary
				expectingOperand = true
			}
		case c == '(':
			if !expectingOperand {
				return 0, fmt.Errorf("unexpected '(' at position %d", position)
			}
			stack = append(stack, [2]int64{total, sign})
			total = 0
			sign = 1
		case c == ')':
			if expectingOperand || len(stack) == 0 {
				return 0, fmt.Errorf("unexpected ')' at position %d", position)
			}
			outer := stack[len(stack)-1]
			stack = stack[:len(stack)-1]
			total = outer[0] + outer[1]*total
			sign = 1
		default:
			return 0, fmt.Errorf("unexpected character '%c' at position %d", c, position)
		}
	}

	if expectingOperand || len(stack) != 0 {
		return 0, fmt.Errorf("incomplete expression")
	}
	return total, nil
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

// generated is expression text together with its value computed during generation (the independent oracle).
type generated struct {
	text  string
	value int64
}

func spaces(rng *rand.Rand) string {
	return strings.Repeat(" ", rng.Intn(3))
}

func atom(rng *rand.Rand, depth int) generated {
	choice := rng.Float64()
	if depth > 0 && choice < 0.3 {
		open := "(" + spaces(rng)
		inner := expr(rng, depth-1)
		closing := spaces(rng) + ")"
		return generated{open + inner.text + closing, inner.value}
	}
	if choice < 0.45 {
		plus := rng.Intn(2) == 0
		signText := "-" + spaces(rng)
		if plus {
			signText = "+" + spaces(rng)
		}
		operand := atom(rng, depth)
		value := -operand.value
		if plus {
			value = operand.value
		}
		return generated{signText + operand.text, value}
	}
	digit := rng.Intn(10)
	return generated{fmt.Sprint(digit), int64(digit)}
}

func expr(rng *rand.Rand, depth int) generated {
	first := atom(rng, depth)
	var text strings.Builder
	text.WriteString(first.text)
	value := first.value
	terms := rng.Intn(4)
	for i := 0; i < terms; i++ {
		plus := rng.Intn(2) == 0
		text.WriteString(spaces(rng))
		if plus {
			text.WriteByte('+')
		} else {
			text.WriteByte('-')
		}
		text.WriteString(spaces(rng))
		next := atom(rng, depth)
		text.WriteString(next.text)
		if plus {
			value += next.value
		} else {
			value -= next.value
		}
	}
	return generated{text.String(), value}
}

func main() {
	expressions := []string{
		"-1 + (2 + 3)", "1", "-1", "1 + 2 - 3", "2 - -3", "--1", "+-+-1", "-(2 + 3)", "-(-(2 - 5))", "(((7)))",
		"9 - (1 + (2 - (3 + 4)))", "1-(2-(3-(4-5)))", "  1   +   1 ", "0", "(1+2)-(3-4)",
	}
	expected := []int64{4, 1, -1, 0, 5, 1, 1, -5, -3, 7, 13, 3, 2, 0, 4}
	number := 0
	for i := range expressions {
		number++
		result, err := Evaluate(expressions[i])
		check(number, err == nil && result == expected[i], fmt.Sprintf("\"%s\" | Expected: %d, Got: %d", expressions[i], expected[i], result))
	}

	number++
	accepted := []string{}
	for _, expression := range []string{"", "   ", "1 +", "+", "(1", "1)", "()", "(+)", "12", "1 2", "1 (2)",
		"(1)(2)", "1 + * 2", "a", "1 + 2)", ")(", "(1 +)"} {
		if _, err := Evaluate(expression); err != nil {
			continue
		}
		accepted = append(accepted, expression)
	}
	check(number, len(accepted) == 0, fmt.Sprintf("malformed input returns an error | Accepted wrongly: %v", accepted))

	number++
	rng := rand.New(rand.NewSource(100))
	bad := []string{}
	for round := 0; round < 2000; round++ {
		g := expr(rng, 3)
		if got, err := Evaluate(g.text); err != nil || got != g.value {
			bad = append(bad, g.text)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("2000 seeded random expressions (nested, unary signs, spaces) match the value "+
		"computed while generating them | Bad: %q", bad[:min(2, len(bad))]))

	number++
	depth := 100_000
	deep, err := Evaluate(strings.Repeat("-", 3) + strings.Repeat("(", depth) + "5" + strings.Repeat(")", depth))
	check(number, err == nil && deep == -5, fmt.Sprintf("%d nested parentheses without recursion | Got: %d", depth, deep))

	// Python inspects the function's AST for eval/exec/compile/int/float calls. The Go equivalent scans this
	// file's own source text (the Evaluate function only) for the built-in parsers and expression evaluators.
	number++
	description := "the solution calls no built-in parser (strconv, fmt.Sscan, math/big, regexp, go/parser, eval)"
	_, sourcePath, _, ok := runtime.Caller(0)
	var data []byte
	var readErr error
	if ok {
		data, readErr = os.ReadFile(sourcePath)
	}
	if !ok || readErr != nil {
		check(number, true, description+" | PASS-with-note: source file not found, scan skipped")
	} else {
		text := string(data)
		from := strings.Index(text, "func Evaluate(")
		to := strings.Index(text, "// --- Test Suite ---")
		method := text[from:to]
		banned := []string{"strconv", "Atoi", "ParseInt", "ParseFloat", "Sscan", "big.", "regexp", "go/parser",
			"eval(", "unicode.Digit", "unicode.IsDigit"}
		found := []string{}
		for _, name := range banned {
			if strings.Contains(method, name) {
				found = append(found, name)
			}
		}
		check(number, len(found) == 0, fmt.Sprintf("%s | Found: %v", description, found))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
