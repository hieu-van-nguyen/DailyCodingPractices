//go:build ignore

// This problem was asked by Google.
//
// You are given a starting state start, a list of transition probabilities
// for a Markov chain, and a number of steps numSteps. Run the Markov chain
// starting from start for numSteps and compute the number of times we
// visited each state.
//
// For example, given the starting state a, number of steps 5000, and the
// following transition probabilities (each entry is source, target, probability;
// in Go a slice of Transition structs):
//
// [
//   ('a', 'a', 0.9),
//   ('a', 'b', 0.075),
//   ('a', 'c', 0.025),
//   ('b', 'a', 0.15),
//   ('b', 'b', 0.8),
//   ('b', 'c', 0.05),
//   ('c', 'a', 0.25),
//   ('c', 'b', 0.25),
//   ('c', 'c', 0.5)
// ]
//
// One instance of running this Markov chain might produce
// { 'a': 3012, 'b': 1656, 'c': 332 }.

package main

import (
	"fmt"
	"maps"
	"math"
	"math/rand"
	"os"
	"sort"
)

// Transition is one edge of the chain: from Source to Target with the given Probability.
type Transition[S comparable] struct {
	Source      S
	Target      S
	Probability float64
}

var exampleTransitions = []Transition[rune]{
	{'a', 'a', 0.9}, {'a', 'b', 0.075}, {'a', 'c', 0.025},
	{'b', 'a', 0.15}, {'b', 'b', 0.8}, {'b', 'c', 0.05},
	{'c', 'a', 0.25}, {'c', 'b', 0.25}, {'c', 'c', 0.5},
}

// Visits holds visit counts per state; Order keeps first-visit order (Java LinkedHashMap).
type Visits[S comparable] struct {
	Order  []S
	Counts map[S]int
}

func (v Visits[S]) String() string {
	s := "{"
	for i, k := range v.Order {
		if i > 0 {
			s += ", "
		}
		s += fmt.Sprintf("%v=%d", k, v.Counts[k])
	}
	return s + "}"
}

// row is the cumulative outgoing-probability table of one state.
type row[S comparable] struct {
	targets    []S
	cumulative []float64
}

// RunMarkovChain uses rand.Float64 as the source of uniform draws in [0, 1).
func RunMarkovChain[S comparable](start S, transitions []Transition[S], numSteps int) (Visits[S], error) {
	return RunMarkovChainWith(start, transitions, numSteps, rand.Float64)
}

// RunMarkovChainWith counts visits to each state over numSteps states, in the same sense as the prompt's
// example (whose counts sum to numSteps): the starting state is the first visit and each of the remaining
// numSteps - 1 transitions adds one more. So the counts always sum to exactly numSteps (numSteps = 0, or a
// negative number, gives an empty result).
//
// Each state's outgoing probabilities are turned into a cumulative table once, and every step is a binary
// search of one uniform draw in [0, 1) (the same technique as a weighted random choice). uniform is
// injectable for deterministic tests. The result keeps first-visit order.
//
// Returns an error if some state's outgoing probabilities don't sum to 1, or the walk reaches a state with no
// outgoing transitions.
//
// Time Complexity: O(numSteps * log k), k = outgoing edges per state
// Space Complexity: O(number of transitions)
func RunMarkovChainWith[S comparable](start S, transitions []Transition[S], numSteps int, uniform func() float64) (Visits[S], error) {
	table := map[S]*row[S]{}
	var sources []S // insertion order, so validation errors are deterministic
	for _, t := range transitions {
		r, ok := table[t.Source]
		if !ok {
			r = &row[S]{}
			table[t.Source] = r
			sources = append(sources, t.Source)
		}
		r.targets = append(r.targets, t.Target)
		previous := 0.0
		if len(r.cumulative) > 0 {
			previous = r.cumulative[len(r.cumulative)-1]
		}
		r.cumulative = append(r.cumulative, previous+t.Probability)
	}

	for _, src := range sources {
		cumulative := table[src].cumulative
		if math.Abs(cumulative[len(cumulative)-1]-1.0) > 1e-9 {
			return Visits[S]{}, fmt.Errorf("probabilities leaving %v must sum to 1", src)
		}
	}

	visits := Visits[S]{Counts: map[S]int{}}
	state := start
	for step := 0; step < numSteps; step++ {
		if _, seen := visits.Counts[state]; !seen {
			visits.Order = append(visits.Order, state)
		}
		visits.Counts[state]++
		if step == numSteps-1 {
			break
		}
		r, ok := table[state]
		if !ok {
			return Visits[S]{}, fmt.Errorf("state %v has no outgoing transitions", state)
		}
		index := bisectRight(r.cumulative, uniform())
		state = r.targets[min(index, len(r.targets)-1)]
	}
	return visits, nil
}

