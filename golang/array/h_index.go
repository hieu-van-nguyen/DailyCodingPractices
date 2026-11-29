//go:build ignore

// This problem was asked by Palantir.
//
// In academia, the h-index is a metric used to calculate the impact of a
// researcher's papers. It is calculated as follows:
//
// A researcher has index h if at least h of her N papers have h citations
// each. If there are multiple h satisfying this formula, the maximum is
// chosen.
//
// For example, suppose N = 5, and the respective citations of each paper
// are [4, 3, 0, 1, 5]. Then the h-index would be 3, since the researcher
// has 3 papers with at least 3 citations.
//
// Given a list of paper citations of a researcher, calculate their h-index
//
// This problem was asked by Google.
//
// The h-index is a metric used to measure the impact and productivity of a scientist or researcher.
//
// A scientist has index h if h of their N papers have at least h citations each, and the other N - h papers have no more than h citations each. If there are multiple possible values for h, the maximum value is used.
//
// Given an array of natural numbers, with each value representing the number of citations of a researcher's paper, return the h-index of that researcher.
//
// For example, if the array was:
//
// [4, 0, 0, 2, 3]
// This means the researcher has 5 papers with 4, 1, 0, 2, and 3 citations respectively.
//
// The h-index for this researcher is 2, since they have 2 papers with at least 2 citations and the remaining 3 papers have no more than 2 citations.
//
// (The second prompt's example text lists the citations as 4, 1, 0, 2, 3 although the array is [4, 0, 0, 2, 3]; the answer 2 is the same either way. Its extra
// condition, that the other N - h papers have at most h citations, always holds for the largest valid h, so HIndex above solves it unchanged.)

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// HIndex returns the h-index of the citation counts (0 when no paper has a citation). The input is not modified.
//
// Counting sort. The h-index can never exceed N, the number of papers, so any citation count above N
// may be treated as N. Count how many papers have each (capped) citation total, then walk h downwards from
// N keeping a running total of papers with at least h citations; the first h where that total reaches h
// is the answer. Following the prompt's wording ("at least h citations each"), the answer is the largest
// such h and is 0 when no paper has a citation.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func HIndex(citations []int) int {
	n := len(citations)
	buckets := make([]int, n+1)
	for _, count := range citations {
		buckets[min(max(count, 0), n)]++
	}

	papersWithAtLeast := 0
	for h := n; h >= 1; h-- {
		papersWithAtLeast += buckets[h]
		if papersWithAtLeast >= h {
			return h
		}
	}
	return 0
}

// HIndexBruteForce is an independent oracle: test every h from N down to 1 against the definition.
func HIndexBruteForce(citations []int) int {
	for h := len(citations); h >= 1; h-- {
		atLeast := 0
		for _, c := range citations {
			if c >= h {
				atLeast++
			}
		}
		if atLeast >= h {
			return h
		}
	}
	return 0
}

// HIndexByDefinition is an independent oracle for the second prompt: the largest h for which some h papers have
// at least h citations each and the other N - h have at most h.
func HIndexByDefinition(citations []int) int {
	ordered := slices.Clone(citations)
	slices.Sort(ordered) // ascending; the top papers are at the end
	n := len(ordered)
	for h := n; h >= 0; h-- {
		topOk := true
		for i := n - h; i < n; i++ {
			topOk = topOk && ordered[i] >= h
		}
		restOk := true
		for i := 0; i < n-h; i++ {
			restOk = restOk && ordered[i] <= h
		}
		if topOk && restOk {
			return h
		}
	}
	return 0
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
	inputs := [][]int{
		{4, 3, 0, 1, 5},
		{},
		{0},
		{0, 0, 0},
		{1},
		{100}, // one paper can give at most h = 1
		{3, 3, 3},
		{10, 8, 5, 4, 3},
		{25, 8, 5, 3, 3},
		{1, 1, 1, 1},
		{5, 5, 5, 5, 5},
	}
	expected := []int{3, 0, 0, 0, 1, 1, 3, 4, 3, 1, 5}

	testNumber := 0
	for i := range inputs {
		testNumber++
		snapshot := slices.Clone(inputs[i])
		result := HIndex(inputs[i])
		check(testNumber, result == expected[i] && slices.Equal(inputs[i], snapshot),
			fmt.Sprintf("citations=%v | Expected: %d, Got: %d", inputs[i], expected[i], result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(61))
	bad := 0
	firstBad := "[]"
	for round := 0; round < 500; round++ {
		citations := make([]int, rng.Intn(13))
		for i := range citations {
			citations[i] = rng.Intn(13)
		}
		if HIndex(citations) != HIndexBruteForce(citations) {
			if bad == 0 {
				firstBad = fmt.Sprint(citations)
			}
			bad++
		}
	}
	check(testNumber, bad == 0, fmt.Sprintf("500 seeded random lists match the definition checked directly | Bad: %s", firstBad))

	second := []int{4, 0, 0, 2, 3}
	result := HIndex(second)
	check(testNumber+1, result == 2 && result == HIndexByDefinition(second),
		fmt.Sprintf("second prompt: [4, 0, 0, 2, 3] has two papers with at least 2 citations and three with at most 2 | Expected: 2, Got: %d", result))

	rng = rand.New(rand.NewSource(375))
	bad = 0
	firstBad = "[]"
	for round := 0; round < 3000; round++ {
		citations := make([]int, rng.Intn(11))
		for i := range citations {
			citations[i] = rng.Intn(10)
		}
		if HIndex(citations) != HIndexByDefinition(citations) {
			if bad == 0 {
				firstBad = fmt.Sprint(citations)
			}
			bad++
		}
	}
	testNumber += 2
	check(testNumber, bad == 0, fmt.Sprintf("3000 seeded random citation lists: HIndex equals the largest h satisfying both clauses of the definition | Bad: %s", firstBad))

	if failures > 0 {
		os.Exit(1)
	}
}
