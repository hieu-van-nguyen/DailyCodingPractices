//go:build ignore

/*
 * This problem was asked by Pandora.
 *
 * Given an undirected graph, determine if it contains a cycle.
 */

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// Edge is an undirected edge between two vertices (U == V is a self-loop).
type Edge[V comparable] struct {
	U, V V
}

type arc[V comparable] struct {
	to        V
	edgeIndex int
}

type visit[V comparable] struct {
	vertex      V
	arrivalEdge int
}

// HasCycle runs an iterative depth-first search over an edge list. Walking from a vertex, any edge that leads to
// an already-visited vertex, other than the very edge we arrived by, closes a cycle. Edges are identified by
// their position in the list rather than by their endpoints, so that
//   - two parallel edges between the same vertices ARE a cycle (the second is a different edge from the one
//     arrived by), and
//   - a self-loop (u, u) IS a cycle.
//
// Each connected component is searched separately.
//
// (The graph is given as edges rather than an adjacency list, because an adjacency list cannot tell one
// friendship listed twice from two real parallel edges. EdgesFromAdjacency converts a symmetric adjacency list,
// treating a repeated pair as one edge.)
//
// Time Complexity: O(V + E)
// Space Complexity: O(V + E)
func HasCycle[V comparable](edges []Edge[V]) bool {
	adjacency := map[V][]arc[V]{}
	var order []V // insertion order of vertices (Java LinkedHashMap)
	add := func(from, to V, index int) {
		if _, ok := adjacency[from]; !ok {
			order = append(order, from)
		}
		adjacency[from] = append(adjacency[from], arc[V]{to, index})
	}
	for index, e := range edges {
		if e.U == e.V {
			return true
		}
		add(e.U, e.V, index)
		add(e.V, e.U, index)
	}

	visited := map[V]bool{}
	for _, root := range order {
		if visited[root] {
			continue
		}
		visited[root] = true
		stack := []visit[V]{{root, -1}} // (vertex, edge used to reach it)
		for len(stack) > 0 {
			current := stack[len(stack)-1]
			stack = stack[:len(stack)-1]
			for _, a := range adjacency[current.vertex] {
				if a.edgeIndex == current.arrivalEdge {
					continue
				}
				if visited[a.to] {
					return true
				}
				visited[a.to] = true
				stack = append(stack, visit[V]{a.to, a.edgeIndex})
			}
		}
	}
	return false
}

// EdgesFromAdjacency turns a map {vertex to neighbours} into an edge list. In an undirected graph every edge
// appears at both ends (u lists v and v lists u), so the mirrored entries collapse into one edge: between two
// different vertices the multiplicity is the larger of the two directed counts (listing a pair twice from the
// same side means two parallel edges). A vertex listing itself is a self-loop, once per listing.
// (Go map iteration order is random, so the order of the returned edges is unspecified; the multiset is not.)
func EdgesFromAdjacency[V comparable](graph map[V][]V) []Edge[V] {
	counts := map[Edge[V]]int{}
	var keys []Edge[V]
	for u, neighbours := range graph {
		for _, v := range neighbours {
			e := Edge[V]{u, v}
			if _, ok := counts[e]; !ok {
				keys = append(keys, e)
			}
			counts[e]++
		}
	}
	var edges []Edge[V]
	done := map[Edge[V]]bool{} // unordered pairs already emitted, stored in both orientations
	for _, key := range keys {
		u, v := key.U, key.V
		count := counts[key]
		if u == v {
			for i := 0; i < count; i++ {
				edges = append(edges, Edge[V]{u, v})
			}
			continue
		}
		if done[key] {
			continue
		}
		done[key] = true
		done[Edge[V]{v, u}] = true
		multiplicity := max(count, counts[Edge[V]{v, u}])
		for i := 0; i < multiplicity; i++ {
			edges = append(edges, Edge[V]{u, v})
		}
	}
	return edges
}

// HasCycleByCounting is an independent oracle: a graph is a forest exactly when E = V - C (edges = vertices -
// components); any extra edge, including a parallel edge or a self-loop, means a cycle. Components come from
// union-find.
func HasCycleByCounting[V comparable](edges []Edge[V]) bool {
	parent := map[V]V{}
	for _, e := range edges {
		rootU := find(parent, e.U)
		rootV := find(parent, e.V)
		parent[rootU] = rootV
	}
	vertices := map[V]struct{}{}
	for _, e := range edges {
		vertices[e.U] = struct{}{}
		vertices[e.V] = struct{}{}
	}
	roots := map[V]struct{}{}
	for v := range vertices {
		roots[find(parent, v)] = struct{}{}
	}
	return len(edges) > len(vertices)-len(roots)
}

