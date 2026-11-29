//go:build ignore

// This problem was asked by Twitter.
//
// A network consists of nodes labeled 0 to N. You are given a list of edges
// (a, b, t), describing the time t it takes for a message to be sent from
// node a to node b. Whenever a node receives a message, it immediately
// passes the message on to a neighboring node, if possible.
//
// Assuming all nodes are connected, determine how long it will take for
// every node to receive a message that begins at node 0.
//
// For example, given N = 5, and the following edges:
//
// edges = [
//     (0, 1, 5),
//     (0, 2, 3),
//     (0, 5, 4),
//     (1, 3, 8),
//     (2, 3, 1),
//     (3, 5, 10),
//     (3, 4, 5)
// ]
//
// You should return 9, because propagating the message from 0 -> 2 -> 3 -> 4
// will take that much time.
//
// (Go: each edge is a []int{a, b, t}; the list of edges is a [][]int.)

package main

import (
	"container/heap"
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
)

const inf = int64(math.MaxInt64)

// distHeap is a min-heap of {distance, node} pairs ordered by distance.
type distHeap [][2]int64

func (h distHeap) Len() int           { return len(h) }
func (h distHeap) Less(i, j int) bool { return h[i][0] < h[j][0] }
func (h distHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *distHeap) Push(x any)        { *h = append(*h, x.([2]int64)) }
func (h *distHeap) Pop() any {
	old := *h
	last := old[len(old)-1]
	*h = old[:len(old)-1]
	return last
}

type target struct {
	node int
	time int
}

// NetworkDelayTime: a node hears the message at the length of the shortest path from node 0, because every node
// forwards it immediately along all of its edges (the message travels all routes at once). So run Dijkstra from
// node 0 and the answer is the largest shortest-path distance: the moment the last node is reached.
//
// Nodes are labelled 0..n inclusive (n + 1 nodes, as in the prompt, where N = 5 gives nodes 0 to 5).
// Edges are directed ([]int{a, b, t}, time t >= 0); parallel edges are fine. Returns an error for a bad node
// label, a negative time, an edge that is not a triple, or if some node can never receive the message (the
// prompt promises this does not happen). Distances are int64 (a sum of int32 times cannot overflow an int64
// for fewer than 2^32 edges on a path).
//
// Time Complexity: O(E log V)
// Space Complexity: O(V + E)
func NetworkDelayTime(n int, edges [][]int) (int64, error) {
	if n < 0 {
		return 0, errors.New("n must not be negative")
	}
	adjacency := make([][]target, n+1)
	for _, edge := range edges {
		if len(edge) != 3 {
			return 0, errors.New("each edge must be {a, b, t}")
		}
		a, b, t := edge[0], edge[1], edge[2]
		if !(0 <= a && a <= n && 0 <= b && b <= n) {
			return 0, fmt.Errorf("edge %v uses a node outside 0..%d", edge, n)
		}
		if t < 0 {
			return 0, errors.New("times must not be negative")
		}
		adjacency[a] = append(adjacency[a], target{b, t})
	}

	distance := make([]int64, n+1)
	for i := range distance {
		distance[i] = inf
	}
	distance[0] = 0
	h := &distHeap{{0, 0}}
	for h.Len() > 0 {
		top := heap.Pop(h).([2]int64)
		d := top[0]
		node := int(top[1])
		if d > distance[node] {
			continue
		}
		for _, next := range adjacency[node] {
			candidate := d + int64(next.time)
			if candidate < distance[next.node] {
				distance[next.node] = candidate
				heap.Push(h, [2]int64{candidate, int64(next.node)})
			}
		}
	}

	var slowest int64
	for _, d := range distance {
		slowest = max(slowest, d)
	}
	if slowest == inf {
		return 0, errors.New("some node never receives the message")
	}
	return slowest, nil
}

