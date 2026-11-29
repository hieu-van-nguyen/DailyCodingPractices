//go:build ignore

// This problem was asked by Pinterest.
//
// The sequence [0, 1, ..., N] has been jumbled, and the only clue you have
// for its order is an array representing whether each number is larger or
// smaller than the last. Given this information, reconstruct an array that
// is consistent with it. For example, given [None, +, +, -, +], you could
// return [1, 2, 3, 0, 4]

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

var errBadSigns = errors.New("expected [nil, then '+' or '-' for every later position]")

// Reconstruct keeps the pool of unused numbers as the range lo..hi. For each
// position look at the sign of the NEXT comparison: if the next number must be
// larger, this position takes the smallest unused number (lo), leaving
// everything bigger available; if the next must be smaller, it takes the
// largest unused number (hi). That keeps the choice for the next position
// always possible, and the final position gets the single number left
// (lo == hi). The input uses nil (Python's None) for the first position
// (nothing to compare with) and '+' (larger than the previous) or '-'
// (smaller) afterwards.
//
// Any consistent array is accepted by the prompt; this returns one, and not
// necessarily the prompt's [1, 2, 3, 0, 4] (for that input it gives
// [0, 1, 4, 2, 3]). A consistent answer always exists. An empty slice, a
// non-nil first entry, or any later entry other than '+' / '-' (including nil)
// returns an error.
//
// Time Complexity: O(n)
// Space Complexity: O(n) for the result
func Reconstruct(signs []*rune) ([]int, error) {
	if len(signs) == 0 || signs[0] != nil {
		return nil, errBadSigns
	}
	for i := 1; i < len(signs); i++ {
		if signs[i] == nil || (*signs[i] != '+' && *signs[i] != '-') {
			return nil, errBadSigns
		}
	}

	low := 0
	high := len(signs) - 1
	result := make([]int, len(signs))
	for i := 1; i < len(signs); i++ {
		if *signs[i] == '+' {
			result[i-1] = low
			low++
		} else {
			result[i-1] = high
			high--
		}
	}
	result[len(signs)-1] = low // low == high: the last unused number
	return result, nil
}

// IsConsistent is an independent check: a permutation of 0..N whose neighbours
// agree with every sign.
func IsConsistent(signs []*rune, arrangement []int) bool {
	sorted := slices.Clone(arrangement)
	slices.Sort(sorted)
	if len(sorted) != len(signs) {
		return false
	}
	for i := range sorted {
		if sorted[i] != i {
			return false
		}
	}
	for i := 1; i < len(signs); i++ {
		a := arrangement[i-1]
		b := arrangement[i]
		var good bool
		if *signs[i] == '+' {
			good = b > a
		} else {
			good = b < a
		}
		if !good {
			return false
		}
	}
	return true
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

func sign(c rune) *rune { return &c }

// signsOf builds [nil, c1, c2, ...] from the characters of rest.
func signsOf(rest string) []*rune {
	out := make([]*rune, 1, len(rest)+1)
	for _, c := range rest {
		out = append(out, sign(c))
	}
	return out
}

func main() {
	signs := signsOf("++-+")
	result, _ := Reconstruct(signs)
	check(1, IsConsistent(signs, result), fmt.Sprintf("prompt example gives a valid array | Got: %v", result))
	check(2, IsConsistent(signs, []int{1, 2, 3, 0, 4}),
		"the prompt's own answer [1, 2, 3, 0, 4] satisfies the checker")
	check(3, slices.Equal(result, []int{0, 1, 4, 2, 3}),
		fmt.Sprintf("the exact array this method builds | Expected: [0, 1, 4, 2, 3], Got: %v", result))

	one, _ := Reconstruct(signsOf(""))
	check(4, slices.Equal(one, []int{0}), "one element")
	single, _ := Reconstruct(signsOf("-"))
	check(5, slices.Equal(single, []int{1, 0}), fmt.Sprintf("a single decrease | Got: %v", single))
	ups, _ := Reconstruct(signsOf("+++"))
	check(6, slices.Equal(ups, []int{0, 1, 2, 3}), fmt.Sprintf("all increases | Got: %v", ups))
	downs, _ := Reconstruct(signsOf("---"))
	check(7, slices.Equal(downs, []int{3, 2, 1, 0}), fmt.Sprintf("all decreases | Got: %v", downs))

	var errs []string
	names := []string{"empty", "first not nil", "bad symbol", "nil in the middle"}
	badInputs := [][]*rune{
		{},
		{sign('+'), sign('+')},
		{nil, sign('+'), sign('x')},
		{nil, sign('+'), nil},
	}
	for i, bad := range badInputs {
		if _, err := Reconstruct(bad); err == nil {
			errs = append(errs, names[i])
		}
	}
	check(8, len(errs) == 0, fmt.Sprintf("malformed input returns an error | Not rejected: %v", errs))

	rng := rand.New(rand.NewSource(79))
	var bad []string
	for round := 0; round < 500; round++ {
		var rest strings.Builder
		length := rng.Intn(13)
		for i := 0; i < length; i++ {
			if rng.Intn(2) == 0 {
				rest.WriteByte('+')
			} else {
				rest.WriteByte('-')
			}
		}
		randomSigns := signsOf(rest.String())
		got, _ := Reconstruct(randomSigns)
		if !IsConsistent(randomSigns, got) {
			bad = append(bad, rest.String())
		}
	}
	check(9, len(bad) == 0, fmt.Sprintf("500 seeded random sign lists: the result is a permutation of 0..N that agrees with "+
		"every sign | Bad: %v", bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