// bisectRight returns the first index whose value is strictly greater than x (Python's bisect_right).
func bisectRight(sorted []float64, x float64) int {
	return sort.Search(len(sorted), func(i int) bool { return x < sorted[i] })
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

// draws returns a supplier replaying the given draws in order (panics once they run out).
func draws(values ...float64) func() float64 {
	position := 0
	return func() float64 {
		if position >= len(values) {
			panic("no more draws")
		}
		v := values[position]
		position++
		return v
	}
}

func main() {
	// Hand-traced: from a, 0.95 lands past a's 0.9 edge -> b; from b, 0.0 -> a;
	// from a, 0.99 -> c; from c, 0.5 hits the 0.5 edge exactly -> next bucket c.
	// Visits: a, b, a, c, c.
	result, _ := RunMarkovChainWith('a', exampleTransitions, 5, draws(0.95, 0.0, 0.99, 0.5))
	expected := map[rune]int{'a': 2, 'b': 1, 'c': 2}
	check(1, maps.Equal(result.Counts, expected), fmt.Sprintf("deterministic walk a,b,a,c,c | Expected: %v, Got: %v", expected, result))

	// An absorbing state keeps the walk in place.
	absorbing := []Transition[rune]{{'a', 'b', 1.0}, {'b', 'b', 1.0}}
	result, _ = RunMarkovChainWith('a', absorbing, 5, func() float64 { return 0.3 })
	expected = map[rune]int{'a': 1, 'b': 4}
	check(2, maps.Equal(result.Counts, expected), fmt.Sprintf("absorbing state | Expected: %v, Got: %v", expected, result))

	result, _ = RunMarkovChain('a', exampleTransitions, 1)
	check(3, maps.Equal(result.Counts, map[rune]int{'a': 1}), fmt.Sprintf("one step visits only the start | Got: %v", result))
	zero, _ := RunMarkovChain('a', exampleTransitions, 0)
	check(4, len(zero.Counts) == 0, "zero steps")

	// Seeded live run: only hard invariants -- counts sum to numSteps and every visited state belongs to the
	// chain. No frequency assertions.
	rng := rand.New(rand.NewSource(2026))
	result, _ = RunMarkovChainWith('a', exampleTransitions, 5000, rng.Float64)
	total := 0
	inChain := true
	for k, count := range result.Counts {
		total += count
		inChain = inChain && (k == 'a' || k == 'b' || k == 'c')
	}
	ok := total == 5000 && inChain && result.Counts['a'] >= 1
	check(5, ok, fmt.Sprintf("seeded 5000-step run: counts sum to 5000, states within the chain | Got: %v", result))

	_, err := RunMarkovChain('a', []Transition[rune]{{'a', 'a', 0.5}}, 3)
	check(6, err != nil, "probabilities don't sum to 1 returns an error")

	_, err = RunMarkovChainWith('a', []Transition[rune]{{'a', 'z', 1.0}}, 3, func() float64 { return 0.1 })
	check(7, err != nil, "dead-end state returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
