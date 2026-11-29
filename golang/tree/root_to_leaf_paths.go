//go:build ignore

// This problem was asked by Facebook.
//
// Given a binary tree, return all paths from the root to leaves.
//
// For example, given the tree:
//
//	   1
//	  / \
//	 2   3
//	    / \
//	   4   5
//
// Return [[1, 2], [1, 3, 4], [1, 3, 5]].

package main

import (
	"fmt"
	"os"
	"reflect"
	"slices"
	"strings"
)

// Node is a binary tree node.
type Node struct {
	Val   int
	Left  *Node
	Right *Node
}

// NewNode creates a leaf node.
func NewNode(val int) *Node {
	return &Node{Val: val}
}

// NewNodeWithChildren creates a node with the given children.
func NewNodeWithChildren(val int, left, right *Node) *Node {
	return &Node{Val: val, Left: left, Right: right}
}

// RootToLeafPaths does a DFS carrying one shared path slice: push on the way
// down, pop on the way back up, and snapshot a copy whenever a leaf (no
// children) is reached. Visiting left before right yields paths in
// left-to-right leaf order. An empty tree has no paths.
//
// Time Complexity: O(n * h) -- each of up to n leaves copies a path of length up to h
// Space Complexity: O(h) recursion, plus the output
func RootToLeafPaths(root *Node) [][]int {
	paths := [][]int{}
	dfs(root, []int{}, &paths)
	return paths
}

func dfs(node *Node, path []int, paths *[][]int) {
	if node == nil {
		return
	}
	path = append(path, node.Val)
	if node.Left == nil && node.Right == nil {
		*paths = append(*paths, slices.Clone(path))
	} else {
		dfs(node.Left, path, paths)
		dfs(node.Right, path, paths)
	}
	// path is a value parameter, so the "pop" happens implicitly when this call returns.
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

// pathsString formats nested slices like Java's List.toString: [[1, 2], [1, 3]].
func pathsString(paths [][]int) string {
	parts := make([]string, len(paths))
	for i, p := range paths {
		ints := make([]string, len(p))
		for j, v := range p {
			ints[j] = fmt.Sprint(v)
		}
		parts[i] = "[" + strings.Join(ints, ", ") + "]"
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	//   1
	//  / \
	// 2   3
	//    / \
	//   4   5
	tree := NewNodeWithChildren(1, NewNode(2), NewNodeWithChildren(3, NewNode(4), NewNode(5)))
	expected1 := [][]int{{1, 2}, {1, 3, 4}, {1, 3, 5}}
	result1 := RootToLeafPaths(tree)
	check(1, reflect.DeepEqual(result1, expected1),
		"Prompt example | Expected: "+pathsString(expected1)+", Got: "+pathsString(result1))

	result2 := RootToLeafPaths(NewNode(1))
	check(2, reflect.DeepEqual(result2, [][]int{{1}}), "Single node | Expected: [[1]], Got: "+pathsString(result2))

	result3 := RootToLeafPaths(nil)
	check(3, len(result3) == 0, "Empty tree | Expected: [], Got: "+pathsString(result3))

	chain := NewNodeWithChildren(1, NewNodeWithChildren(2, NewNode(3), nil), nil)
	result4 := RootToLeafPaths(chain)
	check(4, reflect.DeepEqual(result4, [][]int{{1, 2, 3}}),
		"Left chain | Expected: [[1, 2, 3]], Got: "+pathsString(result4))

	// Each returned path must be its own slice -- if the shared working path were added without copying,
	// mutating one would corrupt the others.
	result5 := RootToLeafPaths(tree)
	result5[0] = append(result5[0], 99)
	untouched := slices.Equal(result5[1], []int{1, 3, 4}) && slices.Equal(result5[2], []int{1, 3, 5})
	check(5, untouched, "Paths are independent lists | Got: "+pathsString(result5))

	if failures > 0 {
		os.Exit(1)
	}
}
