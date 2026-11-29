//go:build ignore

// This problem was asked by Google.
//
// Invert a binary tree.
//
// For example, given the following tree:
//
//     a
//    / \
//   b   c
//  / \  /
// d   e f
//
// should become:
//
//   a
//  / \
//  c  b
//  \  / \
//   f e  d

package main

import (
	"fmt"
	"os"
	"slices"
)

// Node is a binary tree node; the children are mutable because inversion
// swaps them in place.
type Node[T any] struct {
	Val   T
	Left  *Node[T]
	Right *Node[T]
}

// NewNode builds a node with the given children (either may be nil).
func NewNode[T any](val T, left, right *Node[T]) *Node[T] {
	return &Node[T]{Val: val, Left: left, Right: right}
}

// NewLeaf builds a node without children.
func NewLeaf[T any](val T) *Node[T] {
	return NewNode[T](val, nil, nil)
}

// InvertTree recursively swaps each node's left and right children, then
// inverts both (now-swapped) subtrees. Mutates the tree in place and returns
// the (unchanged) root for convenience; a nil tree returns nil.
//
// Time Complexity: O(n)
// Space Complexity: O(h), recursion depth
func InvertTree[T any](root *Node[T]) *Node[T] {
	if root == nil {
		return nil
	}

	swap := root.Left
	root.Left = root.Right
	root.Right = swap
	InvertTree(root.Left)
	InvertTree(root.Right)

	return root
}

// ToPreorder lists the values in pre-order (node, left, right).
func ToPreorder[T any](root *Node[T]) []T {
	values := []T{}
	preorder(root, &values)
	return values
}

func preorder[T any](node *Node[T], out *[]T) {
	if node == nil {
		return
	}
	*out = append(*out, node.Val)
	preorder(node.Left, out)
	preorder(node.Right, out)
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
	//     a            a
	//    / \          / \
	//   b   c   ->   c   b
	//  / \  /         \ / \
	// d   e f          f e d
	d := NewLeaf("d")
	e := NewLeaf("e")
	f := NewLeaf("f")
	b := NewNode("b", d, e)
	c := NewNode("c", f, nil)
	a := NewNode("a", b, c)

	InvertTree(a)
	result := ToPreorder(a)
	// After inversion: a -> (c -> (nil, f)) , (b -> (e, d))
	expected := []string{"a", "c", "f", "b", "e", "d"}
	check(1, slices.Equal(result, expected), fmt.Sprintf("Expected preorder: %v, Got: %v", expected, result))

	// Inverting twice should restore the original shape.
	InvertTree(a)
	result2 := ToPreorder(a)
	originalExpected := []string{"a", "b", "d", "e", "c", "f"}
	check(2, slices.Equal(result2, originalExpected),
		fmt.Sprintf("Double inversion restores original | Expected: %v, Got: %v", originalExpected, result2))

	// Single node and empty tree.
	single := NewLeaf("x")
	InvertTree(single)
	check(3, single.Left == nil && single.Right == nil && single.Val == "x", "Single node unchanged")

	result4 := InvertTree[string](nil)
	check(4, result4 == nil, fmt.Sprintf("Empty tree | Expected: nil, Got: %v", result4))

	if failures > 0 {
		os.Exit(1)
	}
}