func find[V comparable](parent map[V]V, start V) V {
	v := start
	if _, ok := parent[v]; !ok {
		parent[v] = v
	}
	for parent[v] != v {
		parent[v] = parent[parent[v]]
		v = parent[v]
	}
	return v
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

// ints builds an edge list from flat pairs: ints(1, 2, 2, 3) is [(1, 2), (2, 3)].
func ints(flat ...int) []Edge[int] {
	edges := []Edge[int]{}
	for i := 0; i < len(flat); i += 2 {
		edges = append(edges, Edge[int]{flat[i], flat[i+1]})
	}
	return edges
}

var testNumber int

func expect(name string, result, expected bool) {
	testNumber++
	check(testNumber, result == expected, fmt.Sprintf("%s | Expected: %v, Got: %v", name, expected, result))
}

func main() {
	expect("empty graph", HasCycle(ints()), false)
	expect("single edge", HasCycle(ints(1, 2)), false)
	expect("path", HasCycle(ints(1, 2, 2, 3, 3, 4)), false)
	expect("triangle", HasCycle(ints(1, 2, 2, 3, 3, 1)), true)
	expect("tree", HasCycle(ints(1, 2, 1, 3, 2, 4, 2, 5)), false)
	expect("tree plus one edge", HasCycle(ints(1, 2, 1, 3, 2, 4, 2, 5, 4, 5)), true)
	expect("self-loop", HasCycle(ints(1, 1)), true)
	expect("parallel edges", HasCycle(ints(1, 2, 1, 2)), true)
	expect("cycle in the second component", HasCycle(ints(1, 2, 3, 4, 4, 5, 5, 3)), true)
	expect("two separate trees", HasCycle(ints(1, 2, 3, 4)), false)
	square := []Edge[rune]{{'a', 'b'}, {'b', 'c'}, {'c', 'd'}, {'d', 'a'}}
	expect("a 4-cycle", HasCycle(square), true)
	expect("reversed duplicate of the same pair", HasCycle(ints(1, 2, 2, 1)), true)

	testNumber++
	mirrored := map[int][]int{0: {1, 2}, 1: {0, 3}, 2: {0}, 3: {1}}
	cyclic := map[int][]int{0: {1, 2}, 1: {0, 2}, 2: {0, 1}}
	adjacencyOk := !HasCycle(EdgesFromAdjacency(mirrored)) && HasCycle(EdgesFromAdjacency(cyclic)) &&
		len(EdgesFromAdjacency(mirrored)) == 3 && len(EdgesFromAdjacency(cyclic)) == 3
	check(testNumber, adjacencyOk,
		"adjacency-list input: mirrored entries are one edge (a tree is acyclic), a triangle is a cycle")

	testNumber++
	rng := rand.New(rand.NewSource(103))
	bad := 0
	cyclicCount := 0
	acyclicCount := 0
	firstBad := ""
	for round := 0; round < 1500; round++ {
		n := 1 + rng.Intn(8)
		count := rng.Intn(9)
		edges := []Edge[int]{}
		for i := 0; i < count; i++ {
			u := rng.Intn(n)
			v := rng.Intn(n)
			edges = append(edges, Edge[int]{u, v})
		}
		result := HasCycle(edges)
		if result {
			cyclicCount++
		} else {
			acyclicCount++
		}
		if result != HasCycleByCounting(edges) {
			if bad == 0 {
				firstBad = fmt.Sprint(edges)
			}
			bad++
		}
	}
	check(testNumber, bad == 0 && cyclicCount > 100 && acyclicCount > 100,
		fmt.Sprintf("1500 seeded random multigraphs match the E > V - C oracle (%d cyclic, %d acyclic) | Bad: %d %s",
			cyclicCount, acyclicCount, bad, firstBad))

	testNumber++
	path := []Edge[int]{}
	for i := 0; i < 100_000; i++ {
		path = append(path, Edge[int]{i, i + 1})
	}
	pathAcyclic := !HasCycle(path)
	ring := append(append([]Edge[int]{}, path...), Edge[int]{100_000, 0})
	check(testNumber, pathAcyclic && HasCycle(ring),
		"a 100000-edge path, then closed into a ring (no recursion)")

	if failures > 0 {
		os.Exit(1)
	}
}
