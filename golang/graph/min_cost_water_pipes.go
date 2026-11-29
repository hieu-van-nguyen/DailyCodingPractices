//go:build ignore

// This problem was asked by Samsung.
//
// A group of houses is connected to the main water plant by means of a set of
// pipes. A house can either be connected by a set of pipes extending directly
// to the plant, or indirectly by a pipe to a nearby house which is otherwise
// connected.
//
// For example, here is a possible configuration, where A, B, and C are
// houses, and arrows represent pipes:
//
// A <--> B <--> C <--> plant
//
// Each pipe has an associated cost, which the utility company would like to
// minimize. Given an undirected graph of pipe connections, return the lowest
// cost configuration of pipes such that each house has access to water.
//
// In the following setup, for example, we can remove all but the pipes from
// plant to A, plant to B, and B to C, for a total cost of 16.
//
// pipes = {
//     'plant': {'A': 1, 'B': 5, 'C': 20},
//     'A': {'C': 15},
//     'B': {'C': 10},
//     'C': {}
// }
//
// (In Go the pipes are a map[string]map[string]int with the same shape.)

package main

import (
	"container/heap"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"sort"
	"strings"
)

// Pipe is one chosen pipe between two places.
type Pipe[T comparable] struct {
	A, B T
	Cost int
}

// Result holds the total cost and the chosen pipes (Python's (total cost, list of (a, b, cost)) tuple).
type Result[T comparable] struct {
	Cost   int64
	Chosen []Pipe[T]
}

// candidate is a heap entry ordered by (cost, repr(a), repr(b)).
type candidate[T comparable] struct {
	cost  int
	a, b  T
	aName string
	bName string
}

func newCandidate[T comparable](cost int, a, b T) candidate[T] {
	return candidate[T]{cost: cost, a: a, b: b, aName: fmt.Sprint(a), bName: fmt.Sprint(b)}
}

// candHeap is a min-heap of candidates (container/heap.Interface).
type candHeap[T comparable] []candidate[T]

func (h candHeap[T]) Len() int { return len(h) }
func (h candHeap[T]) Less(i, j int) bool {
	if h[i].cost != h[j].cost {
		return h[i].cost < h[j].cost
	}
	if h[i].aName != h[j].aName {
		return h[i].aName < h[j].aName
	}
	return h[i].bName < h[j].bName
}
func (h candHeap[T]) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *candHeap[T]) Push(x any)   { *h = append(*h, x.(candidate[T])) }
func (h *candHeap[T]) Pop() any {
	old := *h
	n := len(old)
	x := old[n-1]
	*h = old[:n-1]
	return x
}

// MinCostPipes: every house must be connected, directly or through other houses,
// to the plant using the cheapest possible set of pipes: a minimum spanning tree
// of the pipe graph (a cheapest connected set never contains a cycle, since any
// pipe on a cycle could be dropped). Prim's algorithm grows it from the plant:
// keep a min-heap of pipes leaving the connected part, and repeatedly add the
// cheapest pipe that reaches a new house.
//
// pipes is {place: {other place: cost}}; each pipe is undirected, so it may be
// listed from either end or both (if the two listings disagree, the cheaper one
// is used). Houses that only appear as someone's neighbour are included. Costs
// must not be negative. Heap ties are broken by the places' string forms
// (Python's repr), which keeps the result deterministic.
//
// Returns the total cost (an int64) and the chosen pipes. Returns an error if
// plant is not in the graph, a cost is negative, or some house cannot be reached
// from the plant.
//
// Time Complexity: O(E log V)
// Space Complexity: O(V + E)
func MinCostPipes[T comparable](pipes map[T]map[T]int, plant T) (Result[T], error) {
	adjacency := map[T]map[T]int{}
	ensure := func(place T) {
		if _, ok := adjacency[place]; !ok {
			adjacency[place] = map[T]int{}
		}
	}
	merge := func(from, to T, cost int) {
		if old, ok := adjacency[from][to]; !ok || cost < old {
			adjacency[from][to] = cost
		}
	}
	for a, neighbours := range pipes {
		ensure(a)
		for b, cost := range neighbours {
			if cost < 0 {
				return Result[T]{}, errors.New("pipe costs must not be negative")
			}
			ensure(b)
			merge(a, b, cost)
			merge(b, a, cost)
		}
	}
	if _, ok := adjacency[plant]; !ok {
		return Result[T]{}, fmt.Errorf("'%v' is not in the pipe graph", plant)
	}

	connected := map[T]struct{}{plant: {}}
	h := &candHeap[T]{}
	for other, cost := range adjacency[plant] {
		heap.Push(h, newCandidate(cost, plant, other))
	}
	chosen := []Pipe[T]{}
	var total int64
	for h.Len() > 0 && len(connected) < len(adjacency) {
		best := heap.Pop(h).(candidate[T])
		if _, done := connected[best.b]; done {
			continue
		}
		connected[best.b] = struct{}{}
		chosen = append(chosen, Pipe[T]{A: best.a, B: best.b, Cost: best.cost})
		total += int64(best.cost)
		for other, cost := range adjacency[best.b] {
			if _, done := connected[other]; !done {
				heap.Push(h, newCandidate(cost, best.b, other))
			}
		}
	}

	if len(connected) < len(adjacency) {
		missing := []string{}
		for place := range adjacency {
			if _, ok := connected[place]; !ok {
				missing = append(missing, fmt.Sprintf("'%v'", place))
			}
		}
		sort.Strings(missing)
		return Result[T]{}, fmt.Errorf("houses [%s] cannot be reached from the plant", strings.Join(missing, ", "))
	}
	return Result[T]{Cost: total, Chosen: chosen}, nil
}

