//go:build ignore

// This problem was asked by Google.
//
// A cryptarithmetic puzzle is a mathematical game where the digits of some
// numbers are represented by letters. Each letter represents a unique digit.
//
// For example, a puzzle of the form:
//
//   SEND
// + MORE
// --------
//  MONEY
//
// may have the solution:
//
// {'S': 9, 'E': 5, 'N': 6, 'D': 7, 'M': 1, 'O', 0, 'R': 8, 'Y': 2}
//
// Given a three-word puzzle like the one above, create an algorithm that
// finds a solution.

package main

import (
	"errors"
	"fmt"
	"maps"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// errEmptyWord is returned when a word to evaluate is empty.
var errEmptyWord = errors.New("empty word")

// SolveCryptarithm finds digits for the letters so that first + second = result, with different letters
// getting different digits and no multi-letter word starting with 0. Returns a map {letter -> digit}, or nil
// if there is no solution.
//
// Column-by-column backtracking. Letters are assigned in the order they appear when reading the columns
// from the rightmost (units) column leftwards. As soon as every letter of a column and all the columns to its
// right are known, that column's sum (plus the carry from the column before) is checked against its result
// digit, so wrong choices are cut off after only a few letters instead of after all of them. That is what
// makes 8 letters (about 1.8 million digit assignments) quick.
//
// Words are upper-cased first. If several solutions exist, one is returned. More than 10 distinct letters
// can never work (nil).
//
// Time Complexity: exponential in the number of letters, heavily pruned
// Space Complexity: O(letters)
func SolveCryptarithm(first, second, result string) map[rune]int {
	words := [3][]rune{[]rune(strings.ToUpper(first)), []rune(strings.ToUpper(second)),
		[]rune(strings.ToUpper(result))}
	a := words[0]
	b := words[1]
	c := words[2]
	width := len(c)
	if len(a) > width || len(b) > width {
		return nil // the sum cannot be shorter than an addend
	}

	var order []rune
	for column := 0; column < width; column++ {
		for _, word := range words {
			if column < len(word) {
				letter := word[len(word)-1-column]
				if !slices.Contains(order, letter) {
					order = append(order, letter)
				}
			}
		}
	}
	if len(order) > 10 {
		return nil
	}

	firstLetters := map[rune]bool{}
	for _, word := range words {
		if len(word) > 1 {
			firstLetters[word[0]] = true
		}
	}

	assignedColumns := make([]int, len(order)) // how many columns are fully known after each letter
	known := map[rune]bool{}
	for i := range order {
		known[order[i]] = true
		complete := -1
		for column := 0; column < width; column++ {
			allKnown := true
			for _, word := range words {
				if column < len(word) && !known[word[len(word)-1-column]] {
					allKnown = false
				}
			}
			if allKnown {
				complete = column
			} else {
				break
			}
		}
		assignedColumns[i] = complete
	}

	solver := &solver{a: a, b: b, c: c, width: width, order: order, firstLetters: firstLetters,
		assignedColumns: assignedColumns, values: map[rune]int{}}
	if solver.place(0) {
		return maps.Clone(solver.values)
	}
	return nil
}

type solver struct {
	a, b, c         []rune
	width           int
	order           []rune
	firstLetters    map[rune]bool
	assignedColumns []int
	values          map[rune]int
	used            [10]bool
}

func (s *solver) digitAt(word []rune, column int) int {
	if column < len(word) {
		return s.values[word[len(word)-1-column]]
	}
	return 0
}

func (s *solver) columnsHold(upto int) bool {
	carry := 0
	for column := 0; column <= upto; column++ {
		total := s.digitAt(s.a, column) + s.digitAt(s.b, column) + carry
		if total%10 != s.digitAt(s.c, column) {
			return false
		}
		carry = total / 10
	}
	return upto < s.width-1 || carry == 0
}

func (s *solver) place(index int) bool {
	if index == len(s.order) {
		return true
	}
	letter := s.order[index]
	for digit := 0; digit < 10; digit++ {
		if s.used[digit] || (digit == 0 && s.firstLetters[letter]) {
			continue
		}
		s.values[letter] = digit
		s.used[digit] = true
		if (s.assignedColumns[index] < 0 || s.columnsHold(s.assignedColumns[index])) && s.place(index+1) {
			return true
		}
		s.used[digit] = false
		delete(s.values, letter)
	}
	return false
}

// Evaluate returns the numeric value of a word under the given letter-to-digit map; an empty word returns
// an error.
func Evaluate(word string, values map[rune]int) (int64, error) {
	if word == "" {
		return 0, errEmptyWord
	}
	var value int64
	for _, ch := range strings.ToUpper(word) {
		value = value*10 + int64(values[ch])
	}
	return value, nil
}

// SolveByPermutations is an independent oracle (only for few letters): try every injective assignment of
// digits. Returns nil when there is no solution (or more than 10 letters); an empty word returns an error.
func SolveByPermutations(first, second, result string) (map[rune]int, error) {
	words := [3]string{strings.ToUpper(first), strings.ToUpper(second), strings.ToUpper(result)}
	letterSet := map[rune]bool{}
	for _, word := range words {
		if word == "" {
			return nil, errEmptyWord
		}
		for _, ch := range word {
			letterSet[ch] = true
		}
	}
	if len(letterSet) > 10 {
		return nil, nil
	}
	letters := make([]rune, 0, len(letterSet))
	for ch := range letterSet {
		letters = append(letters, ch)
	}
	slices.Sort(letters)
	var used [10]bool
	return permute(words, letters, 0, map[rune]int{}, &used), nil
}

func permute(words [3]string, letters []rune, index int, values map[rune]int, used *[10]bool) map[rune]int {
	if index == len(letters) {
		for _, w := range words {
			if len([]rune(w)) > 1 && values[[]rune(w)[0]] == 0 {
				return nil
			}
		}
		x, _ := Evaluate(words[0], values)
		y, _ := Evaluate(words[1], values)
		z, _ := Evaluate(words[2], values)
		if x+y == z {
			return maps.Clone(values)
		}
		return nil
	}
	for digit := 0; digit < 10; digit++ {
		if used[digit] {
			continue
		}
		used[digit] = true
		values[letters[index]] = digit
		found := permute(words, letters, index+1, values, used)
		delete(values, letters[index])
		used[digit] = false
		if found != nil {
			return found
		}
	}
	return nil
}

// isValidSolution is true when the solution adds up, uses distinct digits and gives no multi-letter word a
// leading zero.
func isValidSolution(puzzle [3]string, solution map[rune]int) bool {
	if solution == nil {
		return false
	}
	x, errX := Evaluate(puzzle[0], solution)
	y, errY := Evaluate(puzzle[1], solution)
	z, errZ := Evaluate(puzzle[2], solution)
	if errX != nil || errY != nil || errZ != nil {
		return false
	}
	digits := map[int]bool{}
	for _, d := range solution {
		digits[d] = true
	}
	ok := x+y == z && len(digits) == len(solution)
	for _, w := range puzzle {
		if len(w) > 1 && solution[rune(w[0])] == 0 {
			ok = false
		}
	}
	return ok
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
	solution := SolveCryptarithm("SEND", "MORE", "MONEY")
	expected := map[rune]int{'S': 9, 'E': 5, 'N': 6, 'D': 7, 'M': 1, 'O': 0, 'R': 8, 'Y': 2}
	check(1, maps.Equal(expected, solution), fmt.Sprintf("SEND + MORE = MONEY, the prompt's solution | Got: %v", solution))

	puzzles := [][3]string{{"TWO", "TWO", "FOUR"}, {"CROSS", "ROADS", "DANGER"}, {"A", "B", "C"}}
	number := 1
	for _, puzzle := range puzzles {
		number++
		solution = SolveCryptarithm(puzzle[0], puzzle[1], puzzle[2])
		check(number, isValidSolution(puzzle, solution), fmt.Sprintf("%s + %s = %s has a valid solution | Got: %v",
			puzzle[0], puzzle[1], puzzle[2], solution))
	}

	check(5, SolveCryptarithm("AA", "BB", "CCC") == nil, "AA + BB = CCC is impossible | Expected: nil")
	check(6, SolveCryptarithm("ABC", "D", "EF") == nil, "the sum is shorter than an addend | Expected: nil")
	check(7, SolveCryptarithm("ABCDEF", "GHIJKL", "MNOPQRS") == nil,
		"13 distinct letters cannot get distinct digits | Expected: nil")
	check(8, SolveCryptarithm("A", "A", "B") != nil, "A + A = B (solutions exist, e.g. 1 + 1 = 2)")

	solution = SolveCryptarithm("send", "more", "money")
	check(9, maps.Equal(expected, solution), "lower-case input is accepted")

	rng := rand.New(rand.NewSource(69))
	var bad []string
	sawSolvable := false
	sawUnsolvable := false
	for round := 0; round < 80; round++ {
		var words [3]string
		for w := 0; w < 3; w++ {
			length := 1 + rng.Intn(3)
			letters := make([]byte, length)
			for i := range letters {
				letters[i] = "ABCDE"[rng.Intn(5)]
			}
			words[w] = string(letters)
		}
		ours := SolveCryptarithm(words[0], words[1], words[2])
		theirs, _ := SolveByPermutations(words[0], words[1], words[2])
		if theirs != nil {
			sawSolvable = true
		} else {
			sawUnsolvable = true
		}
		valid := ours == nil || isValidSolution(words, ours)
		if (ours == nil) != (theirs == nil) || !valid {
			bad = append(bad, strings.Join(words[:], " "))
		}
	}
	ok := len(bad) == 0 && sawSolvable && sawUnsolvable
	check(10, ok, fmt.Sprintf("80 seeded random puzzles agree with the all-assignments search on solvable vs not, and every "+
		"solution is valid | Bad: %v", bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
