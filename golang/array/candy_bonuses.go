//go:build ignore

// This problem was asked by Atlassian.
//
// MegaCorp wants to give bonuses to its employees based on how many lines of
// codes they have written. They would like to give the smallest positive
// amount to each worker consistent with the constraint that if a developer
// has written more lines of code than their neighbor, they should receive
// more money.
//
// Given an array representing a line of seats of employees at MegaCorp,
// determine how much each one should get paid.
//
// For example, given [10, 40, 200, 1000, 60, 30], you should return
// [1, 2, 3, 4, 2, 1].

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// Bonuses returns the smallest positive pay for each worker such that anyone who wrote more lines than a
// neighbour is paid more than that neighbour.
//
// Two sweeps, one for each neighbour. Start everyone at 1 (the smallest positive amount). Left to
// right: whoever wrote more than the person on their left gets one more than that person. Right to left:
// whoever wrote more than the person on their right must also get more than that person, so take the
// larger of the current amount and one more than the right neighbour's. Each sweep only raises amounts,
// and only when a constraint demands it, so the result is the pointwise minimum satisfying everything.
// Equal neighbours impose no constraint.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func Bonuses(linesOfCode []int) []int {
	n := len(linesOfCode)
	pay := make([]int, n)
	for i := range pay {
		pay[i] = 1
	}
	for i := 1; i < n; i++ {
		if linesOfCode[i] > linesOfCode[i-1] {
			pay[i] = pay[i-1] + 1
		}
	}
	for i := n - 2; i >= 0; i-- {
		if linesOfCode[i] > linesOfCode[i+1] {
			pay[i] = max(pay[i], pay[i+1]+1)
		}
	}
	return pay
}

// BonusesByRelaxation is an independent oracle: start at 1 and keep fixing violated neighbour
// constraints until none remain.
func BonusesByRelaxation(linesOfCode []int) []int {
	n := len(linesOfCode)
	pay := make([]int, n)
	for i := range pay {
		pay[i] = 1
	}
	changed := true
	for changed {
		changed = false
		for i := 0; i < n; i++ {
			for j := i - 1; j <= i+1; j += 2 {
				if j >= 0 && j < n && linesOfCode[i] > linesOfCode[j] && pay[i] <= pay[j] {
					pay[i] = pay[j] + 1
					changed = true
				}
			}
		}
	}
	return pay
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
	testCases := [][2][]int{
		{{10, 40, 200, 1000, 60, 30}, {1, 2, 3, 4, 2, 1}},
		{{}, {}},
		{{5}, {1}},
		{{1, 2, 3, 4}, {1, 2, 3, 4}},
		{{4, 3, 2, 1}, {4, 3, 2, 1}},
		{{5, 5, 5}, {1, 1, 1}}, // equal neighbours: no constraint
		{{1, 3, 2, 2, 1}, {1, 2, 1, 2, 1}},
		{{1, 2, 2}, {1, 2, 1}},
		{{3, 1, 2, 1, 3}, {2, 1, 2, 1, 2}},
		{{1, 3, 4, 5, 2}, {1, 2, 3, 4, 1}},
	}

	testNumber := 0
	for _, testCase := range testCases {
		testNumber++
		result := Bonuses(testCase[0])
		check(testNumber, slices.Equal(result, testCase[1]), fmt.Sprintf("lines=%v | Expected: %v, Got: %v",
			testCase[0], testCase[1], result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(93))
	bad := 0
	firstBad := ""
	for round := 0; round < 500; round++ {
		lines := make([]int, rng.Intn(13))
		for i := range lines {
			lines[i] = rng.Intn(7)
		}
		result := Bonuses(lines)
		valid := true
		for _, p := range result {
			if p < 1 {
				valid = false
			}
		}
		for i := 0; i+1 < len(lines); i++ {
			if lines[i] > lines[i+1] {
				valid = valid && result[i] > result[i+1]
			} else if lines[i] < lines[i+1] {
				valid = valid && result[i] < result[i+1]
			}
		}
		if !slices.Equal(result, BonusesByRelaxation(lines)) || !valid {
			if bad == 0 {
				firstBad = fmt.Sprint(lines)
			}
			bad++
		}
	}
	badText := "[]"
	if bad != 0 {
		badText = firstBad
	}
	check(testNumber, bad == 0, "500 seeded random lines: every constraint holds and the amounts equal the relaxation oracle's minimum | Bad: "+badText)

	if failures > 0 {
		os.Exit(1)
	}
}