// NetworkDelayTimeBellmanFord is an independent oracle: relax every edge n times (no heap, no adjacency lists).
func NetworkDelayTimeBellmanFord(n int, edges [][]int) (int64, error) {
	distance := make([]int64, n+1)
	for i := range distance {
		distance[i] = inf
	}
	distance[0] = 0
	for round := 0; round < n; round++ {
		for _, edge := range edges {
			if distance[edge[0]] != inf && distance[edge[0]]+int64(edge[2]) < distance[edge[1]] {
				distance[edge[1]] = distance[edge[0]] + int64(edge[2])
			}
		}
	}
	var slowest int64
	for _, d := range distance {
		slowest = max(slowest, d)
	}
	if slowest == inf {
		return 0, errors.New("unreachable")
	}
	return slowest, nil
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

func raises(n int, edges [][]int) bool {
	_, err := NetworkDelayTime(n, edges)
	return err != nil
}

func main() {
	prompt := [][]int{{0, 1, 5}, {0, 2, 3}, {0, 5, 4}, {1, 3, 8}, {2, 3, 1}, {3, 5, 10}, {3, 4, 5}}
	result, err := NetworkDelayTime(5, prompt)
	check(1, err == nil && result == 9, fmt.Sprintf("prompt example: 0 -> 2 -> 3 -> 4 | Expected: 9, Got: %d", result))

	result, err = NetworkDelayTime(0, [][]int{})
	check(2, err == nil && result == 0, fmt.Sprintf("a single node already has the message | Got: %d", result))

	result, err = NetworkDelayTime(3, [][]int{{0, 1, 2}, {1, 2, 2}, {2, 3, 2}})
	check(3, err == nil && result == 6, fmt.Sprintf("a chain adds up | Got: %d", result))

	result, err = NetworkDelayTime(2, [][]int{{0, 1, 10}, {0, 1, 3}, {1, 2, 1}})
	check(4, err == nil && result == 4, fmt.Sprintf("parallel edges use the faster one | Got: %d", result))

	result, err = NetworkDelayTime(2, [][]int{{0, 1, 10}, {0, 2, 1}, {2, 1, 2}})
	check(5, err == nil && result == 3, fmt.Sprintf("a longer route can be faster (0 -> 2 -> 1 = 3 beats 10) | Got: %d", result))

	result, err = NetworkDelayTime(2, [][]int{{0, 1, 0}, {1, 2, 0}})
	check(6, err == nil && result == 0, fmt.Sprintf("zero-time edges | Got: %d", result))

	result, err = NetworkDelayTime(1, [][]int{{0, 1, 4}, {1, 0, 100}})
	check(7, err == nil && result == 4, fmt.Sprintf("edges are directed; the return edge is irrelevant | Got: %d", result))

	names := []string{"node 2 unreachable", "edges only point towards node 0", "label outside 0..N", "negative time"}
	ns := []int{2, 1, 1, 1}
	badEdges := [][][]int{{{0, 1, 1}}, {{1, 0, 1}}, {{0, 5, 1}}, {{0, 1, -1}}}
	for i := range names {
		check(8+i, raises(ns[i], badEdges[i]), names[i]+" returns an error")
	}

	// Seeded like the Java test (97); the Go stream differs from Java's Random but the assertions are unchanged.
	rng := rand.New(rand.NewSource(97))
	bad := 0
	reachable := 0
	unreachable := 0
	for round := 0; round < 600; round++ {
		n := rng.Intn(8)
		edges := make([][]int, rng.Intn(15))
		for i := range edges {
			edges[i] = []int{rng.Intn(n + 1), rng.Intn(n + 1), rng.Intn(10)}
		}
		var outcomes [2]int64
		for f := 0; f < 2; f++ {
			var v int64
			var e error
			if f == 0 {
				v, e = NetworkDelayTime(n, edges)
			} else {
				v, e = NetworkDelayTimeBellmanFord(n, edges)
			}
			if e != nil {
				v = -1
			}
			outcomes[f] = v
		}
		if outcomes[0] != -1 {
			reachable++
		} else {
			unreachable++
		}
		if outcomes[0] != outcomes[1] {
			bad++
		}
	}
	check(12, bad == 0 && reachable > 50 && unreachable > 50,
		fmt.Sprintf("600 seeded random directed graphs match Bellman-Ford, including which are unreachable (%d reachable, %d not) | Bad: %d", reachable, unreachable, bad))

	// Extra: times near the int32 limit must not overflow when summed along a path.
	big, err := NetworkDelayTime(2, [][]int{{0, 1, math.MaxInt32}, {1, 2, math.MaxInt32}})
	check(13, err == nil && big == 2*int64(math.MaxInt32), fmt.Sprintf("path sums beyond int range are exact (int64 distances) | Got: %d", big))

	if failures > 0 {
		os.Exit(1)
	}
}
