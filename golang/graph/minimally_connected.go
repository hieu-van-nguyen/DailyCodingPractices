//go:build ignore

// This problem was asked by Facebook.
//
// A graph is minimally-connected if it is connected and there is no edge
// that can be removed while still leaving the graph connected. For example,
// any binary tree is minimally-connected.
//
// Given an undirected graph, check if the graph is minimally-connected. You
// can choose to represent the graph as either an adjacency matrix or
// adjacency list.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"sort"
	"strings"
)

// pair is an undirected edge (a == b for a self-loop).
type pair[V comparable] struct{ a, b V }

// edgeSet holds the distinct undirected edges and the full vertex set of an adjacency list.
type edgeSet[V comparable] struct {
	vertices map[V]struct{}
	edges    []pair[V]
}

func newEdgeSet[V comparable](graph map[V][]V) edgeSet[V] {
	result := edgeSet[V]{vertices: map[V]struct{}{}}
	seen := map[pair[V]]struct{}{}
	for v := range graph {
		result.vertices[v] = struct{}{}
	}
	for u, neighbours := range graph {
		for _, v := range neighbours {
			result.vertices[v] = struct{}{}
			_, forward := seen[pair[V]{u, v}]
			_, backward := seen[pair[V]{v, u}]
			if !forward && !backward {
				seen[pair[V]{u, v}] = struct{}{}
				result.edges = append(result.edges, pair[V]{u, v})
			}
		}
	}
	return result
}

func isConnected[V comparable](vertices map[V]struct{}, edges []pair[V]) bool {
	if len(vertices) == 0 {
		return false
	}
	adjacency := make(map[V][]V, len(vertices))
	for _, e := range edges {
		adjacency[e.a] = append(adjacency[e.a], e.b)
		adjacency[e.b] = append(adjacency[e.b], e.a)
	}

	var start V
	for v := range vertices {
		start = v
		break
	}
	seen := map[V]struct{}{start: {}}
	stack := []V{start}
	for len(stack) > 0 {
		top := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		for _, neighbour := range adjacency[top] {
			if _, ok := seen[neighbour]; !ok {
				seen[neighbour] = struct{}{}
				stack = append(stack, neighbour)
			}
		}
	}
	return len(seen) == len(vertices)
}

// IsMinimallyConnected: a connected graph on n vertices has at least n - 1
// edges, and it is minimally connected exactly when it has exactly n - 1, i.e.
// when it is a tree: with any extra edge there is a cycle, and an edge on a
// cycle can be removed without disconnecting anything; with exactly n - 1 every
// edge is a bridge. So: count distinct edges, require n - 1, then check
// connectivity with an iterative DFS.
//
// graph is an adjacency list {vertex: neighbours} of an undirected graph
// (listing an edge from either end or both is fine; duplicates are collapsed). A
// self-loop is an extra edge, so it makes the graph not minimally connected. A
// graph with no vertices is treated as not connected.
//
// Time Complexity: O(V + E)
// Space Complexity: O(V + E)
func IsMinimallyConnected[V comparable](graph map[V][]V) bool {
	es := newEdgeSet(graph)
	if len(es.edges) != len(es.vertices)-1 {
		return false
	}
	return isConnected(es.vertices, es.edges)
}

// IsMinimallyConnectedMatrix is the same check for a symmetric 0/1 adjacency matrix.
func IsMinimallyConnectedMatrix(matrix [][]int) bool {
	graph := map[int][]int{}
	for i := range matrix {
		neighbours := []int{}
		for j := range matrix[i] {
			if matrix[i][j] != 0 {
				neighbours = append(neighbours, j)
			}
		}
		graph[i] = neighbours
	}
	return IsMinimallyConnected(graph)
}

