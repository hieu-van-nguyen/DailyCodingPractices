//go:build ignore

// This problem was asked by Salesforce.
//
// The number 6174 is known as Kaprekar's contant, after the mathematician who
// discovered an associated property: for all four-digit numbers with at least
// two distinct digits, repeatedly applying a simple procedure eventually
// results in this value. The procedure is as follows:
//
// - For a given input x, create two new numbers that consist of the digits in
//   x in ascending and descending order.
// - Subtract the smaller number from the larger number.
//
// For example, this algorithm terminates in three steps when starting from
// 1234:
//
// 4321 - 1234 = 3087
// 8730 - 0378 = 8352
// 8532 - 2358 = 6174
//
// Write a function that returns how many steps this will take for a given
// input N.

package main

import (
	"errors"
	"fmt"
	"os"
	"slices"
	"sort"
	"strconv"
	"strings"
)

const kaprekarConstant = 6174

// KaprekarStep is one round of the procedure on a four-digit number (leading zeros kept, e.g. 378 is 0378).
func KaprekarStep(number int) int {
	digits := []byte(fmt.Sprintf("%04d", number))
	slices.Sort(digits)
	ascending, _ := strconv.Atoi(string(digits))
	slices.Reverse(digits)
	descending, _ := strconv.Atoi(string(digits))
	return descending - ascending
}

// KaprekarSequence returns the values visited from number until 6174 is reached, starting with number itself and
// ending with 6174. For 1234 this is [1234, 3087, 8352, 6174]. The input is treated as a four-digit number
// with leading zeros (so 1 means 0001).
//
// It returns an error unless 0 <= number <= 9999, or if all four digits are the same
// (including 0000): that collapses to 0000 and never reaches 6174.
func KaprekarSequence(number int) ([]int, error) {
	if number < 0 || number > 9999 {
		return nil, errors.New("number must have at most four digits")
	}
	if distinctDigits(number) == 1 {
		return nil, errors.New("number needs at least two distinct digits")
	}
	sequence := []int{number}
	for sequence[len(sequence)-1] != kaprekarConstant {
		sequence = append(sequence, KaprekarStep(sequence[len(sequence)-1]))
	}
	return sequence, nil
}

// KaprekarSteps returns how many applications of the procedure it takes to reach 6174 from number (so 1234 takes
// 3, and 6174 itself takes 0). The prompt's guarantee, that every such number gets there, is what makes the loop
// finite; in fact it never needs more than 7 steps.
//
// Time Complexity: O(1): at most 7 steps on four digits
// Space Complexity: O(1)
func KaprekarSteps(number int) (int, error) {
	sequence, err := KaprekarSequence(number)
	if err != nil {
		return 0, err
	}
	return len(sequence) - 1, nil
}

// KaprekarStepByArithmetic is an independent oracle for one step: pull the digits out with division and rebuild
// both numbers by arithmetic.
func KaprekarStepByArithmetic(number int) int {
	digits := make([]int, 4)
	for i := 0; i < 4; i++ {
		digits[i] = number % 10
		number /= 10
	}
	lowFirst := slices.Clone(digits)
	slices.Sort(lowFirst)
	ascending := 0
	descending := 0
	pow := 1
	for i := 0; i < 4; i++ {
		ascending += lowFirst[i] * (1000 / pow)
		descending += lowFirst[i] * pow
		pow *= 10
	}
	return descending - ascending
}

func distinctDigits(number int) int {
	set := map[rune]struct{}{}
	for _, c := range fmt.Sprintf("%04d", number) {
		set[c] = struct{}{}
	}
	return len(set)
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

func head(list []int, count int) []int {
	return list[:min(count, len(list))]
}

// formatIntMap prints like Java's TreeMap.toString: {k=v, k=v}.
func formatIntMap(m map[int]int) string {
	keys := make([]int, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Ints(keys)
	parts := make([]string, 0, len(keys))
	for _, k := range keys {
		parts = append(parts, fmt.Sprintf("%d=%d", k, m[k]))
	}
	return "{" + strings.Join(parts, ", ") + "}"
}

func main() {
	result, _ := KaprekarSequence(1234)
	check(1, slices.Equal(result, []int{1234, 3087, 8352, 6174}), fmt.Sprintf("prompt trace for 1234 | Got: %v", result))
	s1234, _ := KaprekarSteps(1234)
	check(2, s1234 == 3, fmt.Sprintf("the prompt: 1234 takes three steps | Got: %d", s1234))

	s6174, _ := KaprekarSteps(6174)
	check(3, s6174 == 0, "the constant itself needs no steps")
	check(4, KaprekarStep(3087) == 8352 && KaprekarStep(8352) == 6174 && KaprekarStep(6174) == 6174,
		"single steps from the prompt, and 6174 is a fixed point")

	steps, _ := KaprekarSteps(1)
	one, _ := KaprekarSequence(1)
	check(5, slices.Equal(one[:2], []int{1, 999}) && steps == len(one)-1,
		fmt.Sprintf("1 is read as 0001: 1000 - 0001 = 999 | Got: %v", head(one, 3)))

	errs := []int{}
	for _, number := range []int{0, 1111, 2222, 9999, -5, 10000} {
		if _, err := KaprekarSteps(number); err == nil {
			errs = append(errs, number)
		}
	}
	check(6, len(errs) == 0, fmt.Sprintf("repdigits (never reach 6174) and out-of-range numbers return an error | Accepted: %v", errs))

	valid := []int{}
	for n := 0; n < 10000; n++ {
		if distinctDigits(n) > 1 {
			valid = append(valid, n)
		}
	}
	counts := map[int]int{}
	longest := 0
	for _, n := range valid {
		s, _ := KaprekarSteps(n)
		counts[n] = s
		longest = max(longest, s)
	}
	check(7, len(valid) == 9990 && longest == 7,
		fmt.Sprintf("all 9990 numbers with two or more distinct digits reach 6174, in at most 7 steps | Longest: %d", longest))

	bad := []int{}
	for n := 0; n < 10000; n++ {
		if KaprekarStep(n) != KaprekarStepByArithmetic(n) {
			bad = append(bad, n)
		}
	}
	check(8, len(bad) == 0, fmt.Sprintf("one step equals the arithmetic oracle for every number 0..9999 | Bad: %v", head(bad, 3)))

	bad = []int{}
	for _, n := range valid {
		sequence, _ := KaprekarSequence(n)
		occurrences := 0
		for _, value := range sequence {
			if value == kaprekarConstant {
				occurrences++
			}
		}
		if sequence[len(sequence)-1] != kaprekarConstant || occurrences != 1 {
			bad = append(bad, n)
		}
	}
	check(9, len(bad) == 0, fmt.Sprintf("every trace ends at 6174, reached for the first time at its end | Bad: %v", head(bad, 3)))

	histogram := map[int]int{}
	for _, s := range counts {
		histogram[s]++
	}
	total := 0
	for _, c := range histogram {
		total += c
	}
	check(10, total == 9990 && histogram[0] == 1 && histogram[7] > 0,
		"step-count histogram over all valid inputs: "+formatIntMap(histogram))

	if failures > 0 {
		os.Exit(1)
	}
}
