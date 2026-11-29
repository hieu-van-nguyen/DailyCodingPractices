//go:build ignore

// This problem was asked by Microsoft.
//
// Recall that the minimum spanning tree is the subset of edges of a tree
// that connect all its vertices with the smallest possible total edge
// weight. Given an undirected graph with weighted edges, compute the
// maximum weight spanning tree

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// Edge is an undirected weighted edge (u, v, weight).
type Edge[V comparable] struct {
	U, V   V
	Weight int64
}

// Result holds the total weight and the chosen edges, in the order chosen
// (Python's (total_weight, chosen_edges) tuple).
type Result[V comparable] struct {
	Total  int64
	Chosen []Edge[V]
}

// orderedVertices returns the extra vertices followed by every edge endpoint, without duplicates, in first-seen
// order (Java LinkedHashSet).
func orderedVertices[V comparable](edges []Edge[V], vertices []V) []V {
	seen := map[V]struct{}{}
	all := []V{}
	add := func(v V) {
		if _, ok := seen[v]; !ok {
			seen[v] = struct{}{}
			all = append(all, v)
		}
	}
	for _, v := range vertices {
		add(v)
	}
	for _, e := range edges {
		add(e.U)
		add(e.V)
	}
	return all
}

// MaximumSpanningTree is Kruskal's algorithm run from the heaviest edge down:
// sort the edges by weight descending and keep an edge exactly when it joins two
// groups not yet connected (tracked with a union-find structure), skipping edges
// that would close a cycle. The same exchange argument that makes Kruskal
// optimal for minimum trees works for maximum ones (it is the minimum spanning
// tree of the negated weights).
//
// edges is a list of (u, v, weight); weights may be negative or equal, parallel
// edges and self-loops are fine (loops are never chosen). vertices lists extra
// vertices that have no edges. Returns the total weight and the chosen edges in
// the order chosen. A graph with one vertex yields (0, []). Returns an error if
// the graph is disconnected, since no spanning tree exists, or if the total
// overflows int64 (Java Math.addExact).
//
// Time Complexity: O(E log E)
// Space Complexity: O(V)
func MaximumSpanningTree[V comparable](edges []Edge[V], vertices []V) (Result[V], error) {
	allVertices := orderedVertices(edges, vertices)

	parent := map[V]V{}
	for _, v := range allVertices {
		parent[v] = v
	}

	sorted := slices.Clone(edges)
	slices.SortStableFunc(sorted, func(a, b Edge[V]) int { // stable, heaviest first
		switch {
		case a.Weight > b.Weight:
			return -1
		case a.Weight < b.Weight:
			return 1
		}
		return 0
	})

	chosen := []Edge[V]{}
	var total int64
	for _, edge := range sorted {
		rootU := find(parent, edge.U)
		rootV := find(parent, edge.V)
		if rootU != rootV {
			parent[rootU] = rootV
			chosen = append(chosen, edge)
			if (edge.Weight > 0 && total > math.MaxInt64-edge.Weight) ||
				(edge.Weight < 0 && total < math.MinInt64-edge.Weight) {
				return Result[V]{}, errors.New("long overflow")
			}
			total += edge.Weight
		}
	}

	if len(chosen) != max(len(allVertices)-1, 0) {
		return Result[V]{}, errors.New("graph is not connected, so it has no spanning tree")
	}
	return Result[V]{Total: total, Chosen: chosen}, nil
}

// MaximumSpanningTreeOf is the overload without extra vertices.
func MaximumSpanningTreeOf[V comparable](edges []Edge[V]) (Result[V], error) {
	return MaximumSpanningTree(edges, nil)
}

func find[V comparable](parent map[V]V, v V) V {
	for parent[v] != v {
		parent[v] = parent[parent[v]] // path halving
		v = parent[v]
	}
	return v
}

// MaximumSpanningTreeWeightBruteForce is an independent oracle: try every set of
// V - 1 edges, keep those that connect everything.
func MaximumSpanningTreeWeightBruteForce[V comparable](edges []Edge[V], vertices []V) (int64, error) {
	allVertices := orderedVertices(edges, vertices)
	n := len(allVertices)
	if n <= 1 {
		return 0, nil
	}
	var best int64
	found := false
	combine(edges, n-1, 0, []Edge[V]{}, allVertices, &best, &found)
	if !found {
		return 0, errors.New("graph is not connected")
	}
	return best, nil
}