// IsMinimallyConnectedByDefinition is an oracle straight from the definition:
// connected, and removing any single edge disconnects it.
func IsMinimallyConnectedByDefinition[V comparable](graph map[V][]V) bool {
	es := newEdgeSet(graph)
	if !isConnected(es.vertices, es.edges) {
		return false
	}
	for i := range es.edges {
		without := make([]pair[V], 0, len(es.edges)-1)
		without = append(without, es.edges[:i]...)
		without = append(without, es.edges[i+1:]...)
		if isConnected(es.vertices, without) {
			return false
		}
	}
	return true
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

// mapOf builds a heterogeneous-looking fixture map from alternating key / neighbour-list arguments.
func mapOf(pairs ...any) map[any][]any {
	m := map[any][]any{}
	for i := 0; i < len(pairs); i += 2 {
		m[pairs[i]] = pairs[i+1].([]any)
	}
	return m
}

// formatGraph formats an int adjacency list with sorted keys, like Java's Map.toString.
func formatGraph(g map[int][]int) string {
	keys := make([]int, 0, len(g))
	for k := range g {
		keys = append(keys, k)
	}
	sort.Ints(keys)
	parts := make([]string, len(keys))
	for i, k := range keys {
		items := make([]string, len(g[k]))
		for j, x := range g[k] {
			items[j] = fmt.Sprint(x)
		}
		parts[i] = fmt.Sprintf("%d=[%s]", k, strings.Join(items, ", "))
	}
	return "{" + strings.Join(parts, ", ") + "}"
}

func main() {
	type fixture struct {
		name     string
		graph    map[any][]any
		expected bool
	}
	fixtures := []fixture{
		{"binary tree", mapOf(1, []any{2, 3}, 2, []any{4, 5}, 3, []any{}, 4, []any{}, 5, []any{}), true},
		{"path", mapOf("a", []any{"b"}, "b", []any{"c"}), true},
		{"triangle (cycle)", mapOf(1, []any{2, 3}, 2, []any{3}), false},
		{"disconnected", mapOf(1, []any{2}, 3, []any{4}), false},
		{"single vertex", mapOf(1, []any{}), true},
		{"two isolated vertices", mapOf(1, []any{}, 2, []any{}), false},
		{"empty graph", mapOf(), false},
		{"cycle plus a tail", mapOf(1, []any{2}, 2, []any{3}, 3, []any{1, 4}), false},
		{"edge listed from both ends", mapOf(1, []any{2}, 2, []any{1}), true},
		{"self-loop on a single vertex", mapOf(1, []any{1}), false},
		{"connected with a cycle but n-1 edges is impossible; 4-cycle", mapOf(1, []any{2}, 2, []any{3}, 3, []any{4}, 4, []any{1}), false},
	}

	for i, f := range fixtures {
		result := IsMinimallyConnected(f.graph)
		check(i+1, result == f.expected, fmt.Sprintf("%s | Expected: %v, Got: %v", f.name, f.expected, result))
	}

	testNumber := len(fixtures) + 1
	matrixTree := [][]int{{0, 1, 0}, {1, 0, 1}, {0, 1, 0}}
	matrixCycle := [][]int{{0, 1, 1}, {1, 0, 1}, {1, 1, 0}}
	check(testNumber, IsMinimallyConnectedMatrix(matrixTree) && !IsMinimallyConnectedMatrix(matrixCycle),
		"adjacency matrix: path is minimal, triangle is not")

	testNumber++
	rng := rand.New(rand.NewSource(5))
	disagreements := []map[int][]int{}
	seen := map[bool]struct{}{}
	for round := 0; round < 600; round++ {
		n := 1 + rng.Intn(6)
		graph := map[int][]int{}
		for v := 0; v < n; v++ {
			graph[v] = []int{}
		}
		for u := 0; u < n; u++ {
			for v := u + 1; v < n; v++ {
				if rng.Float64() < 0.35 {
					graph[u] = append(graph[u], v)
				}
			}
		}
		fast := IsMinimallyConnected(graph)
		seen[fast] = struct{}{}
		if fast != IsMinimallyConnectedByDefinition(graph) {
			disagreements = append(disagreements, graph)
		}
	}
	shown := []string{}
	for i := 0; i < len(disagreements) && i < 2; i++ {
		shown = append(shown, formatGraph(disagreements[i]))
	}
	outcomes := []string{}
	for _, b := range []bool{false, true} { // sorted like a Java TreeSet<Boolean>
		if _, ok := seen[b]; ok {
			outcomes = append(outcomes, fmt.Sprint(b))
		}
	}
	check(testNumber, len(disagreements) == 0 && len(seen) == 2, "600 seeded random graphs match the "+
		"remove-any-edge definition (both outcomes occur) | Bad: ["+strings.Join(shown, ", ")+"], outcomes: ["+
		strings.Join(outcomes, ", ")+"]")

	if failures > 0 {
		os.Exit(1)
	}
}
