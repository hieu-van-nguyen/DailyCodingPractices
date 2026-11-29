//go:build ignore

// This problem was asked by Amazon.
//
// Consider the following scenario: there are N mice and N holes placed at
// integer points along a line. Given this, find a method that maps mice to
// holes such that the largest number of steps any mouse takes is minimized.
//
// Each move consists of moving one mouse one unit to the left or right, and
// only one mouse can fit inside each hole.
//
// For example, suppose the mice are positioned at [1, 4, 9, 15], and the
// holes are located at [10, -5, 0, 16]. In this case, the best pairing would
// require us to send the mouse at 1 to the hole at -5, so our function should
// return 6

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

var errLengthMismatch = errors.New("there must be as many holes as mice")

func abs(x int) int {
	if x < 0 {
		return -x
	}
	return x
}

// MinLargestMove sorts both slices and pairs them in order: the k-th mouse from the left goes to the k-th
// hole from the left. Crossing pairs never help: if mouse a < b were sent to holes y > x (crossed),
// swapping to a->x and b->y can only reduce the larger of the two distances (exchange argument), so some
// optimal solution has no crossings, which is exactly the sorted pairing. The answer is the largest
// distance in that pairing.
//
// The slices must have equal lengths (an error is returned otherwise). With no mice the answer is 0. The
// inputs are not modified. Go's int is 64-bit so extreme 32-bit positions cannot overflow.
//
// Time Complexity: O(N log N)
// Space Complexity: O(N) for the sorted copies
func MinLargestMove(mice, holes []int) (int, error) {
	sortedMice, sortedHoles, err := sortedPairs(mice, holes)
	if err != nil {
		return 0, err
	}
	largest := 0
	for i := range sortedMice {
		largest = max(largest, abs(sortedMice[i]-sortedHoles[i]))
	}
	return largest, nil
}

func sortedPairs(mice, holes []int) ([]int, []int, error) {
	if len(mice) != len(holes) {
		return nil, nil, errLengthMismatch
	}
	sortedMice := slices.Clone(mice)
	sortedHoles := slices.Clone(holes)
	slices.Sort(sortedMice)
	slices.Sort(sortedHoles)
	return sortedMice, sortedHoles, nil
}

// AssignHoles returns the optimal pairing itself: a slice of {mouse position, hole position} pairs,
// ordered left to right.
func AssignHoles(mice, holes []int) ([][]int, error) {
	sortedMice, sortedHoles, err := sortedPairs(mice, holes)
	if err != nil {
		return nil, err
	}
	pairs := make([][]int, len(mice))
	for i := range mice {
		pairs[i] = []int{sortedMice[i], sortedHoles[i]}
	}
	return pairs, nil
}

// MinLargestMoveByPermutations is an independent oracle: try every one-to-one assignment of mice to holes.
func MinLargestMoveByPermutations(mice, holes []int) (int, error) {
	if len(mice) != len(holes) {
		return 0, errLengthMismatch
	}
	if len(mice) == 0 {
		return 0, nil
	}
	return tryAssignments(mice, holes, make([]bool, len(holes)), 0, 0), nil
}

func tryAssignments(mice, holes []int, taken []bool, mouse, largestSoFar int) int {
	if mouse == len(mice) {
		return largestSoFar
	}
	best := math.MaxInt
	for h := range holes {
		if taken[h] {
			continue
		}
		taken[h] = true
		distance := abs(mice[mouse] - holes[h])
		best = min(best, tryAssignments(mice, holes, taken, mouse+1, max(largestSoFar, distance)))
		taken[h] = false
	}
	return best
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
	result, _ := MinLargestMove([]int{1, 4, 9, 15}, []int{10, -5, 0, 16})
	check(1, result == 6, fmt.Sprintf("prompt example: the mouse at 1 goes to the hole at -5 | Expected: 6, Got: %d", result))

	pairs, _ := AssignHoles([]int{1, 4, 9, 15}, []int{10, -5, 0, 16})
	check(2, slices.EqualFunc(pairs, [][]int{{1, -5}, {4, 0}, {9, 10}, {15, 16}}, slices.Equal[[]int]),
		fmt.Sprintf("the pairing is sorted against sorted | Got: %v", pairs))

	layouts := [][2][]int{
		{{}, {}},
		{{5}, {5}},
		{{5}, {-3}},
		{{1, 2}, {2, 1}},
		{{0, 10}, {4, 6}},
		{{-3, -1, 7}, {8, -2, 0}},
		{{3, 3, 3}, {1, 5, 3}},
	}
	expected := []int{0, 0, 8, 0, 4, 1, 2}
	testNumber := 2
	for i := range layouts {
		testNumber++
		mice := layouts[i][0]
		holes := layouts[i][1]
		got, err1 := MinLargestMove(mice, holes)
		oracle, err2 := MinLargestMoveByPermutations(mice, holes)
		check(testNumber, err1 == nil && err2 == nil && got == expected[i] && expected[i] == oracle,
			fmt.Sprintf("mice=%v, holes=%v | Expected: %d, Got: %d, all assignments: %d",
				mice, holes, expected[i], got, oracle))
	}

	testNumber++
	if _, err := MinLargestMove([]int{1, 2}, []int{1}); err != nil {
		check(testNumber, true, "different numbers of mice and holes return an error")
	} else {
		check(testNumber, false, "different counts | Expected: error")
	}

	testNumber++
	mice := []int{9, 1, 15, 4}
	holes := []int{10, -5, 0, 16}
	_, _ = MinLargestMove(mice, holes)
	check(testNumber, slices.Equal(mice, []int{9, 1, 15, 4}) && slices.Equal(holes, []int{10, -5, 0, 16}),
		"the inputs are not reordered")

	testNumber++
	rng := rand.New(rand.NewSource(135))
	var bad []string
	for round := 0; round < 1500; round++ {
		n := rng.Intn(8)
		randomMice := make([]int, n)
		randomHoles := make([]int, n)
		for i := 0; i < n; i++ {
			randomMice[i] = rng.Intn(41) - 20
		}
		for i := 0; i < n; i++ {
			randomHoles[i] = rng.Intn(41) - 20
		}
		fast, _ := MinLargestMove(randomMice, randomHoles)
		slow, _ := MinLargestMoveByPermutations(randomMice, randomHoles)
		if fast != slow {
			bad = append(bad, fmt.Sprintf("%v / %v", randomMice, randomHoles))
		}
	}
	check(testNumber, len(bad) == 0,
		fmt.Sprintf("1500 seeded random layouts of up to 7 mice match trying every assignment | Bad: %v",
			bad[:min(1, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
