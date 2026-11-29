//go:build ignore

// This problem was asked by Facebook.
//
// Given a string of parentheses, find the balanced string that can be
// produced from it using the minimum number of insertions and deletions.
// If there are multiple solutions, return any of them.
//
// For example, given "(()", you could return "(())". Given "))()(", you
// could return "()()()()"

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// BalanceParentheses scans left to right counting currently unmatched '('. A ')'
// with nothing to close is a dead end that must be fixed by either deleting it or
// inserting a '(' before it; a '(' still open at the end must be fixed by deleting
// it or inserting a ')'. Either way each unmatched character costs exactly one
// edit, so the minimum number of edits is (unmatched ')') + (unmatched '('), and no
// edit sequence can do better because every unmatched character needs at least one.
//
// This returns the insertion-only repair, which is what the prompt's examples show
// ("(()" -> "(())", "))()(" -> "()()()()"): insert '(' before each unmatched ')',
// append ')' for each unmatched '('. (The deletion-only repair, dropping those
// characters, uses the same number of edits; see min_parens_to_remove.go for that
// variant.) Any other character returns an error.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func BalanceParentheses(s string) (string, error) {
	var result strings.Builder
	openCount := 0
	for i := 0; i < len(s); i++ {
		c := s[i]
		if c == '(' {
			openCount++
		} else if c == ')' {
			if openCount == 0 {
				result.WriteByte('(')
			} else {
				openCount--
			}
		} else {
			return "", fmt.Errorf("unexpected character '%c'", c)
		}
		result.WriteByte(c)
	}
	result.WriteString(strings.Repeat(")", openCount))
	return result.String(), nil
}

// MinEdits returns the minimum insertions plus deletions needed to balance s
// (without building the string).
func MinEdits(s string) (int, error) {
	openCount := 0
	unmatchedClose := 0
	for i := 0; i < len(s); i++ {
		c := s[i]
		if c == '(' {
			openCount++
		} else if c == ')' {
			if openCount > 0 {
				openCount--
			} else {
				unmatchedClose++
			}
		} else {
			return 0, fmt.Errorf("unexpected character '%c'", c)
		}
	}
	return unmatchedClose + openCount, nil
}

func isBalanced(s string) bool {
	depth := 0
	for i := 0; i < len(s); i++ {
		if s[i] == '(' {
			depth++
		} else {
			depth--
		}
		if depth < 0 {
			return false
		}
	}
	return depth == 0
}

// minEditsBruteForce is an independent oracle: the insert+delete distance from s to
// a target t is len(s) + len(t) - 2 * LCS(s, t). Take the minimum over every
// balanced t up to twice the length of s (more edits than that is never needed).
func minEditsBruteForce(s string) int {
	best := int(^uint(0) >> 1)
	for length := 0; length <= 2*len(s); length += 2 {
		var targets []string
		if length == 0 {
			targets = append(targets, "")
		} else {
			build("", 0, 0, length/2, &targets)
		}
		for _, t := range targets {
			best = min(best, len(s)+len(t)-2*lcs(s, t))
		}
	}
	return best
}

func build(prefix string, opened, closed, half int, out *[]string) {
	if opened == half && closed == half {
		*out = append(*out, prefix)
		return
	}
	if opened < half {
		build(prefix+"(", opened+1, closed, half, out)
	}
	if closed < opened {
		build(prefix+")", opened, closed+1, half, out)
	}
}

func lcs(a, b string) int {
	table := make([][]int, len(a)+1)
	for i := range table {
		table[i] = make([]int, len(b)+1)
	}
	for i := 0; i < len(a); i++ {
		for j := 0; j < len(b); j++ {
			if a[i] == b[j] {
				table[i+1][j+1] = table[i][j] + 1
			} else {
				table[i+1][j+1] = max(table[i][j+1], table[i+1][j])
			}
		}
	}
	return table[len(a)][len(b)]
}

func isSubsequence(small, big string) bool {
	j := 0
	for i := 0; i < len(big) && j < len(small); i++ {
		if big[i] == small[j] {
			j++
		}
	}
	return j == len(small)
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
	result, _ := BalanceParentheses("(()")
	check(1, result == "(())", fmt.Sprintf("prompt example | Expected: (()), Got: %s", result))

	result, _ = BalanceParentheses("))()(")
	check(2, result == "()()()()", fmt.Sprintf("prompt example | Expected: ()()()(), Got: %s", result))

	empty, _ := BalanceParentheses("")
	check(3, empty == "", "empty string")
	same, _ := BalanceParentheses("()()")
	check(4, same == "()()", "already balanced is unchanged")
	wrong, _ := BalanceParentheses(")(")
	check(5, wrong == "()()", fmt.Sprintf("wrong order needs two insertions | Got: %s", wrong))

	e1, _ := MinEdits("(()")
	e2, _ := MinEdits("))()(")
	e3, _ := MinEdits("((((")
	e4, _ := MinEdits("))))")
	ok := e1 == 1 && e2 == 3 && e3 == 4 && e4 == 4
	check(6, ok, "edit counts: 1, 3, 4, 4")

	if _, err := BalanceParentheses("(a)"); err != nil {
		check(7, true, "invalid character returns an error")
	} else {
		check(7, false, "invalid character | Expected: error, Got: no error")
	}

	rng := rand.New(rand.NewSource(26))
	var bad []string
	for round := 0; round < 300; round++ {
		var sb strings.Builder
		length := rng.Intn(7)
		for i := 0; i < length; i++ {
			if rng.Intn(2) == 0 {
				sb.WriteByte('(')
			} else {
				sb.WriteByte(')')
			}
		}
		s := sb.String()
		t, _ := BalanceParentheses(s)
		edits := len(t) - len(s)
		me, _ := MinEdits(s)
		if !isBalanced(t) || !isSubsequence(s, t) || edits != me || edits != minEditsBruteForce(s) {
			bad = append(bad, s+" -> "+t)
		}
	}
	check(8, len(bad) == 0, fmt.Sprintf("300 seeded random strings: balanced, contains the original, edit count equals the "+
		"exhaustive minimum | Bad: %v", bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
