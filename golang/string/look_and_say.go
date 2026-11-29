//go:build ignore

// This problem was asked by Epic.
//
// The "look and say" sequence is defined as follows: beginning with the term
// 1, each subsequent term visually describes the digits appearing in the
// previous term. The first few terms are as follows:
//
// 1
// 11
// 21
// 1211
// 111221
//
// As an example, the fourth term is 1211, since the third term consists of
// one 2 and one 1.
//
// Given an integer N, print the Nth term of this sequence.

package main

import (
	"errors"
	"fmt"
	"io"
	"math"
	"os"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

// ErrIllegalArgument is returned for N < 1.
var ErrIllegalArgument = errors.New("illegal argument")

// NextTerm reads a term aloud: each run of equal digits becomes (run length)(digit).
func NextTerm(term string) string {
	var out strings.Builder
	i := 0
	for i < len(term) {
		digit := term[i]
		j := i
		for j < len(term) && term[j] == digit {
			j++
		}
		out.WriteString(strconv.Itoa(j - i))
		out.WriteByte(digit)
		i = j
	}
	return out.String()
}

// LookAndSay returns the Nth term. The 1st term is "1"; each later term is NextTerm of the one before. The
// result is a string (it grows by about 30% per step, and quickly outgrows any integer type, so a string is
// the natural type). Returns an error wrapping ErrIllegalArgument for N < 1.
//
// Time Complexity: O(total length of all terms up to N), about O(1.3^N)
// Space Complexity: O(length of the Nth term)
func LookAndSay(n int) (string, error) {
	if n < 1 {
		return "", fmt.Errorf("%w: N must be at least 1", ErrIllegalArgument)
	}
	term := "1"
	for i := 0; i < n-1; i++ {
		term = NextTerm(term)
	}
	return term, nil
}

// fprintNthTerm writes the Nth term to w (a writer so that the output can be captured by a test).
func fprintNthTerm(w io.Writer, n int) error {
	term, err := LookAndSay(n)
	if err != nil {
		return err
	}
	_, err = fmt.Fprintln(w, term)
	return err
}

// PrintNthTerm prints the Nth term, as the prompt asks.
func PrintNthTerm(n int) error {
	return fprintNthTerm(os.Stdout, n)
}

// Go's regexp (RE2) has no backreferences, so a run of equal digits is matched as an alternation of
// per-digit runs.
var runPattern = regexp.MustCompile(`0+|1+|2+|3+|4+|5+|6+|7+|8+|9+`)

// LookAndSayByRegex is an independent oracle: the same rewrite done with a regular expression.
func LookAndSayByRegex(n int) string {
	term := "1"
	for i := 0; i < n-1; i++ {
		term = runPattern.ReplaceAllStringFunc(term, func(run string) string {
			return strconv.Itoa(len(run)) + run[:1]
		})
	}
	return term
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

// mustLookAndSay is for arguments known to be valid.
func mustLookAndSay(n int) string {
	term, err := LookAndSay(n)
	if err != nil {
		panic(err)
	}
	return term
}

func main() {
	expectedTerms := []string{"1", "11", "21", "1211", "111221", "312211", "13112221", "1113213211", "31131211131221"}
	for number := 1; number <= len(expectedTerms); number++ {
		result := mustLookAndSay(number)
		check(number, result == expectedTerms[number-1],
			fmt.Sprintf("term %d | Expected: %s, Got: %s", number, expectedTerms[number-1], result))
	}

	check(10, mustLookAndSay(4) == "1211", "prompt: the fourth term is 1211 (one 2, one 1 read off '21')")

	check(11, NextTerm("3322") == "2322", "one run of 3s and one run of 2s: 'two 3s, two 2s'")
	check(12, NextTerm(strings.Repeat("1", 12)) == "121",
		"a run longer than 9 is written with its full count ('12' then '1')")

	var buffer strings.Builder
	printErr := fprintNthTerm(&buffer, 5)
	check(13, printErr == nil && buffer.String() == "111221\n", "printNthTerm prints the term")

	var bad []string
	for n := 1; n <= 30; n++ {
		if mustLookAndSay(n) != LookAndSayByRegex(n) {
			bad = append(bad, strconv.Itoa(n))
		}
	}
	check(14, len(bad) == 0, "terms 1..30 match the regex implementation | Bad: ["+strings.Join(bad, ", ")+"]")

	expectedLengths := []int{1, 2, 2, 4, 6, 6, 8, 10, 14, 20, 26, 34, 46, 62, 78, 102, 134, 176, 226, 302}
	lengthsOk := true
	var lengths []string
	for n := 1; n <= 20; n++ {
		length := len(mustLookAndSay(n))
		lengths = append(lengths, strconv.Itoa(length))
		lengthsOk = lengthsOk && length == expectedLengths[n-1]
	}
	check(15, lengthsOk, "the known term lengths (OEIS A005341) for 1..20 | Got: ["+strings.Join(lengths, ", ")+"]")

	digitSet := map[byte]bool{}
	for n := 1; n <= 30; n++ {
		term := mustLookAndSay(n)
		for i := 0; i < len(term); i++ {
			digitSet[term[i]] = true
		}
	}
	var digitList []string
	for d := range digitSet {
		digitList = append(digitList, string(d))
	}
	sort.Strings(digitList)
	digits := "[" + strings.Join(digitList, ", ") + "]"
	ratio := float64(len(mustLookAndSay(41))) / float64(len(mustLookAndSay(40)))
	check(16, digits == "[1, 2, 3]" && math.Abs(ratio-1.30357726903429) < 0.01,
		fmt.Sprintf("only digits 1, 2, 3 ever occur, and the length ratio approaches Conway's constant 1.3036 | Digits: %s, ratio: %.4f",
			digits, ratio))

	invalid := []int{0, -3}
	for offset := range invalid {
		_, err := LookAndSay(invalid[offset])
		check(17+offset, errors.Is(err, ErrIllegalArgument), fmt.Sprintf("N=%d raises ErrIllegalArgument", invalid[offset]))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
