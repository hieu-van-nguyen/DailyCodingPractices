//go:build ignore

// This problem was asked by Google.
//
// In a directed graph, each node is assigned an uppercase letter. We define
// a path's value as the number of most frequently-occurring letter along
// that path. For example, if a path in the graph goes through "ABACA", the
// value of the path is 3, since there are 3 occurrences of 'A' on the
// path.
//
// Given a graph with n nodes and m directed edges, return the largest
// value path of the graph. If the largest value is infinite, then return
// nil (ok=false).
//
// The graph is represented with a string and an edge list. The i-th
// character represents the uppercase letter of the i-th node. Each tuple
// in the edge list (i, j) means there is a directed edge from the i-th
// node to the j-th node. Self-edges are possible, as well as multi-edges.
//
// For example, the following input graph:
//
// ABACA
// [(0, 1),
//  (0, 2),
//  (2, 3),
//  (3, 4)]
//
// Would have maximum value 3 using the path of vertices [0, 2, 3, 4],
// (A, A, C, A).
//
// The following input graph:
//
// A
// [(0, 0)]
//
// Should return nil (ok=false), since we have an infinite loop.
//
// (In Go the edge list is a [][]int of {i, j} pairs and the result is (int, bool), ok=false meaning infinite.)

package main

import (
	"fmt"
	"os"
	"strings"
)

// LargestValuePath: if the graph has any cycle reachable in a path, the path can
// loop around it forever, driving the value to infinity -- detect that via
// Kahn's topological sort (in-degree counted per edge occurrence, since
// multi-edges are allowed): if topological order can't include every node, a
// cycle exists, so return ok=false.
//
// Otherwise, process nodes in topological order with a DP table dp[node][letter]
// = the maximum count of letter along any path ending at node. Every node starts
// with a floor of 1 for its own letter (the trivial length-1 path). Each
// outgoing edge u -> v merges ALL 26 of u's letter counts into v, not just the
// one matching v's own letter -- every other letter's running count must also
// carry forward unchanged, since a later node further down the path could match
// any of them. Only the component matching v's own letter gets the extra +1 for
// visiting v. The answer is the max single count over every node/letter pair.
//
// Letters must be 'A'..'Z'; edge endpoints must be valid node indexes.
//
// Time Complexity: O((n + m) * 26)
// Space Complexity: O(n * 26)
func LargestValuePath(letters string, edges [][]int) (int, bool) {
	n := len(letters)
	adjacency := make([][]int, n)
	inDegree := make([]int, n)
	for _, edge := range edges {
		adjacency[edge[0]] = append(adjacency[edge[0]], edge[1])
		inDegree[edge[1]]++
	}

	dp := make([][26]int, n)
	for node := 0; node < n; node++ {
		dp[node][letters[node]-'A'] = 1
	}

	queue := []int{}
	for node := 0; node < n; node++ {
		if inDegree[node] == 0 {
			queue = append(queue, node)
		}
	}
	visitedCount := 0
	best := 0

	for head := 0; head < len(queue); head++ {
		node := queue[head]
		visitedCount++
		for _, count := range dp[node] {
			best = max(best, count)
		}

		for _, neighbor := range adjacency[node] {
			neighborLetterIndex := int(letters[neighbor] - 'A')
			for letterIndex := 0; letterIndex < 26; letterIndex++ {
				bonus := 0
				if letterIndex == neighborLetterIndex {
					bonus = 1
				}
				candidate := dp[node][letterIndex] + bonus
				if candidate > dp[neighbor][letterIndex] {
					dp[neighbor][letterIndex] = candidate
				}
			}
			inDegree[neighbor]--
			if inDegree[neighbor] == 0 {
				queue = append(queue, neighbor)
			}
		}
	}

	if visitedCount != n {
		return 0, false // a cycle exists -- value is unbounded
	}
	return best, true
}

// deepToString formats like Java's Arrays.deepToString for an int matrix.
func deepToString(edges [][]int) string {
	rows := make([]string, len(edges))
	for i, row := range edges {
		cells := make([]string, len(row))
		for j, cell := range row {
			cells[j] = fmt.Sprint(cell)
		}
		rows[i] = "[" + strings.Join(cells, ", ") + "]"
	}
	return "[" + strings.Join(rows, ", ") + "]"
}

func show(value int, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprint(value)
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

type expectation struct {
	value int
	ok    bool
}

func main() {
	lettersList := []string{"ABACA", "A", "A",
		// Multi-edge between 0 and 1, then 1->2. The duplicate (0,1) edge contributes nothing extra to the
		// *answer* (path value is still 2, from "AAB"'s two A's) but it does need to decrement inDegree[1]
		// exactly as many times as it was counted when building inDegree -- an implementation that de-dupes
		// the adjacency list while still counting in-degree per raw edge occurrence (or vice versa) returns
		// null here instead of 2.
		"AAB", "AAB"}
	edgeLists := [][][]int{
		{{0, 1}, {0, 2}, {2, 3}, {3, 4}},
		{{0, 0}}, // self-edge -> infinite loop
		{},       // single isolated node
		{{0, 1}, {0, 1}, {1, 2}},
		{{0, 1}, {1, 2}, {2, 0}}, // 3-cycle -> infinite loop
	}
	expecteds := []expectation{{3, true}, {0, false}, {1, true}, {2, true}, {0, false}}
	for i := range lettersList {
		value, ok := LargestValuePath(lettersList[i], edgeLists[i])
		check(i+1, value == expecteds[i].value && ok == expecteds[i].ok,
			fmt.Sprintf("letters=\"%s\", edges=%s | Expected: %s, Got: %s", lettersList[i], deepToString(edgeLists[i]),
				show(expecteds[i].value, expecteds[i].ok), show(value, ok)))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
