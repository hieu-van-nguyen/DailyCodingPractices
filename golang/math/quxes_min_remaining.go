//go:build ignore

// This problem was asked by Facebook.
//
// On a mysterious island there are creatures known as Quxes which come in
// three colors: red, green, and blue. One power of the Qux is that if two of
// them are standing next to each other, they can transform into a single
// creature of the third color.
//
// Given N Quxes standing in a line, determine the smallest number of them
// remaining after any possible sequence of such transformations.
//
// For example, given the input ['R', 'G', 'B', 'G', 'B'], it is possible to
// end up with a single Qux through the following steps:
//
//         Arrangement       |   Change
// ----------------------------------------
// ['R', 'G', 'B', 'G', 'B'] | (R, G) -> B
// ['B', 'B', 'G', 'B']      | (B, G) -> R
// ['B', 'R', 'B']           | (R, B) -> G
// ['B', 'G']                | (B, G) -> R
// ['R']                     |
//
// (In Go the line of Quxes is a string such as "RGBGB", one byte per Qux.)

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
)

var errBadColour = errors.New("quxes must be 'R', 'G' or 'B'")

// MinQuxesRemaining uses a closed form, from one invariant. A transformation changes the three colour
// counts (R, G, B) by (-1, -1, +1) in some order, so every count flips parity at once: the parities of
// the three counts always differ from each other in the same pattern. If all three counts have the
// same parity, that stays true after every move; one Qux left would be parities (1, 0, 0), which is
// impossible, so at least 2 must remain. Otherwise the line can always be reduced to a single Qux.
// Therefore, with counts r, g, b:
//   - only one colour present (two counts are 0): nothing can combine, the answer is N;
//   - otherwise, if r, g and b all have the same parity: 2;
//   - otherwise: 1.
//
// (An empty line has 0.) Characters must be 'R', 'G' or 'B', otherwise an error is returned.
//
// The answers 1 and 2 rely on a constructive argument (a mixed line can always make progress); the
// tests confirm the whole formula against an exhaustive search of every line of up to 8 Quxes.
//
// Time Complexity: O(N)
// Space Complexity: O(1)
func MinQuxesRemaining(quxes string) (int, error) {
	r, g, b := 0, 0, 0
	for i := 0; i < len(quxes); i++ {
		switch quxes[i] {
		case 'R':
			r++
		case 'G':
			g++
		case 'B':
			b++
		default:
			return 0, errBadColour
		}
	}
	zeros := 0
	for _, count := range []int{r, g, b} {
		if count == 0 {
			zeros++
		}
	}
	if zeros >= 2 {
		return len(quxes), nil
	}
	if r%2 == g%2 && g%2 == b%2 {
		return 2, nil
	}
	return 1, nil
}

// MinQuxesRemainingBySearch is an independent oracle: try every possible sequence of merges
// (memoised on the arrangement).
func MinQuxesRemainingBySearch(quxes string) int {
	return best(quxes, map[string]int{})
}

func third(a, b byte) byte {
	return 'R' + 'G' + 'B' - a - b
}

func best(line string, memo map[string]int) int {
	if cached, ok := memo[line]; ok {
		return cached
	}
	smallest := len(line)
	for i := 0; i+1 < len(line); i++ {
		if line[i] != line[i+1] {
			merged := line[:i] + string(third(line[i], line[i+1])) + line[i+2:]
			smallest = min(smallest, best(merged, memo))
		}
	}
	memo[line] = smallest
	return smallest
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

// allLines appends every string over R, G, B of the given length.
func allLines(prefix string, length int, out *[]string) {
	if len(prefix) == length {
		*out = append(*out, prefix)
		return
	}
	for _, c := range "RGB" {
		allLines(prefix+string(c), length, out)
	}
}

func firstThree(list []string) []string {
	return list[:min(3, len(list))]
}

// mustMin is for inputs known to be valid.
func mustMin(line string) int {
	v, err := MinQuxesRemaining(line)
	if err != nil {
		panic(err)
	}
	return v
}

func main() {
	result := mustMin("RGBGB")
	check(1, result == 1, fmt.Sprintf("prompt example reduces to a single Qux | Expected: 1, Got: %d", result))

	lines := []string{"", "R", "RRR", "RG", "RGB", "RRGG", "RRG", "RRGGBB", "RGG"}
	expected := []int{0, 1, 3, 1, 2, 2, 1, 2, 1}
	number := 1
	for i, line := range lines {
		number++
		result = mustMin(line)
		oracle := MinQuxesRemainingBySearch(line)
		shown := line
		if line == "" {
			shown = "(empty)"
		}
		check(number, result == expected[i] && expected[i] == oracle,
			fmt.Sprintf("%s | Expected: %d, Got: %d, search says: %d", shown, expected[i], result, oracle))
	}

	number++
	var bad []string
	total := 0
	for length := 0; length <= 8; length++ {
		var all []string
		allLines("", length, &all)
		for _, line := range all {
			total++
			if mustMin(line) != MinQuxesRemainingBySearch(line) {
				bad = append(bad, line)
			}
		}
	}
	check(number, len(bad) == 0 && total == 9841,
		fmt.Sprintf("all %d lines of 0-8 Quxes match exhaustive search | Bad: %v", total, firstThree(bad)))

	number++
	// Go's math/rand stream differs from Java's Random; the assertion (formula == search) is seed-independent.
	rng := rand.New(rand.NewSource(110))
	bad = nil
	for round := 0; round < 60; round++ {
		length := 9 + rng.Intn(3)
		sb := make([]byte, 0, length)
		for i := 0; i < length; i++ {
			sb = append(sb, "RGB"[rng.Intn(3)])
		}
		line := string(sb)
		if mustMin(line) != MinQuxesRemainingBySearch(line) {
			bad = append(bad, line)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("60 seeded random lines of 9-11 Quxes also match | Bad: %v", firstThree(bad)))

	number++
	var sixes []string
	allLines("", 6, &sixes)
	seen := map[int]bool{}
	for _, line := range sixes {
		seen[mustMin(line)] = true
	}
	var got []int
	for v := range seen {
		got = append(got, v)
	}
	slices.Sort(got)
	check(number, slices.Equal(got, []int{1, 2, 6}), fmt.Sprintf("on 6 Quxes the answers 1, 2 and 6 all occur | Got: %v", got))

	number++
	if _, err := MinQuxesRemaining("RX"); err == nil {
		check(number, false, "colour 'X' | Expected: error")
	} else {
		check(number, true, "an unknown colour returns an error")
	}

	if failures > 0 {
		os.Exit(1)
	}
}
