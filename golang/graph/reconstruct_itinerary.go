//go:build ignore

// This problem was asked by Facebook.
//
// Given an unordered list of flights taken by someone, each represented as
// (origin, destination) pairs, and a starting airport, compute the
// person's itinerary. If no such itinerary exists, return nil. If there
// are multiple possible itineraries, return the lexicographically smallest
// one. All flights must be used in the itinerary.
//
// For example, given the list of flights
// [('SFO', 'HKO'), ('YYZ', 'SFO'), ('YUL', 'YYZ'), ('HKO', 'ORD')] and
// starting airport 'YUL', you should return the list
// ['YUL', 'YYZ', 'SFO', 'HKO', 'ORD'].
//
// Given the list of flights [('SFO', 'COM'), ('COM', 'YYZ')] and starting
// airport 'COM', you should return nil.
//
// Given the list of flights
// [('A', 'B'), ('A', 'C'), ('B', 'C'), ('C', 'A')] and starting airport
// 'A', you should return the list ['A', 'B', 'C', 'A', 'C'] even though
// ['A', 'C', 'A', 'B', 'C'] is also a valid itinerary. However, the first
// one is lexicographically smaller.
//
// (Go: each flight is a [2]string{origin, destination}; "return nil" is ok=false.)

package main

import (
	"container/heap"
	"fmt"
	"os"
	"slices"
)

// stringHeap is a min-heap of destination airports.
type stringHeap []string

func (h stringHeap) Len() int           { return len(h) }
func (h stringHeap) Less(i, j int) bool { return h[i] < h[j] }
func (h stringHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *stringHeap) Push(x any)        { *h = append(*h, x.(string)) }
func (h *stringHeap) Pop() any {
	old := *h
	last := old[len(old)-1]
	*h = old[:len(old)-1]
	return last
}

// FindItinerary: this is an Eulerian-path problem: use every edge (flight) exactly once. Hierholzer's algorithm
// builds such a path by repeatedly following unused edges until stuck, then backtracking; a node is appended to
// the route only once it has no unused outgoing edges left, which -- after reversing -- produces a valid
// Eulerian path. Using a min-heap of destinations per airport (instead of a plain list) makes the algorithm
// always explore the lexicographically smallest next hop first, which yields the lexicographically smallest
// overall route among all valid Eulerian paths. The walk uses an explicit stack, so very long itineraries do
// not need deep recursion.
//
// Returns ok=false if no itinerary uses every flight.
//
// Time Complexity: O(E log E), where E is the number of flights
// Space Complexity: O(E)
func FindItinerary(flights [][2]string, start string) ([]string, bool) {
	graph := map[string]*stringHeap{}
	for _, flight := range flights {
		if graph[flight[0]] == nil {
			graph[flight[0]] = &stringHeap{}
		}
		heap.Push(graph[flight[0]], flight[1])
	}

	var route []string
	stack := []string{start}
	for len(stack) > 0 {
		top := stack[len(stack)-1]
		next := graph[top]
		if next != nil && next.Len() > 0 {
			stack = append(stack, heap.Pop(next).(string))
		} else {
			route = append(route, top)
			stack = stack[:len(stack)-1]
		}
	}
	slices.Reverse(route)

	if len(route) != len(flights)+1 {
		return nil, false
	}
	return route, true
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

func f(origin, destination string) [2]string {
	return [2]string{origin, destination}
}

func main() {
	flightLists := [][][2]string{
		{f("SFO", "HKO"), f("YYZ", "SFO"), f("YUL", "YYZ"), f("HKO", "ORD")},
		{f("SFO", "COM"), f("COM", "YYZ")},
		{f("A", "B"), f("A", "C"), f("B", "C"), f("C", "A")},
		{}, // no flights at all -- itinerary is just the start
	}
	starts := []string{"YUL", "COM", "A", "X"}
	// A nil expected slice means "no itinerary" (Java null).
	expecteds := [][]string{
		{"YUL", "YYZ", "SFO", "HKO", "ORD"},
		nil,
		{"A", "B", "C", "A", "C"},
		{"X"},
	}

	number := 0
	for i := range flightLists {
		number++
		result, found := FindItinerary(flightLists[i], starts[i])
		var ok bool
		if !found {
			ok = expecteds[i] == nil
		} else {
			ok = slices.Equal(result, expecteds[i])
		}
		var got any = result
		if !found {
			got = "null"
		}
		var want any = expecteds[i]
		if expecteds[i] == nil {
			want = "null"
		}
		check(number, ok, fmt.Sprintf("flights=%v, start=%s | Expected: %v, Got: %v", flightLists[i], starts[i], want, got))
	}

	// Extra: a 100000-flight chain and a round trip.
	number++
	chain := make([][2]string, 100_000)
	for i := range chain {
		chain[i] = f(fmt.Sprintf("N%d", i), fmt.Sprintf("N%d", i+1))
	}
	chainRoute, found := FindItinerary(chain, "N0")
	check(number, found && len(chainRoute) == 100_001 && chainRoute[100_000] == "N100000",
		"a 100000-flight chain is handled without recursion")

	number++
	roundTrip, ok1 := FindItinerary([][2]string{f("A", "B"), f("B", "A")}, "A")
	_, ok2 := FindItinerary([][2]string{f("A", "B"), f("C", "D")}, "A")
	check(number, ok1 && slices.Equal(roundTrip, []string{"A", "B", "A"}) && !ok2,
		"a round trip works; flights that cannot all be used (disconnected) give null")

	if failures > 0 {
		os.Exit(1)
	}
}
