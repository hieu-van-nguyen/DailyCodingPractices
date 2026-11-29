//go:build ignore

// This problem was asked by Facebook.
//
// Given a stream of elements too large to store in memory, pick a random
// element from the stream with uniform probability.

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// Iterator mirrors Java's Iterator: HasNext/Next.
type Iterator[T any] interface {
	HasNext() bool
	Next() (T, error)
}

// sliceIterator iterates over a slice.
type sliceIterator[T any] struct {
	items []T
	pos   int
}

func newSliceIterator[T any](items []T) *sliceIterator[T] {
	return &sliceIterator[T]{items: items}
}

func (s *sliceIterator[T]) HasNext() bool { return s.pos < len(s.items) }

func (s *sliceIterator[T]) Next() (T, error) {
	var zero T
	if s.pos >= len(s.items) {
		return zero, errors.New("no such element")
	}
	v := s.items[s.pos]
	s.pos++
	return v, nil
}

// ReservoirSample uses the package-level random generator.
func ReservoirSample[T any](stream Iterator[T]) (T, bool) {
	return ReservoirSampleWith(stream, nil)
}

// ReservoirSampleWith does reservoir sampling (k=1): keep the first element as the current pick, then for each
// subsequent i-th element (1-indexed), replace the pick with probability 1/i. This consumes the stream in a
// single pass and never holds more than one element at a time.
//
// An empty stream returns ok=false. A nil rng means the package-level generator.
//
// Time Complexity: O(n), one pass over the stream
// Space Complexity: O(1)
func ReservoirSampleWith[T any](stream Iterator[T], rng *rand.Rand) (T, bool) {
	intn := rand.Intn
	if rng != nil {
		intn = rng.Intn
	}
	var chosen T
	found := false
	i := 0

	for stream.HasNext() {
		item, err := stream.Next()
		if err != nil {
			break
		}
		i++
		if intn(i) == 0 { // probability 1/i (Python: randint(1, i) == 1)
			chosen = item
			found = true
		}
	}

	return chosen, found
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

// counterGenerator produces 0..limit-1 on demand without storing them.
type counterGenerator struct {
	next, limit int
}

func (g *counterGenerator) HasNext() bool { return g.next < g.limit }

func (g *counterGenerator) Next() (int, error) {
	if g.next >= g.limit {
		return 0, errors.New("no such element")
	}
	v := g.next
	g.next++
	return v, nil
}

func main() {
	rng := rand.New(rand.NewSource(7))

	// Test 1: single-element stream always returns that element.
	result, ok := ReservoirSampleWith[int](newSliceIterator([]int{42}), rng)
	check(1, ok && result == 42, fmt.Sprintf("Expected: 42, Got: %d", result))

	// Test 2: empty stream returns nothing (Java: null).
	_, ok = ReservoirSampleWith[int](newSliceIterator([]int{}), rng)
	check(2, !ok, fmt.Sprintf("Expected: none (null), Got found=%v", ok))

	// Test 3: uniformity check over many trials. Each of the 5 elements should be picked roughly 1/5 of the
	// time; allow generous slack since this is a randomized statistical test, not an exact one.
	population := []int{0, 1, 2, 3, 4}
	trials := 20000
	counts := make([]int, len(population))
	for t := 0; t < trials; t++ {
		picked, _ := ReservoirSampleWith[int](newSliceIterator(population), rng)
		counts[picked]++
	}
	expectedShare := float64(trials) / float64(len(population))
	withinTolerance := true
	for _, count := range counts {
		diff := float64(count) - expectedShare
		if diff < 0 {
			diff = -diff
		}
		withinTolerance = withinTolerance && diff/expectedShare < 0.15
	}
	check(3, withinTolerance, fmt.Sprintf("Counts: %v | Expected each near: %.0f", counts, expectedShare))

	// Test 4: works with a true one-pass generator (not just a slice iterator): elements are produced on
	// demand and never stored.
	generated, ok := ReservoirSampleWith[int](&counterGenerator{limit: 1000}, rng)
	inRange := ok && 0 <= generated && generated < 1000
	check(4, inRange, fmt.Sprintf("Got: %d (expected in [0, 1000))", generated))

	// Extra: the default generator also returns a member of the stream.
	fromDefault, ok := ReservoirSample[int](newSliceIterator(population))
	check(5, ok && slices.Contains(population, fromDefault), fmt.Sprintf("default generator returns a stream element | Got: %d", fromDefault))

	if failures > 0 {
		os.Exit(1)
	}
}
