//go:build ignore

// This problem was asked by Glassdoor.
//
// An imminent hurricane threatens the coastal town of Codeville. If at most
// two people can fit in a rescue boat, and the maximum weight limit for a
// given boat is k, determine how many boats will be needed to save everyone.
//
// For example, given a population with weights [100, 200, 150, 80] and a boat
// limit of 200, the smallest number of boats required will be three.

package main

import (
	"errors"
	"fmt"
	"math/bits"
	"math/rand"
	"os"
	"slices"
	"strconv"
	"strings"
)

// ErrInvalidWeights is returned for a negative weight, a weight above the limit, or a non-positive limit.
var ErrInvalidWeights = errors.New("invalid weights or limit")

// MinBoats is a greedy with two pointers on the sorted weights. The heaviest remaining person needs a boat
// anyway; the best partner to offer is the lightest remaining person. If even that pair is over the limit,
// nobody else fits with this person either (everyone else is heavier than the lightest), so the heaviest goes
// alone. If the pair fits, taking it wastes nothing: any other partner for the heaviest would be at least as
// heavy as the lightest, and pairing the lightest with someone else could not leave the remaining people any
// better off. So: boats += 1 each step, the heavy pointer always moves in, and the light pointer moves in too
// when the pair fits.
//
// Returns an error (ErrInvalidWeights) if a weight is negative or exceeds the limit (that person can never be
// carried), or the limit is not positive while people are waiting. The input slice is not modified.
//
// Time Complexity: O(n log n) for the sort
// Space Complexity: O(n) for the sorted copy
func MinBoats(weights []int, limit int) (int, error) {
	for _, w := range weights {
		if w < 0 {
			return 0, fmt.Errorf("%w: weights must not be negative", ErrInvalidWeights)
		}
	}
	if len(weights) > 0 {
		if limit <= 0 || slices.Max(weights) > limit {
			return 0, fmt.Errorf("%w: someone is too heavy for any boat", ErrInvalidWeights)
		}
	}

	ordered := slices.Clone(weights)
	slices.Sort(ordered)
	light := 0
	heavy := len(ordered) - 1
	boats := 0
	for light <= heavy {
		if light < heavy && ordered[light]+ordered[heavy] <= limit {
			light++
		}
		heavy--
		boats++
	}
	return boats, nil
}

// MinBoatsBySubsets is an independent oracle: bitmask DP over every group of people, for small populations.
func MinBoatsBySubsets(weights []int, limit int) int {
	n := len(weights)
	best := make([]int, 1<<n)
	for i := range best {
		best[i] = n
	}
	best[0] = 0
	for mask := 1; mask < (1 << n); mask++ {
		first := bits.TrailingZeros(uint(mask))
		rest := mask &^ (1 << first)
		best[mask] = best[rest] + 1 // the first person rides alone
		for j := first + 1; j < n; j++ {
			if (rest>>j&1) == 1 && weights[first]+weights[j] <= limit {
				best[mask] = min(best[mask], best[rest&^(1<<j)]+1)
			}
		}
	}
	return best[(1<<n)-1]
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

// showInts formats like Java's Arrays.toString.
func showInts(a []int) string {
	parts := make([]string, len(a))
	for i, v := range a {
		parts[i] = strconv.Itoa(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	result, _ := MinBoats([]int{100, 200, 150, 80}, 200)
	check(1, result == 3, fmt.Sprintf("prompt example | Expected: 3, Got: %d", result))

	weightLists := [][]int{{}, {50}, {100, 100}, {100, 101}, {60, 60, 60}, {10, 10, 10, 10}, {1, 2, 3, 4, 5},
		{3, 5, 3, 4}, {0, 0, 0}, {5, 5, 5, 5}}
	limits := []int{100, 100, 200, 200, 100, 100, 5, 5, 1, 10}
	expecteds := []int{0, 1, 1, 2, 3, 2, 3, 4, 2, 2}
	// notes: [60,60,60] no two fit together; [10,10,10,10] at most TWO per boat however light;
	// [1,2,3,4,5] is (1,4), (2,3), (5)
	testNumber := 1
	for i := range weightLists {
		testNumber++
		result, _ = MinBoats(weightLists[i], limits[i])
		check(testNumber, result == expecteds[i], fmt.Sprintf("weights=%s, limit=%d | Expected: %d, Got: %d",
			showInts(weightLists[i]), limits[i], expecteds[i], result))
	}

	testNumber++
	var errs []string
	badWeights := [][]int{{300}, {5, -1}, {5}}
	badLimits := []int{200, 10, 0}
	for i := range badWeights {
		if _, err := MinBoats(badWeights[i], badLimits[i]); err == nil {
			errs = append(errs, fmt.Sprintf("%s, %d", showInts(badWeights[i]), badLimits[i]))
		}
	}
	check(testNumber, len(errs) == 0, fmt.Sprintf("too-heavy, negative and zero-limit cases return an error | Accepted: [%s]",
		strings.Join(errs, ", ")))

	testNumber++
	original := []int{100, 200, 150, 80}
	_, _ = MinBoats(original, 200)
	check(testNumber, slices.Equal(original, []int{100, 200, 150, 80}), "the input array is not reordered")

	testNumber++
	rng := rand.New(rand.NewSource(111))
	var bad []string
	for round := 0; round < 1500; round++ {
		limit := rng.Intn(15) + 1
		weights := make([]int, rng.Intn(11))
		for i := range weights {
			weights[i] = rng.Intn(limit + 1)
		}
		got, _ := MinBoats(weights, limit)
		if got != MinBoatsBySubsets(weights, limit) {
			bad = append(bad, fmt.Sprintf("%s, %d", showInts(weights), limit))
		}
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("1500 seeded random populations match the exhaustive subset DP | Bad: [%s]",
		strings.Join(bad[:min(2, len(bad))], ", ")))

	if failures > 0 {
		os.Exit(1)
	}
}
