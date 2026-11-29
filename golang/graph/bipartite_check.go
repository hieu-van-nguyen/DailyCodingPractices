//go:build ignore

// This problem was asked by Dropbox.
//
// Given an undirected graph G, check whether it is bipartite. Recall that a
// graph is bipartite if its vertices can be divided into two independent
// sets, U and V, such that no edge connects vertices of the same set
//
// (In Go the graph is a map from vertex to a slice of neighbours.)

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
)

// IsBipartite two-colours the graph with BFS. Colour a start vertex 0, give every neighbour the opposite colour,
// and fail on an edge whose ends already share a colour, which exposes an odd cycle. Run from every uncoloured
// vertex so that disconnected graphs are handled; each component is checked on its own. A self-loop joins a
// vertex to itself and so is never bipartite.
//
// graph is an adjacency list {vertex: neighbours}. An edge may be listed from one end only; vertices that appear
// only as neighbours are included. The empty graph is bipartite. (Go map iteration order is random, but the
// answer does not depend on the order in which vertices are visited.)
//
// Time Complexity: O(V + E)
// Space Complexity: O(V + E)
func IsBipartite[V comparable](graph map[V][]V) bool {
	var vertices []V
	adjacency := map[V][]V{}
	listed := map[[2]V]bool{}
	touch := func(u V) {
		if _, ok := adjacency[u]; !ok {
			adjacency[u] = nil
			vertices = append(vertices, u)
		}
	}
	link := func(u, v V) {
		if !listed[[2]V{u, v}] {
			listed[[2]V{u, v}] = true
			adjacency[u] = append(adjacency[u], v)
		}
	}
	for u, neighbours := range graph {
		touch(u)
		for _, v := range neighbours {
			touch(v)
			link(u, v)
			link(v, u)
		}
	}

	colour := map[V]int{}
	for _, start := range vertices {
		if _, seen := colour[start]; seen {
			continue
		}
		colour[start] = 0
		queue := []V{start}
		for head := 0; head < len(queue); head++ {
			u := queue[head]
			for _, v := range adjacency[u] {
				if c, seen := colour[v]; !seen {
					colour[v] = 1 - colour[u]
					queue = append(queue, v)
				} else if c == colour[u] {
					return false
				}
			}
		}
	}
	return true
}

// IsBipartiteBruteForce is an independent oracle: try every assignment of the vertices to two sets (a bitmask
// over the vertices, so at most 62 vertices).
func IsBipartiteBruteForce[V comparable](graph map[V][]V) (bool, error) {
	var vertices []V
	index := map[V]int{}
	add := func(v V) {
		if _, ok := index[v]; !ok {
			index[v] = len(vertices)
			vertices = append(vertices, v)
		}
	}
	for u, neighbours := range graph {
		add(u)
		for _, v := range neighbours {
			add(v)
		}
	}
	if len(vertices) > 62 {
		return false, errors.New("the brute force supports at most 62 vertices")
	}
	var edges [][2]int
	for u, neighbours := range graph {
		for _, v := range neighbours {
			edges = append(edges, [2]int{index[u], index[v]})
		}
	}
	for assignment := uint64(0); assignment < uint64(1)<<uint(len(vertices)); assignment++ {
		ok := true
		for _, edge := range edges {
			if (assignment>>uint(edge[0]))&1 == (assignment>>uint(edge[1]))&1 {
				ok = false
				break
			}
		}
		if ok {
			return true, nil
		}
	}
	return false, nil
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

// graphOf builds a graph from rows {vertex, neighbour, neighbour, ...}; a row holding only a vertex has no
// neighbours.
func graphOf(rows ...[]any) map[any][]any {
	graph := map[any][]any{}
	for _, row := range rows {
		neighbours := []any{}
		neighbours = append(neighbours, row[1:]...)
		graph[row[0]] = neighbours
	}
	return graph
}

func row(values ...any) []any {
	return values
}

func main() {
	names := []string{
		"empty graph", "single vertex", "one edge", "path", "even cycle (square)", "odd cycle (triangle)", "pentagon",
		"tree", "complete bipartite K2,3", "disconnected: square plus triangle", "disconnected, both bipartite",
		"self-loop", "edge listed from both ends", "odd cycle only found from the far end",
	}
	graphs := []map[any][]any{
		graphOf(),
		graphOf(row(1)),
		graphOf(row(1, 2)),
		graphOf(row(1, 2), row(2, 3), row(3, 4)),
		graphOf(row(1, 2), row(2, 3), row(3, 4), row(4, 1)),
		graphOf(row(1, 2), row(2, 3), row(3, 1)),
		graphOf(row(1, 2), row(2, 3), row(3, 4), row(4, 5), row(5, 1)),
		graphOf(row(1, 2, 3), row(2, 4, 5), row(3, 6)),
		graphOf(row("a", 1, 2, 3), row("b", 1, 2, 3)),
		graphOf(row(1, 2), row(2, 3), row(3, 4), row(4, 1), row(5, 6), row(6, 7), row(7, 5)),
		graphOf(row(1, 2), row(3, 4)),
		graphOf(row(1, 1)),
		graphOf(row(1, 2), row(2, 1)),
		graphOf(row(1), row(2, 3), row(3, 4), row(4, 2)),
	}
	expected := []bool{true, true, true, true, true, false, false, true, true, false, true, false, true, false}

	number := 0
	for i := range names {
		number++
		result := IsBipartite(graphs[i])
		check(number, result == expected[i], fmt.Sprintf("%s | Expected: %v, Got: %v", names[i], expected[i], result))
	}

	number++
	rng := rand.New(rand.NewSource(33))
	bad := 0
	sawTrue := false
	sawFalse := false
	for round := 0; round < 400; round++ {
		n := rng.Intn(8)
		graph := map[int][]int{}
		for v := 0; v < n; v++ {
			graph[v] = []int{}
		}
		for u := 0; u < n; u++ {
			for v := u; v < n; v++ {
				if rng.Float64() < 0.25 {
					graph[u] = append(graph[u], v)
				}
			}
		}
		result := IsBipartite(graph)
		sawTrue = sawTrue || result
		sawFalse = sawFalse || !result
		oracle, err := IsBipartiteBruteForce(graph)
		if err != nil || result != oracle {
			bad++
		}
	}
	ok := bad == 0 && sawTrue && sawFalse
	check(number, ok, fmt.Sprintf("400 seeded random graphs match the two-set brute force (both outcomes occur) | Bad: %d", bad))

	// Extra: a long path (BFS is iterative, so no deep recursion) and the same path closed into an odd cycle.
	number++
	path := map[int][]int{}
	for v := 0; v < 200_000; v++ {
		path[v] = []int{v + 1}
	}
	pathOk := IsBipartite(path)
	path[199_999][0] = 0 // close 0 - 1 - ... - 199999 - 0: 200000 vertices, an even cycle
	evenCycle := IsBipartite(path)
	path[199_999][0] = 1 // 1 - ... - 199999 - 1: 199999 vertices, an odd cycle
	oddCycle := IsBipartite(path)
	check(number, pathOk && evenCycle && !oddCycle, "200000-vertex path / even cycle are bipartite, odd cycle is not")

	if failures > 0 {
		os.Exit(1)
	}
}
