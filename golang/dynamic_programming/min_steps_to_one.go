//go:build ignore

// This problem was asked by PagerDuty.
//
// Given a positive integer N, find the smallest number of steps it will take
// to reach 1.
//
// There are two kinds of permitted steps:
//
// You may decrement N to N - 1.
// If a * b = N, you may decrement N to the larger of a and b.
// For example, given 100, you can reach 1 in five steps with the following
// route: 100 -> 10 -> 9 -> 3 -> 2 -> 1
package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// ShortestRoute uses dynamic programming over 1..n. steps[m] is the fewest
// steps to get from m down to 1, with steps[1] = 0. From m the allowed moves
// are m - 1, and for every factorisation m = a * b with 2 <= a <= b, the move
// to b. Because every move goes to a SMALLER number, each steps[m] depends
// only on values below m, so the table can be filled in increasing order. It
// is done as a "push": when m is final, it improves every number t = m * a
// (a from 2 to m) that can step down to it. Each m has at most
// min(m, n / m) multiples to update, O(n log n) work overall.
//
// A factor of 1 is not a real move (it would go from m to m) and is ignored.
// Returns the list of values visited, from n down to 1, so its length minus
// one is the number of steps. Where several routes are equally short, one of
// them is returned: for 100 it is [100, 10, 5, 4, 2, 1], which has the same
// five steps as the prompt's route [100, 10, 9, 3, 2, 1] (10 -> 5 and 5 -> 4
// instead of 10 -> 9 and 9 -> 3). n must be a positive integer, otherwise an
// error is returned.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func ShortestRoute(n int) ([]int, error) {
	if n < 1 {
		return nil, errors.New("n must be a positive integer")
	}
	steps := make([]int, n+1)
	for i := range steps {
		steps[i] = math.MaxInt
	}
	nextValue := make([]int, n+1)
	steps[1] = 0
	for m := 1; m <= n; m++ {
		if m > 1 && steps[m-1]+1 < steps[m] {
			steps[m] = steps[m-1] + 1
			nextValue[m] = m - 1
		}
		for a := 2; a <= m && m*a <= n; a++ {
			target := m * a
			if steps[m]+1 < steps[target] {
				steps[target] = steps[m] + 1
				nextValue[target] = m
			}
		}
	}
	route := []int{n}
	for route[len(route)-1] != 1 {
		route = append(route, nextValue[route[len(route)-1]])
	}
	return route, nil
}

// MinStepsToOne returns the number of steps the prompt asks for.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func MinStepsToOne(n int) (int, error) {
	route, err := ShortestRoute(n)
	if err != nil {
		return 0, err
	}
	return len(route) - 1, nil
}

// minStepsByBfs is an independent oracle: breadth-first search from n over
// the moves, looking at every divisor pair.
func minStepsByBfs(n int) int {
	distance := map[int]int{n: 0}
	queue := []int{n}
	for head := 0; head < len(queue); head++ {
		current := queue[head]
		if current == 1 {
			return distance[1]
		}
		var moves []int
		if current > 1 {
			moves = append(moves, current-1)
		}
		for a := 2; a*a <= current; a++ {
			if current%a == 0 {
				moves = append(moves, max(a, current/a))
			}
		}
		for _, next := range moves {
			if _, seen := distance[next]; !seen {
				distance[next] = distance[current] + 1
				queue = append(queue, next)
			}
		}
	}
	return distance[1]
}

// mustSteps returns MinStepsToOne(n), panicking on invalid input (tests only
// call it with valid values).
func mustSteps(n int) int {
	s, err := MinStepsToOne(n)
	if err != nil {
		panic(err)
	}
	return s
}

// mustRoute returns ShortestRoute(n), panicking on invalid input.
func mustRoute(n int) []int {
	r, err := ShortestRoute(n)
	if err != nil {
		panic(err)
	}
	return r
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

// legal is true if every consecutive pair of the route is a permitted step and the route ends at 1.
func legal(route []int) bool {
	for i := 0; i+1 < len(route); i++ {
		x := route[i]
		y := route[i+1]
		byFactor := false
		for a := 2; a < x; a++ {
			if x%a == 0 && max(a, x/a) == y {
				byFactor = true
				break
			}
		}
		if y != x-1 && !byFactor {
			return false
		}
	}
	return route[len(route)-1] == 1
}

func firstThree(list []int) []int {
	return list[:min(3, len(list))]
}

func main() {
	route := mustRoute(100)
	check(1, slices.Equal(route, []int{100, 10, 5, 4, 2, 1}),
		fmt.Sprintf("prompt example: 100 reaches 1 in five steps (a different route from the prompt's, equally short) | Got: %v", route))

	check(2, legal(route) && route[0] == 100, "the route returned uses only permitted steps")
	check(3, legal([]int{100, 10, 9, 3, 2, 1}) && !legal([]int{100, 50, 1}),
		"sanity check of the legality test itself (the prompt's route is legal; 100 -> 50 -> 1 is not)")

	testCases := [][2]int{{1, 0}, {2, 1}, {3, 2}, {4, 2}, {5, 3}, {6, 3}, {9, 3}, {10, 4}, {100, 5}}
	testNumber := 3
	for _, tc := range testCases {
		testNumber++
		result := mustSteps(tc[0])
		bfs := minStepsByBfs(tc[0])
		check(testNumber, result == tc[1] && tc[1] == bfs,
			fmt.Sprintf("N=%d | Expected: %d, Got: %d, BFS: %d", tc[0], tc[1], result, bfs))
	}

	testNumber++
	var bad []int
	for n := 1; n <= 800; n++ {
		if mustSteps(n) != minStepsByBfs(n) || !legal(mustRoute(n)) {
			bad = append(bad, n)
		}
	}
	check(testNumber, len(bad) == 0,
		fmt.Sprintf("every N from 1 to 800 matches breadth-first search and gives a legal route | Bad: %v", firstThree(bad)))

	testNumber++
	// Seed differs from Java's Random(133); the Go stream is its own.
	rng := rand.New(rand.NewSource(133))
	bad = nil
	for i := 0; i < 40; i++ {
		n := 801 + rng.Intn(20000-801+1)
		if mustSteps(n) != minStepsByBfs(n) {
			bad = append(bad, n)
		}
	}
	check(testNumber, len(bad) == 0,
		fmt.Sprintf("40 seeded random N up to 20000 match breadth-first search | Bad: %v", firstThree(bad)))

	testNumber++
	route = mustRoute(200_000)
	check(testNumber, legal(route) && len(route)-1 == minStepsByBfs(200_000),
		fmt.Sprintf("N = 200000: %d steps, legal, and equal to the BFS answer", len(route)-1))

	testNumber++
	// Python also rejects 2.5 and "7"; those wrong types cannot be expressed in Go, so extreme ints stand in.
	var accepted []int
	for _, badInput := range []int{0, -4, math.MinInt32} {
		if _, err := ShortestRoute(badInput); err == nil {
			accepted = append(accepted, badInput)
		}
	}
	check(testNumber, len(accepted) == 0,
		fmt.Sprintf("zero and negative input return an error | Accepted: %v", accepted))

	if failures > 0 {
		os.Exit(1)
	}
}
