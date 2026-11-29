//go:build ignore

// This problem was asked by Twitter.
//
// Given a binary tree, find the lowest common ancestor (LCA) of two given
// nodes in the tree. Assume that each node in the tree also has a pointer
// to its parent.
//
// According to the definition of LCA on Wikipedia: "The lowest common
// ancestor is defined between two nodes v and w as the lowest node in T
// that has both v and w as descendants (where we allow a node to be a
// descendant of itself)."

package main

import (
	"fmt"
	"os"
)

// Node is a binary tree node with a parent pointer; NewNode wires the
// children's parent pointers.
type Node[T any] struct {
	Val    T
	Left   *Node[T]
	Right  *Node[T]
	Parent *Node[T]
}

// NewNode builds a node with the given children (either may be nil) and sets
// their parent pointers to the new node.
func NewNode[T any](val T, left, right *Node[T]) *Node[T] {
	node := &Node[T]{Val: val, Left: left, Right: right}
	if left != nil {
		left.Parent = node
	}
	if right != nil {
		right.Parent = node
	}
	return node
}

// NewLeaf builds a node without children.
func NewLeaf[T any](val T) *Node[T] {
	return NewNode[T](val, nil, nil)
}

func depth[T any](node *Node[T]) int {
	d := 0
	for node.Parent != nil {
		node = node.Parent
		d++
	}
	return d
}

// LowestCommonAncestor uses the parent pointers to make a subtree search
// unnecessary. Measure each node's depth, lift the deeper node until both are
// at the same depth, then climb both one step at a time until they meet. That
// meeting node is the lowest node that is an ancestor of (or equal to) both.
// If the nodes belong to different trees the climbs run off the top together
// and nil is returned.
//
// Time Complexity: O(h)
// Space Complexity: O(1)
func LowestCommonAncestor[T any](a, b *Node[T]) *Node[T] {
	depthA := depth(a)
	depthB := depth(b)
	for depthA > depthB {
		a = a.Parent
		depthA--
	}
	for depthB > depthA {
		b = b.Parent
		depthB--
	}

	for a != b {
		a = a.Parent
		b = b.Parent
		if a == nil || b == nil {
			return nil
		}
	}
	return a
}

// --- Test Suite ---

var failures int
var testNumber int

func check(number int, ok bool, description string) {
	status := "PASS"
	if !ok {
		status = "FAIL"
		failures++
	}
	fmt.Printf("Test %d: %s | %s\n", number, status, description)
}

func checkLca(a, b, expected *Node[int]) {
	testNumber++
	result := LowestCommonAncestor(a, b)
	got := "nil"
	if result != nil {
		got = fmt.Sprint(result.Val)
	}
	check(testNumber, result == expected,
		fmt.Sprintf("LCA(%d, %d) | Expected: %d, Got: %s", a.Val, b.Val, expected.Val, got))
}

func main() {
	//         3
	//       /   \
	//      5     1
	//     / \   / \
	//    6   2 0   8
	//       / \
	//      7   4
	n7 := NewLeaf(7)
	n4 := NewLeaf(4)
	n6 := NewLeaf(6)
	n2 := NewNode(2, n7, n4)
	n5 := NewNode(5, n6, n2)
	n0 := NewLeaf(0)
	n8 := NewLeaf(8)
	n1 := NewNode(1, n0, n8)
	n3 := NewNode(3, n5, n1)

	checkLca(n5, n1, n3) // different subtrees -> root
	checkLca(n5, n4, n5) // one node is the ancestor of the other
	checkLca(n6, n4, n5)
	checkLca(n7, n4, n2) // siblings -> their parent
	checkLca(n6, n6, n6) // a node is its own descendant
	checkLca(n0, n8, n1)
	checkLca(n7, n8, n3)

	testNumber++
	otherTreeNode := NewLeaf(100)
	result := LowestCommonAncestor(n6, otherTreeNode)
	got := "nil"
	if result != nil {
		got = fmt.Sprint(result.Val)
	}
	check(testNumber, result == nil, fmt.Sprintf("Nodes in different trees | Expected: nil, Got: %s", got))

	if failures > 0 {
		os.Exit(1)
	}
}
