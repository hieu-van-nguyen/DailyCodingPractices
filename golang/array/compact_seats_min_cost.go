//go:build ignore

// This problem was asked by Walmart Labs.
//
// There are M people sitting in a row of N seats, where M < N. Your task is
// to redistribute people such that there are no gaps between any of them,
// while keeping overall movement to a minimum.
//
// For example, suppose you are faced with an input of [0, 1, 1, 0, 1, 0, 0, 0,
// 1], where 0 represents an empty seat and 1 represents a person. In this
// case, one solution would be to place the person on the right in the fourth
// seat. We can consider the cost of a solution to be the sum of the absolute
// distance each person must move, so that the cost here would be five.
//
// Given an input such as the one above, return the lowest possible cost of
// moving people to remove all gaps.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

var errBadSeat = errors.New("seats must be 0 or 1")

// MinMoveCost returns the lowest total distance people must move so that nobody has a gap between them.
//
// The people end up in one block of M adjacent seats starting at some seat s. Moving people past each
// other never helps (swapping two people who cross can only shorten the total distance), so the i-th
// person from the left (at seat p_i) goes to seat s + i, costing |p_i - (s + i)| = |(p_i - i) - s|. Let
// q_i = p_i - i. The total cost is sum |q_i - s|, which is smallest when s is the MEDIAN of the q_i (the
// classic "meeting point" result). The median of the q_i always lies between the smallest and largest q,
// which keeps the block inside the row.
//
// seats holds 0s and 1s (an error is returned otherwise). With nobody seated the cost is 0.
// The cost is returned as an int64.
//
// Time Complexity: O(N)
// Space Complexity: O(M)
func MinMoveCost(seats []int) (int64, error) {
	shifted, err := shiftedPositions(seats)
	if err != nil {
		return 0, err
	}
	if len(shifted) == 0 {
		return 0, nil
	}
	median := shifted[len(shifted)/2] // the q_i are already sorted
	var cost int64
	for _, q := range shifted {
		cost += abs64(int64(q) - int64(median))
	}
	return cost, nil
}

// CompactedArrangement returns one optimal result: the row with everybody moved into a gap-free block at
// the best starting seat.
func CompactedArrangement(seats []int) ([]int, error) {
	shifted, err := shiftedPositions(seats)
	if err != nil {
		return nil, err
	}
	if len(shifted) == 0 {
		return slices.Clone(seats), nil
	}
	start := shifted[len(shifted)/2]
	arrangement := make([]int, len(seats))
	for index := range shifted {
		arrangement[start+index] = 1
	}
	return arrangement, nil
}

// shiftedPositions returns the values q_i = p_i - i for the i-th person (in seat order) at seat p_i;
// it validates the row.
func shiftedPositions(seats []int) ([]int, error) {
	people := 0
	for _, seat := range seats {
		if seat != 0 && seat != 1 {
			return nil, errBadSeat
		}
		people += seat
	}
	shifted := make([]int, people)
	index := 0
	for position, seat := range seats {
		if seat == 1 {
			shifted[index] = position - index
			index++
		}
	}
	return shifted, nil
}

// MinMoveCostByAssignment is an independent oracle for small rows: try EVERY block position and EVERY way
// of sending the people to the block's seats (all permutations, so no assumption about people not
// crossing), and take the cheapest.
func MinMoveCostByAssignment(seats []int) int64 {
	m := 0
	for _, seat := range seats {
		m += seat
	}
	n := len(seats)
	if m == 0 {
		return 0
	}
	people := make([]int, 0, m)
	for i := 0; i < n; i++ {
		if seats[i] == 1 {
			people = append(people, i)
		}
	}
	best := int64(math.MaxInt64)
	for start := 0; start <= n-m; start++ {
		best = min(best, cheapestAssignment(people, start, 0, make([]bool, m)))
	}
	return best
}

