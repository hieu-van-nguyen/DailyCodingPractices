//go:build ignore

// This problem was asked by Google.
//
// Given the root of a binary tree, return a deepest node. For example, in
// the following tree, return d.
//
//     a
//    / \
//   b   c
//  /
// d

package main

import (
	"fmt"
	"os"
)

// Node is a generic binary tree node.
type Node[T any] struct {
	Val   T
	Left  *Node[T]
	Right *Node[T]
}

// NewNode returns a node holding val with the given children (nil for none).
func NewNode[T any](val T, left, right *Node[T]) *Node[T] {
	return &Node[T]{Val: val, Left: left, Right: right}
}

// DeepestNode does a level-order (BFS) traversal: the last node dequeued is guaranteed to be on the deepest
// level, since every shallower level is fully drained from the queue before any deeper node is added. Returns
// nil for an empty tree.
//
// Time Complexity: O(n)
// Space Complexity: O(n) for the queue (worst case, a full last level)
func DeepestNode[T any](root *Node[T]) *Node[T] {
	if root == nil {
		return nil
	}

	queue := []*Node[T]{root}
	last := root

	for len(queue) > 0 {
		var nextQueue []*Node[T]
		for _, node := range queue {
			last = node
			if node.Left != nil {
				nextQueue = append(nextQueue, node.Left)
			}
			if node.Right != nil {
				nextQueue = append(nextQueue, node.Right)
			}
		}
		queue = nextQueue
	}

	return last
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

// valOrNil formats a node's value, or "<nil>" for a nil node.
func valOrNil(node *Node[string]) any {
	if node == nil {
		return nil
	}
	return node.Val
}

func main() {
	//     a
	//    / \
	//   b   c
	//  /
	// d
	d := NewNode[string]("d", nil, nil)
	b := NewNode("b", d, nil)
	c := NewNode[string]("c", nil, nil)
	a := NewNode("a", b, c)

	result1 := DeepestNode(a)
	check(1, result1 == d, fmt.Sprintf("Unique deepest node | Expected: d, Got: %v", valOrNil(result1)))

	// Two nodes tied for deepest -- assert membership, not one hardcoded node.
	e := NewNode[string]("e", nil, nil)
	f := NewNode[string]("f", nil, nil)
	b2 := NewNode("b", e, nil)
	c2 := NewNode("c", nil, f)
	a2 := NewNode("a", b2, c2)
	result2 := DeepestNode(a2)
	check(2, result2 == e || result2 == f,
		fmt.Sprintf("Two-deepest tie | Expected: e or f, Got: %v", valOrNil(result2)))

	// Single node tree.
	single := NewNode[string]("x", nil, nil)
	result3 := DeepestNode(single)
	check(3, result3 == single, fmt.Sprintf("Single-node tree | Expected: x, Got: %v", valOrNil(result3)))

	// Empty tree.
	result4 := DeepestNode[string](nil)
	check(4, result4 == nil, fmt.Sprintf("Empty tree | Expected: None, Got: %v", valOrNil(result4)))

	if failures > 0 {
		os.Exit(1)
	}
}