func combine[V comparable](edges []Edge[V], size, start int, subset []Edge[V], vertices []V, best *int64, found *bool) {
	if len(subset) == size {
		reached := map[V]struct{}{vertices[0]: {}}
		grew := true
		for grew {
			grew = false
			for _, e := range subset {
				_, hasU := reached[e.U]
				_, hasV := reached[e.V]
				if hasU != hasV {
					reached[e.U] = struct{}{}
					reached[e.V] = struct{}{}
					grew = true
				}
			}
		}
		if len(reached) == len(vertices) {
			var weight int64
			for _, e := range subset {
				weight += e.Weight
			}
			if !*found || weight > *best {
				*best = weight
				*found = true
			}
		}
		return
	}
	for i := start; i < len(edges); i++ {
		combine(edges, size, i+1, append(subset, edges[i]), vertices, best, found)
	}
}

func formatEdges[V comparable](edges []Edge[V]) string {
	parts := make([]string, len(edges))
	for i, e := range edges {
		parts[i] = fmt.Sprintf("Edge[u=%v, v=%v, weight=%d]", e.U, e.V, e.Weight)
	}
	return "[" + strings.Join(parts, ", ") + "]"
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

func e[V comparable](u, v V, w int64) Edge[V] {
	return Edge[V]{U: u, V: v, Weight: w}
}

func main() {
	r, _ := MaximumSpanningTreeOf([]Edge[string]{e("a", "b", 1), e("b", "c", 2), e("a", "c", 3)})
	check(1, r.Total == 5 && len(r.Chosen) == 2,
		fmt.Sprintf("triangle keeps the two heaviest edges | Expected: 5, Got: %d, %s", r.Total, formatEdges(r.Chosen)))

	ri, _ := MaximumSpanningTreeOf([]Edge[int]{e(1, 2, 10), e(2, 3, 5), e(3, 4, 7), e(1, 4, 2), e(1, 3, 9)})
	check(2, ri.Total == 26, fmt.Sprintf("4 vertices: 10 + 9 + 7 | Expected: 26, Got: %d, %s", ri.Total, formatEdges(ri.Chosen)))

	single, _ := MaximumSpanningTree([]Edge[string]{}, []string{"x"})
	check(3, single.Total == 0 && len(single.Chosen) == 0, "one vertex, no edges")

	ri, _ = MaximumSpanningTreeOf([]Edge[int]{e(1, 2, -4), e(2, 3, -1), e(1, 3, -9)})
	check(4, ri.Total == -5, fmt.Sprintf("all weights negative: the least negative edges win | Expected: -5, Got: %d", ri.Total))

	ri, _ = MaximumSpanningTreeOf([]Edge[int]{e(1, 1, 100), e(1, 2, 3), e(1, 2, 8)})
	check(5, ri.Total == 8 && slices.Equal(ri.Chosen, []Edge[int]{e(1, 2, 8)}),
		fmt.Sprintf("self-loops are ignored and the heavier parallel edge wins | Got: %d, %s", ri.Total, formatEdges(ri.Chosen)))

	names := []string{"two components", "an isolated extra vertex"}
	graphEdges := [][]Edge[int]{{e(1, 2, 5), e(3, 4, 6)}, {e(1, 2, 5)}}
	graphVertices := [][]int{{}, {9}}
	for i := 0; i < 2; i++ {
		if _, err := MaximumSpanningTree(graphEdges[i], graphVertices[i]); err != nil {
			check(6+i, true, names[i]+" returns an error")
		} else {
			check(6+i, false, names[i]+" | Expected: an error")
		}
	}

	rng := rand.New(rand.NewSource(53))
	bad, tested := 0, 0
	var firstBad []Edge[int]
	for round := 0; round < 300; round++ {
		n := 1 + rng.Intn(6)
		edges := []Edge[int]{}
		for u := 0; u < n; u++ {
			for v := u + 1; v < n; v++ {
				if rng.Float64() < 0.6 {
					edges = append(edges, e(u, v, int64(rng.Intn(15)-5)))
				}
			}
		}
		vertices := make([]int, n)
		for v := range vertices {
			vertices[v] = v
		}
		expected, err := MaximumSpanningTreeWeightBruteForce(edges, vertices)
		if err != nil {
			continue // disconnected sample: covered by tests 6 and 7
		}
		tested++
		got, _ := MaximumSpanningTree(edges, vertices)
		var sum int64
		for _, edge := range got.Chosen {
			sum += edge.Weight
		}
		if got.Total != expected || len(got.Chosen) != n-1 || sum != got.Total {
			bad++
			if firstBad == nil {
				firstBad = edges
			}
		}
	}
	firstBadText := "null"
	if firstBad != nil {
		firstBadText = formatEdges(firstBad)
	}
	check(8, bad == 0 && tested > 50, fmt.Sprintf("%d connected random graphs match the exhaustive best tree | Bad: %s", tested, firstBadText))

	if failures > 0 {
		os.Exit(1)
	}
}
