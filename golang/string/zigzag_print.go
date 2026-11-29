//go:build ignore

// This problem was asked by PayPal.
//
// Given a string and a number of lines k, print the string in zigzag form.
// In zigzag, characters are printed out diagonally from top left to bottom
// right until reaching the kth line, then back up to top right, and so on.
//
// For example, given the sentence "thisisazigzag" and k = 4, you should
// print:
//
// t     a     g
//  h   s z   a
//   i i   i z
//    s     g

package main

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"math/rand"
	"os"
	"slices"
	"strings"
	"unicode"
)

var errBadK = errors.New("k must be at least 1")

func rstrip(row []rune) string {
	end := len(row)
	for end > 0 && unicode.IsSpace(row[end-1]) {
		end--
	}
	return string(row[:end])
}

func newRows(k, width int) [][]rune {
	rows := make([][]rune, k)
	for i := range rows {
		rows[i] = slices.Repeat([]rune{' '}, width)
	}
	return rows
}

// ZigzagLines: character i of the text is printed in column i. Its line follows a bouncing counter: it moves
// down one line at a time until it reaches line k - 1, then up until line 0, and so on. Each character is
// written into its line's row of spaces, and every line is returned without trailing spaces. Exactly k lines
// are returned (lines the text never reaches are empty strings), and k = 1 gives the text itself. Characters
// are runes (Unicode code points; Java used UTF-16 chars).
//
// Returns an error for k < 1.
//
// Time Complexity: O(n * k) to build k rows of n cells
// Space Complexity: O(n * k)
func ZigzagLines(text string, k int) ([]string, error) {
	if k < 1 {
		return nil, errBadK
	}

	chars := []rune(text)
	rows := newRows(k, len(chars))
	line := 0
	step := 1
	for column, ch := range chars {
		rows[line][column] = ch
		if k > 1 {
			if line == 0 {
				step = 1
			} else if line == k-1 {
				step = -1
			}
			line += step
		}
	}
	result := make([]string, 0, k)
	for _, row := range rows {
		result = append(result, rstrip(row))
	}
	return result, nil
}

// PrintZigzag writes the zigzag picture to standard output.
func PrintZigzag(text string, k int) error {
	return printZigzagTo(os.Stdout, text, k)
}

// printZigzagTo writes the zigzag picture to w (lets the tests capture the output).
func printZigzagTo(w io.Writer, text string, k int) error {
	lines, err := ZigzagLines(text, k)
	if err != nil {
		return err
	}
	for _, line := range lines {
		if _, err := fmt.Fprintln(w, line); err != nil {
			return err
		}
	}
	return nil
}

// ZigzagLinesByFormula is an independent oracle: the line of character i is its position in the cycle of
// length 2(k - 1), folded.
func ZigzagLinesByFormula(text string, k int) []string {
	if k == 1 {
		return []string{text}
	}
	chars := []rune(text)
	period := 2 * (k - 1)
	rows := newRows(k, len(chars))
	for i, ch := range chars {
		position := i % period
		if position >= k {
			position = period - position
		}
		rows[position][i] = ch
	}
	result := make([]string, 0, k)
	for _, row := range rows {
		result = append(result, rstrip(row))
	}
	return result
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

func ljust(s string, width int) string {
	return s + strings.Repeat(" ", max(0, width-len(s)))
}

func main() {
	expected := []string{"t     a     g",
		" h   s z   a",
		"  i i   i z",
		"   s     g"}
	result, _ := ZigzagLines("thisisazigzag", 4)
	check(1, slices.Equal(result, expected), fmt.Sprintf("prompt example (k = 4) | Got: %q", result))

	result, _ = ZigzagLines("abcdef", 1)
	check(2, slices.Equal(result, []string{"abcdef"}), fmt.Sprintf("one line is the plain string | Got: %q", result))

	result, _ = ZigzagLines("abcde", 2)
	check(3, slices.Equal(result, []string{"a c e", " b d"}), fmt.Sprintf("two lines alternate | Got: %q", result))

	result, _ = ZigzagLines("abc", 5)
	check(4, slices.Equal(result, []string{"a", " b", "  c", "", ""}),
		fmt.Sprintf("k larger than the text: only the descending diagonal, empty lines after | Got: %q", result))

	result, _ = ZigzagLines("", 3)
	check(5, slices.Equal(result, []string{"", "", ""}), fmt.Sprintf("empty text gives k empty lines | Got: %q", result))

	result, _ = ZigzagLines("abcdefg", 3)
	expected = []string{"a   e", " b d f", "  c   g"}
	check(6, slices.Equal(result, expected), fmt.Sprintf("k = 3 | Expected: %q, Got: %q", expected, result))

	_, err := ZigzagLines("abc", 0)
	check(7, err != nil, "k = 0 raises an error")

	var buffer bytes.Buffer
	_ = printZigzagTo(&buffer, "thisisazigzag", 4) // Java redirected System.out; Go writes to a buffer instead
	printed := strings.ReplaceAll(buffer.String(), "\r\n", "\n")
	check(8, printed == "t     a     g\n h   s z   a\n  i i   i z\n   s     g\n",
		"printZigzag writes the prompt's picture")

	rng := rand.New(rand.NewSource(72))
	var bad []string
	for round := 0; round < 300; round++ {
		length := rng.Intn(26)
		sb := make([]byte, length)
		for i := range sb {
			sb[i] = "abcdefgh"[rng.Intn(8)]
		}
		text := string(sb)
		k := 1 + rng.Intn(8)
		lines, _ := ZigzagLines(text, k)
		if !slices.Equal(lines, ZigzagLinesByFormula(text, k)) || len(lines) != k {
			bad = append(bad, fmt.Sprintf("%s/%d", text, k))
		}
		// Reading the picture column by column must give the text back.
		width := len(text)
		padded := make([]string, 0, len(lines))
		for _, line := range lines {
			padded = append(padded, ljust(line, width))
		}
		var reread []byte
		for c := 0; c < width; c++ {
			for _, row := range padded {
				if row[c] != ' ' {
					reread = append(reread, row[c])
					break
				}
			}
		}
		if string(reread) != text {
			bad = append(bad, fmt.Sprintf("reread %s/%d", text, k))
		}
	}
	if len(bad) > 2 {
		bad = bad[:2]
	}
	check(9, len(bad) == 0, fmt.Sprintf("300 seeded random cases match the formula-based layout and re-reading the columns "+
		"gives the text back | Bad: %q", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
