//go:build ignore

// This problem was asked by Google.
//
// Given an undirected graph represented as an adjacency matrix and an
// integer k, write a function to determine whether each vertex in the
// graph can be colored such that no two adjacent vertices share the same
// color using at most k colors.

package main

import (
	"fmt"
	"os"
)

// IsSafe is true when no neighbour of vertex already has color; color 0 means "not colored yet".
func IsSafe(matrix [][]int, colors []int, vertex, color int) bool {
	for neighbor := range matrix {
		if matrix[vertex][neighbor] != 0 && colors[neighbor] == color {
			return false
		}
	}
	return true
}

// CanColor reports whether the graph can be colored with at most k colors.
//
// Backtracking: assign colors 1..k to vertices one at a time, skipping any color that conflicts with an
// already-colored neighbor. If every vertex gets colored, return true; if every color fails for some vertex no
// matter what came before, backtrack and try the previous vertex's next color.
//
// The matrix is expected to be square (a non-square matrix fails with an index out of range panic); any
// non-zero entry means "adjacent".
//
// Time Complexity: O(k^n) worst case, where n is the number of vertices (pruned by the adjacency check in
// practice)
// Space Complexity: O(n) for the color assignment and recursion depth
func CanColor(matrix [][]int, k int) bool {
	colors := make([]int, len(matrix))
	return assign(matrix, k, colors, 0)
}

func assign(matrix [][]int, k int, colors []int, vertex int) bool {
	if vertex == len(matrix) {
		return true
	}
	for color := 1; color <= k; color++ {
		if IsSafe(matrix, colors, vertex, color) {
			colors[vertex] = color
			if assign(matrix, k, colors, vertex+1) {
				return true
			}
			colors[vertex] = 0
		}
	}
	return false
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

func main() {
	// Triangle (3-cycle): every vertex adjacent to both others -> needs 3 colors.
	triangle := [][]int{
		{0, 1, 1},
		{1, 0, 1},
		{1, 1, 0},
	}
	result1 := CanColor(triangle, 3)
	check(1, result1, fmt.Sprintf("Triangle, k=3 | Expected: true, Got: %v", result1))

	result2 := CanColor(triangle, 2)
	check(2, !result2, fmt.Sprintf("Triangle, k=2 | Expected: false, Got: %v", result2))

	// 4-cycle (bipartite) is 2-colorable.
	square := [][]int{
		{0, 1, 0, 1},
		{1, 0, 1, 0},
		{0, 1, 0, 1},
		{1, 0, 1, 0},
	}
	result3 := CanColor(square, 2)
	check(3, result3, fmt.Sprintf("4-cycle, k=2 | Expected: true, Got: %v", result3))

	result4 := CanColor(square, 1)
	check(4, !result4, fmt.Sprintf("4-cycle, k=1 | Expected: false, Got: %v", result4))

	// Single edge, k=1 -> impossible (two adjacent vertices can't share a color).
	singleEdge := [][]int{
		{0, 1},
		{1, 0},
	}
	result5 := CanColor(singleEdge, 1)
	check(5, !result5, fmt.Sprintf("Single edge, k=1 | Expected: false, Got: %v", result5))

	// Edgeless graph, k=1 -> trivially colorable.
	edgeless := [][]int{
		{0, 0, 0},
		{0, 0, 0},
		{0, 0, 0},
	}
	result6 := CanColor(edgeless, 1)
	check(6, result6, fmt.Sprintf("Edgeless graph, k=1 | Expected: true, Got: %v", result6))

	if failures > 0 {
		os.Exit(1)
	}
}
