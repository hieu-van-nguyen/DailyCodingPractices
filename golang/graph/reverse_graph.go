//go:build ignore

// This problem was asked by Yahoo.
//
// Write an algorithm that computes the reversal of a directed graph. For
// example, if a graph consists of A -> B -> C, it should become A <- B <- C

package main

import (
	"fmt"
	"math/rand"
	"os"
	"reflect"
	"slices"
)

// Graph is an insertion-ordered adjacency list {vertex: successors}, so successor and vertex order are
// deterministic (the analogue of Java's LinkedHashMap).
type Graph[V comparable] struct {
	Keys []V
	Adj  map[V][]V
}

// NewGraph returns an empty graph.
func NewGraph[V comparable]() *Graph[V] {
	return &Graph[V]{Adj: map[V][]V{}}
}

// Put sets the successor list of v, remembering first-insertion order of vertices.
func (g *Graph[V]) Put(v V, successors []V) {
	if _, ok := g.Adj[v]; !ok {
		g.Keys = append(g.Keys, v)
	}
	g.Adj[v] = successors
}

// Equal reports whether both graphs have the same vertices (in the same order) and successor lists.
func (g *Graph[V]) Equal(other *Graph[V]) bool {
	return slices.Equal(g.Keys, other.Keys) && reflect.DeepEqual(g.Adj, other.Adj)
}

// ReverseGraph: every edge u -> v becomes v -> u. Walk each adjacency list once and append u to v's list in
// the new graph. Every vertex that appears anywhere (as a source or only as a target) is a key of the result,
// possibly with an empty list, so no vertex is lost. Parallel edges are preserved, and the input graph is not
// modified.
//
// graph is an adjacency list {vertex: successors}.
//
// Time Complexity: O(V + E)
// Space Complexity: O(V + E)
func ReverseGraph[V comparable](graph *Graph[V]) *Graph[V] {
	reversed := NewGraph[V]()
	for _, u := range graph.Keys {
		reversed.Put(u, []V{})
	}
	for _, u := range graph.Keys {
		for _, v := range graph.Adj[u] {
			if _, ok := reversed.Adj[v]; !ok {
				reversed.Put(v, []V{})
			}
			reversed.Adj[v] = append(reversed.Adj[v], u)
		}
	}
	return reversed
}

// Edge is a directed edge (From -> To).
type Edge[V comparable] struct {
	From, To V
}

// EdgeMultiset counts how many times each (u, v) edge occurs.
func EdgeMultiset[V comparable](graph *Graph[V]) map[Edge[V]]int {
	counts := map[Edge[V]]int{}
	for _, u := range graph.Keys {
		for _, v := range graph.Adj[u] {
			counts[Edge[V]{u, v}]++
		}
	}
	return counts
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

// entry is one {vertex: successors} pair of a graph literal.
type entry[V comparable] struct {
	key V
	val []V
}

// graphOf builds an insertion-ordered graph literal, so successor order is deterministic.
func graphOf[V comparable](entries ...entry[V]) *Graph[V] {
	graph := NewGraph[V]()
	for _, e := range entries {
		graph.Put(e.key, e.val)
	}
	return graph
}

func (g *Graph[V]) String() string {
	s := "{"
	for i, k := range g.Keys {
		if i > 0 {
			s += ", "
		}
		s += fmt.Sprintf("%v=%v", k, g.Adj[k])
	}
	return s + "}"
}

func main() {
	// A -> B -> C becomes A <- B <- C, i.e. B -> A and C -> B.
	result := ReverseGraph(graphOf(entry[string]{"A", []string{"B"}}, entry[string]{"B", []string{"C"}}, entry[string]{"C", []string{}}))
	expected := graphOf(entry[string]{"A", []string{}}, entry[string]{"B", []string{"A"}}, entry[string]{"C", []string{"B"}})
	check(1, result.Equal(expected), fmt.Sprintf("prompt example | Expected: %v, Got: %v", expected, result))

	check(2, len(ReverseGraph(NewGraph[string]()).Keys) == 0, "empty graph")

	onlyTarget := ReverseGraph(graphOf(entry[string]{"A", []string{"B"}}))
	check(3, onlyTarget.Equal(graphOf(entry[string]{"A", []string{}}, entry[string]{"B", []string{"A"}})),
		fmt.Sprintf("a vertex that is only a target is kept | Got: %v", onlyTarget))

	cycle := ReverseGraph(graphOf(entry[int]{1, []int{2, 3}}, entry[int]{2, []int{3}}, entry[int]{3, []int{1}}))
	cycleExpected := graphOf(entry[int]{1, []int{3}}, entry[int]{2, []int{1}}, entry[int]{3, []int{1, 2}})
	check(4, cycle.Equal(cycleExpected), fmt.Sprintf("cycle with a shortcut | Expected: %v, Got: %v", cycleExpected, cycle))

	loop := ReverseGraph(graphOf(entry[int]{1, []int{1}}))
	check(5, loop.Equal(graphOf(entry[int]{1, []int{1}})), fmt.Sprintf("self-loop is its own reverse | Got: %v", loop))

	parallel := ReverseGraph(graphOf(entry[int]{1, []int{2, 2}}))
	check(6, parallel.Equal(graphOf(entry[int]{1, []int{}}, entry[int]{2, []int{1, 1}})),
		fmt.Sprintf("parallel edges are preserved | Got: %v", parallel))

	original := graphOf(entry[string]{"A", []string{"B", "C"}}, entry[string]{"B", []string{"C"}})
	snapshot := NewGraph[string]()
	for _, k := range original.Keys {
		snapshot.Put(k, slices.Clone(original.Adj[k]))
	}
	ReverseGraph(original)
	check(7, original.Equal(snapshot), "input is not modified")

	twice := ReverseGraph(ReverseGraph(original))
	keys := slices.Clone(twice.Keys)
	slices.Sort(keys)
	ok := reflect.DeepEqual(EdgeMultiset(twice), EdgeMultiset(original)) && slices.Equal(keys, []string{"A", "B", "C"})
	check(8, ok, "reversing twice gives back the same edges")

	rng := rand.New(rand.NewSource(39))
	bad := 0
	for round := 0; round < 300; round++ {
		n := rng.Intn(8)
		graph := NewGraph[int]()
		for v := 0; v < n; v++ {
			successors := []int{}
			count := rng.Intn(4)
			for k := 0; k < count; k++ {
				successors = append(successors, rng.Intn(n))
			}
			graph.Put(v, successors)
		}
		flipped := map[Edge[int]]int{}
		for edge, count := range EdgeMultiset(graph) {
			flipped[Edge[int]{edge.To, edge.From}] = count
		}
		if !reflect.DeepEqual(EdgeMultiset(ReverseGraph(graph)), flipped) {
			bad++
		}
	}
	check(9, bad == 0, fmt.Sprintf("300 seeded random graphs: the edge multiset is exactly flipped | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