// cheapestAssignment is the cheapest way to send people[index:] to the still-unused slots of the block
// that starts at start.
func cheapestAssignment(people []int, start, index int, used []bool) int64 {
	if index == len(people) {
		return 0
	}
	best := int64(math.MaxInt64)
	for slot := 0; slot < len(people); slot++ {
		if !used[slot] {
			used[slot] = true
			rest := cheapestAssignment(people, start, index+1, used)
			used[slot] = false
			best = min(best, abs64(int64(people[index]-(start+slot)))+rest)
		}
	}
	return best
}

func abs64(x int64) int64 {
	if x < 0 {
		return -x
	}
	return x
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

func occupied(row []int) []int {
	spots := []int{}
	for i, v := range row {
		if v == 1 {
			spots = append(spots, i)
		}
	}
	return spots
}

func gapFree(spots []int) bool {
	return len(spots) == 0 || spots[len(spots)-1]-spots[0] == len(spots)-1
}

func totalMovement(people, spots []int) int64 {
	var moved int64
	for i := 0; i < min(len(people), len(spots)); i++ {
		moved += abs64(int64(people[i] - spots[i]))
	}
	return moved
}

func main() {
	seats := []int{0, 1, 1, 0, 1, 0, 0, 0, 1}
	result, _ := MinMoveCost(seats)
	check(1, result == 5, fmt.Sprintf("prompt example | Expected: 5, Got: %d", result))

	arrangement, _ := CompactedArrangement(seats)
	positions := occupied(arrangement)
	moved := totalMovement(occupied(seats), positions)
	check(2, gapFree(positions) && len(positions) == 4 && moved == 5,
		fmt.Sprintf("the arrangement returned is gap-free, has everyone, and costs 5 | Got: %v", arrangement))

	rows := [][]int{{}, {0, 0, 0}, {1, 0, 0}, {1, 1, 1, 0}, // already together
		{0, 1, 1, 0}, {1, 0, 1}, {1, 0, 0, 1}, {1, 0, 0, 0, 0, 1}, {1, 0, 1, 0, 1, 0, 1}, {1, 0, 0, 1, 0, 0, 1}}
	expectedCosts := []int64{0, 0, 0, 0, 0, 1, 2, 4, 4, 4}
	testNumber := 2
	for i := range rows {
		testNumber++
		got, _ := MinMoveCost(rows[i])
		oracle := MinMoveCostByAssignment(rows[i])
		check(testNumber, got == expectedCosts[i] && expectedCosts[i] == oracle, fmt.Sprintf("seats=%v | Expected: %d, Got: %d, exhaustive: %d",
			rows[i], expectedCosts[i], got, oracle))
	}

	testNumber++
	rng := rand.New(rand.NewSource(124))
	bad := 0
	firstBad := "[]"
	for round := 0; round < 800; round++ {
		row := make([]int, rng.Intn(10))
		for i := range row {
			row[i] = rng.Intn(2)
		}
		cost, _ := MinMoveCost(row)
		people := occupied(row)
		compacted, _ := CompactedArrangement(row)
		spots := occupied(compacted)
		if cost != MinMoveCostByAssignment(row) || len(spots) != len(people) || !gapFree(spots) ||
			totalMovement(people, spots) != cost {
			if bad == 0 {
				firstBad = fmt.Sprint(row)
			}
			bad++
		}
	}
	check(testNumber, bad == 0, "800 seeded random rows match trying every block and every assignment, and the arrangement achieves that cost | Bad: "+firstBad)

	testNumber++
	if _, err := MinMoveCost([]int{1, 2, 0}); err != nil {
		check(testNumber, true, "values other than 0 and 1 raise an error")
	} else {
		check(testNumber, false, "seat value 2 | Expected: error")
	}

	testNumber++
	big := make([]int, 100_000)
	for i := 0; i < len(big); i += 2 {
		big[i] = 1
	}
	var expectedBig int64 // the q_i are 0, 1, 2, ..., 49999 here
	for q := 0; q < 50_000; q++ {
		expectedBig += abs64(int64(q - 25_000))
	}
	bigCost, _ := MinMoveCost(big)
	check(testNumber, bigCost == expectedBig, fmt.Sprintf("100000 seats are handled in linear time (cost %d)", bigCost))

	if failures > 0 {
		os.Exit(1)
	}
}