// MinCostPipesDefault is the convenience overload with the default plant name "plant".
func MinCostPipesDefault(pipes map[string]map[string]int) (Result[string], error) {
	return MinCostPipes(pipes, "plant")
}

type bruteEdge[T comparable] struct {
	a, b T
	cost int
}

// MinCostPipesBruteForce is an independent oracle: try every subset of pipes and
// keep the cheapest one that connects everything. Returns ok=false if no subset
// connects every place to the plant.
func MinCostPipesBruteForce[T comparable](pipes map[T]map[T]int, plant T) (best int64, ok bool) {
	edges := []bruteEdge[T]{}
	for a, neighbours := range pipes {
		for b, cost := range neighbours {
			merged := false
			for i := range edges {
				if (edges[i].a == a && edges[i].b == b) || (edges[i].a == b && edges[i].b == a) {
					edges[i].cost = min(edges[i].cost, cost)
					merged = true
					break
				}
			}
			if !merged {
				edges = append(edges, bruteEdge[T]{a, b, cost})
			}
		}
	}
	nodes := map[T]struct{}{plant: {}}
	for a, neighbours := range pipes {
		nodes[a] = struct{}{}
		for b := range neighbours {
			nodes[b] = struct{}{}
		}
	}
	for mask := 0; mask < (1 << len(edges)); mask++ {
		picked := []bruteEdge[T]{}
		var cost int64
		for i := range edges {
			if mask>>i&1 == 1 {
				picked = append(picked, edges[i])
				cost += int64(edges[i].cost)
			}
		}
		if ok && cost >= best {
			continue
		}
		reached := map[T]struct{}{plant: {}}
		frontier := []T{plant}
		for len(frontier) > 0 {
			here := frontier[len(frontier)-1]
			frontier = frontier[:len(frontier)-1]
			for _, p := range picked {
				var there T
				switch here {
				case p.a:
					there = p.b
				case p.b:
					there = p.a
				default:
					continue
				}
				if _, seen := reached[there]; !seen {
					reached[there] = struct{}{}
					frontier = append(frontier, there)
				}
			}
		}
		if len(reached) >= len(nodes) {
			all := true
			for n := range nodes {
				if _, seen := reached[n]; !seen {
					all = false
					break
				}
			}
			if all {
				best, ok = cost, true
			}
		}
	}
	return best, ok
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

// node builds {other: cost} from alternating place / cost arguments: node("A", 2, "C", 3).
func node(pairs ...any) map[string]int {
	m := map[string]int{}
	for i := 0; i < len(pairs); i += 2 {
		m[pairs[i].(string)] = pairs[i+1].(int)
	}
	return m
}

// pairSet reduces chosen pipes to a sorted list of unordered "x-y" pairs.
func pairSet(chosen []Pipe[string]) []string {
	result := []string{}
	for _, p := range chosen {
		pair := []string{p.A, p.B}
		sort.Strings(pair)
		result = append(result, pair[0]+"-"+pair[1])
	}
	sort.Strings(result)
	return result
}

func formatPipes(chosen []Pipe[string]) string {
	parts := make([]string, len(chosen))
	for i, p := range chosen {
		parts[i] = fmt.Sprintf("Pipe[a=%s, b=%s, cost=%d]", p.A, p.B, p.Cost)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func formatPipeMap(data map[string]map[string]int) string {
	if data == nil {
		return "null"
	}
	places := make([]string, 0, len(data))
	for p := range data {
		places = append(places, p)
	}
	sort.Strings(places)
	parts := []string{}
	for _, p := range places {
		inner := []string{}
		others := make([]string, 0, len(data[p]))
		for o := range data[p] {
			others = append(others, o)
		}
		sort.Strings(others)
		for _, o := range others {
			inner = append(inner, fmt.Sprintf("%s=%d", o, data[p][o]))
		}
		parts = append(parts, p+"={"+strings.Join(inner, ", ")+"}")
	}
	return "{" + strings.Join(parts, ", ") + "}"
}

func main() {
	pipes := map[string]map[string]int{
		"plant": node("A", 1, "B", 5, "C", 20),
		"A":     node("C", 15),
		"B":     node("C", 10),
		"C":     node(),
	}
	r, _ := MinCostPipesDefault(pipes)
	check(1, r.Cost == 16, fmt.Sprintf("prompt example | Expected: 16, Got: %d", r.Cost))
	check(2, slices.Equal(pairSet(r.Chosen), []string{"A-plant", "B-C", "B-plant"}),
		"the pipes kept are plant-A, plant-B and B-C | Got: "+formatPipes(r.Chosen))

	g := map[string]map[string]int{"plant": node()}
	r, _ = MinCostPipesDefault(g)
	check(3, r.Cost == 0 && len(r.Chosen) == 0, "no houses: nothing to lay")

	g = map[string]map[string]int{"plant": node("A", 4)}
	r, _ = MinCostPipesDefault(g)
	check(4, r.Cost == 4, fmt.Sprintf("one house | Got: %d", r.Cost))

	g = map[string]map[string]int{"plant": node("A", 3), "B": node("A", 2)}
	r, _ = MinCostPipesDefault(g)
	check(5, r.Cost == 5, fmt.Sprintf("pipes may be listed from the house's side | Got: %d", r.Cost))

	g = map[string]map[string]int{"plant": node("A", 3), "A": node("plant", 7)}
	r, _ = MinCostPipesDefault(g)
	check(6, r.Cost == 3, fmt.Sprintf("a pipe listed twice with different costs uses the cheaper | Got: %d", r.Cost))

	g = map[string]map[string]int{"plant": node("A", 0, "B", 0), "A": node("B", 0)}
	r, _ = MinCostPipesDefault(g)
	check(7, r.Cost == 0, fmt.Sprintf("free pipes | Got: %d", r.Cost))

	g = map[string]map[string]int{"p": node("A", 1, "B", 1, "C", 1), "A": node("B", 1), "B": node("C", 1)}
	r, _ = MinCostPipes(g, "p")
	check(8, r.Cost == 3 && len(r.Chosen) == 3, fmt.Sprintf("a different plant name, with ties | Got: %d", r.Cost))

	errs := []string{}
	unreachable := map[string]map[string]int{"plant": node("A", 1), "B": node("C", 1)}
	noPlant := map[string]map[string]int{"A": node("B", 1)}
	negative := map[string]map[string]int{"plant": node("A", -1)}
	errorNames := []string{"house not reachable", "no plant", "negative cost"}
	errorData := []map[string]map[string]int{unreachable, noPlant, negative}
	for i := range errorData {
		if _, err := MinCostPipes(errorData[i], "plant"); err == nil {
			errs = append(errs, errorNames[i])
		}
	}
	check(9, len(errs) == 0,
		"unreachable houses, a missing plant and negative costs return an error | Accepted: ["+strings.Join(errs, ", ")+"]")

	rng := rand.New(rand.NewSource(116))
	bad, checked := 0, 0
	var firstBad map[string]map[string]int
	for round := 0; round < 500; round++ {
		names := []string{"plant"}
		houses := rng.Intn(6)
		for i := 0; i < houses; i++ {
			names = append(names, string(rune(65+i)))
		}
		data := map[string]map[string]int{}
		for _, n := range names {
			data[n] = map[string]int{}
		}
		pipeCount := rng.Intn(10)
		for k := 0; k < pipeCount; k++ {
			if len(names) > 1 {
				ai := rng.Intn(len(names))
				bi := rng.Intn(len(names) - 1)
				if bi >= ai {
					bi++
				}
				data[names[ai]][names[bi]] = rng.Intn(10)
			}
		}
		expected, expectedOK := MinCostPipesBruteForce(data, "plant")
		got, err := MinCostPipesDefault(data)
		gotOK := err == nil
		if gotOK {
			checked++
		}
		mismatch := gotOK != expectedOK || (gotOK && got.Cost != expected)
		if !mismatch && gotOK {
			var sum int64
			for _, p := range got.Chosen {
				sum += int64(p.Cost)
			}
			mismatch = len(got.Chosen) != len(names)-1 || sum != got.Cost
		}
		if mismatch {
			bad++
			if firstBad == nil {
				firstBad = data
			}
		}
	}
	check(10, bad == 0 && checked > 100, fmt.Sprintf("500 seeded random networks match trying every subset of pipes, including "+
		"which are disconnected (%d connected) | Bad: %s", checked, formatPipeMap(firstBad)))

	if failures > 0 {
		os.Exit(1)
	}
}
