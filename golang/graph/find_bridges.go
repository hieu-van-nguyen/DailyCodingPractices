//go:build ignore

// This problem was asked by Mozilla.
//
// A bridge in a connected (undirected) graph is an edge that, if removed,
// causes the graph to become disconnected. Find all the bridges in a graph

package main

import (
	"cmp"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// Edge is an undirected edge between two vertices (Python: a (u, v) tuple).
type Edge[T cmp.Ordered] struct {
	U, V T
}

// Ordered returns the same edge written as (smaller, larger).
func (e Edge[T]) Ordered() Edge[T] {
	if cmp.Compare(e.U, e.V) <= 0 {
		return e
	}
	return Edge[T]{e.V, e.U}
}

func compareEdges[T cmp.Ordered](a, b Edge[T]) int {
	if byFirst := cmp.Compare(a.U, b.U); byFirst != 0 {
		return byFirst
	}
	return cmp.Compare(a.V, b.V)
}

func (e Edge[T]) String() string {
	return fmt.Sprintf("(%v, %v)", e.U, e.V)
}

func formatEdges[T cmp.Ordered](edges []Edge[T]) string {
	parts := make([]string, len(edges))
	for i, e := range edges {
		parts[i] = e.String()
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

// adjacencyEntry is one adjacency-list item: the neighbour and the index of the input edge.
type adjacencyEntry struct {
	neighbour int
	edgeIndex int
}

// FindBridges uses Tarjan's bridge-finding algorithm with a depth-first search that records, for every
// vertex v, its discovery time and low[v]: the earliest discovery time reachable from v's subtree using tree
// edges and at most one back edge. A tree edge (parent, v) is a bridge exactly when low[v] > discovery[parent],
// i.e. nothing in v's subtree can reach parent or above except through that edge. Edges are tracked by
// their position in the input, so two parallel edges between the same pair are correctly not bridges (the
// second one is a way around the first), and self-loops are ignored. The DFS uses an explicit stack, so
// long paths cannot overflow the call stack.
//
// edges is a slice of undirected edges. The graph need not be connected: bridges are reported for
// every component. The result is a sorted slice of edges written (smaller, larger).
//
// Time Complexity: O(V + E)
// Space Complexity: O(V + E)
func FindBridges[T cmp.Ordered](edges []Edge[T]) []Edge[T] {
	id := map[T]int{}
	var names []T
	var adjacency [][]adjacencyEntry // per vertex: neighbour and edge index
	vertexID := func(vertex T) int {
		if existing, ok := id[vertex]; ok {
			return existing
		}
		created := len(names)
		id[vertex] = created
		names = append(names, vertex)
		adjacency = append(adjacency, nil)
		return created
	}
	for index, edge := range edges {
		u := vertexID(edge.U)
		v := vertexID(edge.V)
		if u != v {
			adjacency[u] = append(adjacency[u], adjacencyEntry{v, index})
			adjacency[v] = append(adjacency[v], adjacencyEntry{u, index})
		}
	}

	n := len(names)
	discovery := make([]int, n)
	low := make([]int, n)
	for i := range discovery {
		discovery[i] = -1
	}
	bridges := []Edge[T]{}
	clock := 0

	stackVertex := make([]int, n)
	stackArrivalEdge := make([]int, n)
	stackPosition := make([]int, n) // next neighbour to look at (the "iterator")

	for root := 0; root < n; root++ {
		if discovery[root] != -1 {
			continue
		}
		discovery[root] = clock
		low[root] = clock
		clock++
		stackVertex[0] = root
		stackArrivalEdge[0] = -1
		stackPosition[0] = 0
		top := 1
		for top > 0 {
			vertex := stackVertex[top-1]
			arrivalEdge := stackArrivalEdge[top-1]
			neighbours := adjacency[vertex]
			advanced := false
			for stackPosition[top-1] < len(neighbours) {
				entry := neighbours[stackPosition[top-1]]
				stackPosition[top-1]++
				if entry.edgeIndex == arrivalEdge {
					continue
				}
				if discovery[entry.neighbour] != -1 {
					low[vertex] = min(low[vertex], discovery[entry.neighbour]) // a back edge
				} else {
					discovery[entry.neighbour] = clock
					low[entry.neighbour] = clock
					clock++
					stackVertex[top] = entry.neighbour
					stackArrivalEdge[top] = entry.edgeIndex
					stackPosition[top] = 0
					top++
					advanced = true
					break
				}
			}
			if advanced {
				continue
			}
			top--
			if top > 0 {
				parent := stackVertex[top-1]
				low[parent] = min(low[parent], low[vertex])
				if low[vertex] > discovery[parent] {
					bridges = append(bridges, Edge[T]{names[parent], names[vertex]}.Ordered())
				}
			}
		}
	}
	slices.SortFunc(bridges, compareEdges[T])
	return bridges
}

// components counts connected components over the vertices of all, using only the edges of used.
func components[T cmp.Ordered](all, used []Edge[T]) int {
	index := map[T]int{}
	for _, edge := range all {
		if _, ok := index[edge.U]; !ok {
			index[edge.U] = len(index)
		}
		if _, ok := index[edge.V]; !ok {
			index[edge.V] = len(index)
		}
	}
	parent := make([]int, len(index))
	for i := range parent {
		parent[i] = i
	}
	for _, edge := range used {
		parent[find(parent, index[edge.U])] = find(parent, index[edge.V])
	}
	count := 0
	for i := range parent {
		if find(parent, i) == i {
			count++
		}
	}
	return count
}

func find(parent []int, v int) int {
	for parent[v] != v {
		parent[v] = parent[parent[v]]
		v = parent[v]
	}
	return v
}

// FindBridgesByRemoval is an independent oracle: an edge is a bridge if deleting it increases the number of
// connected components.
func FindBridgesByRemoval[T cmp.Ordered](edges []Edge[T]) []Edge[T] {
	base := components(edges, edges)
	result := []Edge[T]{}
	for i, edge := range edges {
		if edge.U == edge.V {
			continue
		}
		without := append(slices.Clone(edges[:i]), edges[i+1:]...)
		if components(edges, without) > base {
			result = append(result, edge.Ordered())
		}
	}
	slices.SortFunc(result, compareEdges[T])
	return result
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

// mkEdges(1, 2, 2, 3) is the edge list [(1, 2), (2, 3)].
func mkEdges[T cmp.Ordered](endpoints ...T) []Edge[T] {
	result := []Edge[T]{}
	for i := 0; i+1 < len(endpoints); i += 2 {
		result = append(result, Edge[T]{endpoints[i], endpoints[i+1]})
	}
	return result
}

func runCase(number int, name string, edges, expected []Edge[int]) {
	result := FindBridges(edges)
	check(number, slices.Equal(result, expected),
		fmt.Sprintf("%s | Expected: %s, Got: %s", name, formatEdges(expected), formatEdges(result)))
}

func main() {
	pathLetters := mkEdges("A", "B", "B", "C")
	letterResult := FindBridges(pathLetters)
	check(1, slices.Equal(letterResult, pathLetters),
		fmt.Sprintf("path A-B-C: every edge is a bridge | Expected: %s, Got: %s",
			formatEdges(pathLetters), formatEdges(letterResult)))
	runCase(2, "triangle: no bridges", mkEdges(1, 2, 2, 3, 3, 1), mkEdges[int]())
	runCase(3, "triangle with a tail", mkEdges(1, 2, 2, 3, 3, 1, 3, 4), mkEdges(3, 4))
	runCase(4, "two triangles joined by one edge", mkEdges(1, 2, 2, 3, 3, 1, 3, 4, 4, 5, 5, 6, 6, 4), mkEdges(3, 4))
	runCase(5, "a tree: all edges", mkEdges(1, 2, 1, 3, 3, 4, 3, 5), mkEdges(1, 2, 1, 3, 3, 4, 3, 5))
	runCase(6, "parallel edges are not bridges", mkEdges(1, 2, 1, 2, 2, 3), mkEdges(2, 3))
	runCase(7, "self-loops are ignored", mkEdges(1, 1, 1, 2), mkEdges(1, 2))
	runCase(8, "empty graph", mkEdges[int](), mkEdges[int]())
	runCase(9, "two components", mkEdges(1, 2, 3, 4, 4, 5, 5, 3), mkEdges(1, 2))
	runCase(10, "square with a diagonal: none", mkEdges(1, 2, 2, 3, 3, 4, 4, 1, 1, 3), mkEdges[int]())

	path := []Edge[int]{}
	for i := 0; i < 5000; i++ {
		path = append(path, Edge[int]{i, i + 1})
	}
	check(11, slices.Equal(FindBridges(path), path), "a 5000-edge path is handled without recursion")

	rng := rand.New(rand.NewSource(92))
	var bad [][]Edge[int]
	withBridges := 0
	without := 0
	for round := 0; round < 500; round++ {
		n := 1 + rng.Intn(8)
		graph := []Edge[int]{}
		count := rng.Intn(13)
		for i := 0; i < count; i++ {
			u := rng.Intn(n)
			v := rng.Intn(n)
			graph = append(graph, Edge[int]{u, v})
		}
		result := FindBridges(graph)
		if len(result) == 0 {
			without++
		} else {
			withBridges++
		}
		if !slices.Equal(result, FindBridgesByRemoval(graph)) {
			bad = append(bad, graph)
		}
	}
	ok := len(bad) == 0 && withBridges > 50 && without > 50
	badText := "[]"
	if len(bad) > 0 {
		badText = formatEdges(bad[0])
	}
	check(12, ok, fmt.Sprintf("500 seeded random multigraphs match 'remove each edge and count components' (%d with bridges, %d without) | Bad: %s",
		withBridges, without, badText))

	reversed := mkEdges(2, 1, 3, 2)
	check(13, slices.Equal(FindBridges(reversed), mkEdges(1, 2, 2, 3)),
		"edges given as (larger, smaller) are reported as (smaller, larger)")

	if failures > 0 {
		os.Exit(1)
	}
}
