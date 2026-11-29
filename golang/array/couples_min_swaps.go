//go:build ignore

// This problem was asked by Spotify.
//
// There are N couples sitting in a row of length 2 * N. They are currently
// ordered randomly, but would like to rearrange themselves so that each
// couple's partners can sit side by side.
//
// What is the minimum number of swaps necessary for this to happen?

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
)

var errNotPermutation = errors.New("row must be a permutation of 0..2N-1")

// MinSwapsForCouples returns the minimum number of swaps (of any two people) needed so every couple sits
// side by side.
//
// People are numbered 0..2N-1 and couple k is (2k, 2k + 1), so a person's partner is person ^ 1.
// Sweep the seat pairs from the left: if the person next to row[i] is not the partner, swap the partner
// into seat i + 1. This greedy is optimal because every seat pair belongs to exactly one cycle of "who is
// waiting for whom"; a cycle of c couples needs c - 1 swaps whichever order they are resolved in, and
// fixing a pair can never lengthen another cycle. Equivalently the answer is N minus the number of such
// cycles.
//
// Seats (2i, 2i + 1) are the places a couple can occupy. The row must be a permutation of 0..2N-1
// (an error is returned otherwise). The input is not modified.
//
// Time Complexity: O(N)
// Space Complexity: O(N)
func MinSwapsForCouples(row []int) (int, error) {
	n := len(row)
	if n%2 != 0 || !isPermutation(row) {
		return 0, errNotPermutation
	}

	seats := slices.Clone(row)
	where := make([]int, n)
	for seat := 0; seat < n; seat++ {
		where[seats[seat]] = seat
	}
	swaps := 0
	for i := 0; i < n; i += 2 {
		partner := seats[i] ^ 1
		if seats[i+1] != partner {
			j := where[partner]
			displaced := seats[i+1]
			seats[i+1] = partner
			seats[j] = displaced
			where[partner] = i + 1
			where[displaced] = j
			swaps++
		}
	}
	return swaps, nil
}

func isPermutation(row []int) bool {
	seen := make([]bool, len(row))
	for _, person := range row {
		if person < 0 || person >= len(row) || seen[person] {
			return false
		}
		seen[person] = true
	}
	return true
}

// stateKey turns an arrangement into a comparable map key.
func stateKey(state []int) string {
	b := make([]byte, len(state))
	for i, v := range state {
		b[i] = byte(v)
	}
	return string(b)
}

// MinSwapsBruteForce is an independent oracle: breadth-first search over every arrangement reachable by
// swapping any two seats. Returns -1 if no arrangement is solved (cannot happen for a valid row).
func MinSwapsBruteForce(row []int) int {
	start := slices.Clone(row)
	seen := map[string]struct{}{stateKey(start): {}}
	queue := [][]int{start}
	depths := []int{0}
	for head := 0; head < len(queue); head++ {
		state := queue[head]
		steps := depths[head]
		if solved(state) {
			return steps
		}
		for i := 0; i < len(state); i++ {
			for j := i + 1; j < len(state); j++ {
				swapped := slices.Clone(state)
				swapped[i] = state[j]
				swapped[j] = state[i]
				key := stateKey(swapped)
				if _, ok := seen[key]; !ok {
					seen[key] = struct{}{}
					queue = append(queue, swapped)
					depths = append(depths, steps+1)
				}
			}
		}
	}
	return -1
}

func solved(state []int) bool {
	for i := 0; i < len(state); i += 2 {
		if (state[i] ^ 1) != state[i+1] {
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

func permutations(items []int, k int, out *[][]int) {
	if k == len(items) {
		*out = append(*out, slices.Clone(items))
		return
	}
	for i := k; i < len(items); i++ {
		items[k], items[i] = items[i], items[k]
		permutations(items, k+1, out)
		items[k], items[i] = items[i], items[k]
	}
}

func main() {
	rows := [][]int{
		{0, 2, 1, 3},
		{3, 2, 0, 1}, // both couples already adjacent
		{},
		{1, 0},
		{0, 2, 4, 6, 7, 1, 3, 5}, // a single cycle through all four couples: 4 - 1 swaps
		{5, 4, 2, 6, 3, 1, 0, 7},
		{0, 4, 2, 6, 1, 5, 3, 7},
		{1, 3, 0, 2},
	}
	expected := []int{1, 0, 0, 0, 3, 2, 2, 1}

	testNumber := 0
	for i := range rows {
		testNumber++
		snapshot := slices.Clone(rows[i])
		result, _ := MinSwapsForCouples(rows[i])
		check(testNumber, result == expected[i] && slices.Equal(rows[i], snapshot), fmt.Sprintf("row=%v | Expected: %d, Got: %d",
			rows[i], expected[i], result))
	}

	testNumber++
	bad := 0
	firstBad := "[]"
	for _, people := range []int{2, 4, 6} {
		base := make([]int, people)
		for i := range base {
			base[i] = i
		}
		var all [][]int
		permutations(base, 0, &all)
		for _, arrangement := range all {
			got, _ := MinSwapsForCouples(arrangement)
			if got != MinSwapsBruteForce(arrangement) {
				if bad == 0 {
					firstBad = fmt.Sprint(arrangement)
				}
				bad++
			}
		}
	}
	check(testNumber, bad == 0, "every arrangement of 1, 2 and 3 couples equals the breadth-first minimum | Bad: "+firstBad)

	testNumber++
	rng := rand.New(rand.NewSource(58))
	bad = 0
	firstBad = "[]"
	for round := 0; round < 60; round++ {
		arrangement := make([]int, 8)
		for i := range arrangement {
			arrangement[i] = i
		}
		rng.Shuffle(len(arrangement), func(i, j int) { arrangement[i], arrangement[j] = arrangement[j], arrangement[i] })
		got, _ := MinSwapsForCouples(arrangement)
		if got != MinSwapsBruteForce(arrangement) {
			if bad == 0 {
				firstBad = fmt.Sprint(arrangement)
			}
			bad++
		}
	}
	check(testNumber, bad == 0, "60 random arrangements of 4 couples match the breadth-first minimum | Bad: "+firstBad)

	badRows := [][]int{{0, 1, 2}, {0, 0, 1, 1}}
	for _, badRow := range badRows {
		testNumber++
		if _, err := MinSwapsForCouples(badRow); err != nil {
			check(testNumber, true, fmt.Sprint(badRow)+" raises an error")
		} else {
			check(testNumber, false, fmt.Sprint(badRow)+" | Expected: error")
		}
	}

	if failures > 0 {
		os.Exit(1)
	}
}
