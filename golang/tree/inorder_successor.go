//go:build ignore

// This problem was asked by Amazon.
//
// Given a node in a binary search tree, return the next bigger element,
// also known as the inorder successor.
//
// For example, the inorder successor of 22 is 30.
//
//    10
//   /  \
//  5    30
//      /  \
//    22    35
//
// You can assume each node has a parent pointer.

package main

import (
	"errors"
	"fmt"
	"os"
)

// Node is a BST node with a parent pointer; NewNode sets the parent of each child it is given.
type Node struct {
	Val    int
	Left   *Node
	Right  *Node
	Parent *Node
}

// NewNode returns a node holding val with the given children (nil for none) and links their parents.
func NewNode(val int, left, right *Node) *Node {
	n := &Node{Val: val, Left: left, Right: right}
	if left != nil {
		left.Parent = n
	}
	if right != nil {
		right.Parent = n
	}
	return n
}

// InorderSuccessor has two cases, no traversal of the whole tree needed:
//  1. The node has a right subtree: the successor is that subtree's leftmost node (the smallest value larger
//     than the node).
//  2. Otherwise climb parent pointers until we move up from a left child; that parent is the first ancestor
//     larger than the node. If we run out of ancestors, the node is the maximum and has no successor (nil).
//
// A nil node returns an error.
//
// Time Complexity: O(h)
// Space Complexity: O(1)
func InorderSuccessor(node *Node) (*Node, error) {
	if node == nil {
		return nil, errors.New("node must not be nil")
	}
	if node.Right != nil {
		current := node.Right
		for current.Left != nil {
			current = current.Left
		}
		return current, nil
	}

	child := node
	parent := node.Parent
	for parent != nil && parent.Right == child {
		child = parent
		parent = parent.Parent
	}
	return parent, nil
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

func show(node *Node) string {
	if node == nil {
		return "null"
	}
	return fmt.Sprint(node.Val)
}

func main() {
	//    10
	//   /  \
	//  5    30
	//      /  \
	//    22    35
	n22 := NewNode(22, nil, nil)
	n35 := NewNode(35, nil, nil)
	n30 := NewNode(30, n22, n35)
	n5 := NewNode(5, nil, nil)
	n10 := NewNode(10, n5, n30)

	nodes := []*Node{n22, n5, n10, n30, n35}
	expecteds := []*Node{
		n30, // prompt example: no right child, parent is the successor
		n10, // left child -> its parent
		n22, // right subtree's leftmost node
		n35, // right subtree with no left spine
		nil, // maximum has no successor
	}
	number := 0
	for i := range nodes {
		number++
		result, _ := InorderSuccessor(nodes[i])
		check(number, result == expecteds[i], fmt.Sprintf("successor of %d | Expected: %s, Got: %s", nodes[i].Val,
			show(expecteds[i]), show(result)))
	}

	// Climb more than one level: 6 is a right child of 4, which is the
	// left child of 8, so the successor of 6 is 8.
	//      8
	//     /
	//    4
	//     \
	//      6
	n6 := NewNode(6, nil, nil)
	n4 := NewNode(4, nil, n6)
	n8 := NewNode(8, n4, nil)
	result, _ := InorderSuccessor(n6)
	check(6, result == n8, fmt.Sprintf("climbs past a right-child link to the grandparent | Expected: 8, Got: %s", show(result)))

	// Every node's successor must match the sorted order of the whole tree.
	sorted := []*Node{n5, n10, n22, n30, n35}
	ok := true
	for i := 0; i < len(sorted)-1; i++ {
		next, _ := InorderSuccessor(sorted[i])
		ok = ok && next == sorted[i+1]
	}
	check(7, ok, "chaining successors visits 5, 10, 22, 30, 35 in order")

	_, err := InorderSuccessor(nil)
	check(8, err != nil, "a nil node returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
