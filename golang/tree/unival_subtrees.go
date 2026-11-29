//go:build ignore

// This problem was asked by Google.
//
// A unival tree (which stands for "universal value") is a tree where all
// nodes under it have the same value.
//
// Given the root to a binary tree, count the number of unival subtrees.
//
// For example, the following tree has 5 unival subtrees:
//
//    0
//   / \
//  1   0
//     / \
//    1   0
//   / \
//  1   1

package main

import (
	"fmt"
	"os"
)

// Node is a binary tree node.
type Node struct {
	val   int
	left  *Node
	right *Node
}

// NewNode creates a node with the given children (either may be nil).
func NewNode(val int, left, right *Node) *Node {
	return &Node{val: val, left: left, right: right}
}

// CountUnivalSubtrees: single post-order pass. For each node, recurse into left/right first, getting back whether
// each subtree is unival. A node is the root of a unival subtree if both children (when present) are unival and
// share its value. The running total is accumulated through a pointer shared by the recursive calls.
//
// Time Complexity: O(n)
// Space Complexity: O(h) recursion stack (h = tree height)
func CountUnivalSubtrees(root *Node) int {
	count := 0
	isUnival(root, &count)
	return count
}

func isUnival(node *Node, count *int) bool {
	if node == nil {
		return true
	}

	leftUnival := isUnival(node.left, count)
	rightUnival := isUnival(node.right, count)

	if !(leftUnival && rightUnival) {
		return false
	}

	if node.left != nil && node.left.val != node.val {
		return false
	}
	if node.right != nil && node.right.val != node.val {
		return false
	}

	*count++
	return true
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
	// Tree from the prompt:
	//    0
	//   / \
	//  1   0
	//     / \
	//    1   0
	//   / \
	//  1   1
	root := NewNode(0,
		NewNode(1, nil, nil),
		NewNode(0,
			NewNode(1, NewNode(1, nil, nil), NewNode(1, nil, nil)),
			NewNode(0, nil, nil)))

	trees := []*Node{
		root,
		nil,
		NewNode(1, nil, nil), // single node
		NewNode(1, NewNode(1, nil, nil), NewNode(1, nil, nil)), // all same value
		NewNode(1, NewNode(2, nil, nil), NewNode(1, nil, nil)), // only the two leaves
	}
	expected := []int{5, 0, 1, 3, 2}

	for i := range trees {
		result := CountUnivalSubtrees(trees[i])
		check(i+1, result == expected[i], fmt.Sprintf("Expected: %d, Got: %d", expected[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
