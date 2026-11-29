//go:build ignore

// This problem was asked by Microsoft.
//
// The transitive closure of a graph is a measure of which vertices are
// reachable from other vertices. It can be represented as a matrix M, where
// M[i][j] == 1 if there is a path between vertices i and j, and otherwise 0.
//
// For example, suppose we are given the following graph in adjacency list
// form:
//
//	graph := [][]int{
//	    {0, 1, 3},
//	    {1, 2},
//	    {2},
//	    {3},
//	}
//
// The transitive closure of this graph would be:
//
// [1, 1, 1, 1]
// [0, 1, 1, 0]
// [0, 0, 1, 0]
// [0, 0, 0, 1]
//
// Given a graph, find its transitive closure.
package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// TransitiveClosure searches from every vertex. graph[i] lists the vertices
// that vertex i has a (directed) edge to; a breadth-first search from i marks
// everything reachable from it, and that set is row i of the matrix. Every
// vertex reaches itself (the prompt's matrix has 1s on the diagonal, whether or
// not the adjacency list mentions a self-loop), so the closure is the
// reflexive-transitive one. Neighbour indices outside 0..n-1 return an error.
//
// Time Complexity: O(V * (V + E))
// Space Complexity: O(V^2) for the matrix
func TransitiveClosure(graph [][]int) ([][]int, error) {
	n := len(graph)
	for _, neighbours := range graph {
		for _, v := range neighbours {
			if v < 0 || v >= n {
				return nil, fmt.Errorf("vertex %d is outside 0..%d", v, n-1)
			}
		}
	}

	closure := make([][]int, n)
	for start := 0; start < n; start++ {
		seen := make([]int, n)
		seen[start] = 1
		queue := []int{start}
		for len(queue) > 0 {
			u := queue[0]
			queue = queue[1:]
			for _, v := range graph[u] {
				if seen[v] == 0 {
					seen[v] = 1
					queue = append(queue, v)
				}
			}
		}
		closure[start] = seen
	}
	return closure, nil
}

// TransitiveClosureWarshall is an independent method (Warshall's algorithm):
// allow one more vertex k at a time as an intermediate stop, so reach[i][j]
// becomes true if i reaches k and k reaches j.
//
// Time Complexity: O(V^3)
// Space Complexity: O(V^2)
func TransitiveClosureWarshall(graph [][]int) [][]int {
	n := len(graph)
	reach := make([][]int, n)
	for i := range reach {
		reach[i] = make([]int, n)
		reach[i][i] = 1
	}
	for u := 0; u < n; u++ {
		for _, v := range graph[u] {
			reach[u][v] = 1
		}
	}
	for k := 0; k < n; k++ {
		for i := 0; i < n; i++ {
			if reach[i][k] != 0 {
				for j := 0; j < n; j++ {
					if reach[k][j] != 0 {
						reach[i][j] = 1
					}
				}
			}
		}
	}
	return reach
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

// sameMatrix compares matrices by content (an empty and a nil matrix are equal, like Arrays.deepEquals on int[0][]).
func sameMatrix(a, b [][]int) bool {
	return slices.EqualFunc(a, b, func(x, y []int) bool { return slices.Equal(x, y) })
}

func main() {
	graph := [][]int{{0, 1, 3}, {1, 2}, {2}, {3}}
	expected := [][]int{{1, 1, 1, 1},
		{0, 1, 1, 0},
		{0, 0, 1, 0},
		{0, 0, 0, 1}}
	result, _ := TransitiveClosure(graph)
	check(1, sameMatrix(result, expected), fmt.Sprintf("prompt example | Got: %v", result))

	emptyResult, _ := TransitiveClosure([][]int{})
	check(2, sameMatrix(emptyResult, [][]int{}), "empty graph")
	single, _ := TransitiveClosure([][]int{{}})
	check(3, sameMatrix(single, [][]int{{1}}), "one vertex reaches itself")

	result, _ = TransitiveClosure([][]int{{1}, {2}, {3}, {}})
	expected = [][]int{{1, 1, 1, 1}, {0, 1, 1, 1}, {0, 0, 1, 1}, {0, 0, 0, 1}}
	check(4, sameMatrix(result, expected),
		fmt.Sprintf("a path 0 -> 1 -> 2 -> 3 reaches forward only | Got: %v", result))

	result, _ = TransitiveClosure([][]int{{1}, {2}, {0}})
	check(5, sameMatrix(result, [][]int{{1, 1, 1}, {1, 1, 1}, {1, 1, 1}}),
		fmt.Sprintf("a cycle makes everything reach everything | Got: %v", result))

	result, _ = TransitiveClosure([][]int{{1}, {0}, {3}, {2}})
	expected = [][]int{{1, 1, 0, 0}, {1, 1, 0, 0}, {0, 0, 1, 1}, {0, 0, 1, 1}}
	check(6, sameMatrix(result, expected),
		fmt.Sprintf("two separate components | Got: %v", result))

	_, err := TransitiveClosure([][]int{{1}, {5}})
	check(7, err != nil, "neighbour out of range returns an error (Java: IllegalArgumentException)")

	rng := rand.New(rand.NewSource(74))
	bad := 0
	firstBad := ""
	for round := 0; round < 400; round++ {
		n := rng.Intn(9)
		random := make([][]int, n)
		for i := 0; i < n; i++ {
			random[i] = make([]int, rng.Intn(3))
			for j := range random[i] {
				random[i][j] = rng.Intn(n)
			}
		}
		got, _ := TransitiveClosure(random)
		if !sameMatrix(got, TransitiveClosureWarshall(random)) {
			if bad == 0 {
				firstBad = fmt.Sprint(random)
			}
			bad++
		}
	}
	check(8, bad == 0, fmt.Sprintf("400 seeded random graphs: the search per vertex equals Warshall's algorithm | Bad: %d %s", bad, firstBad))

	if failures > 0 {
		os.Exit(1)
	}
}
