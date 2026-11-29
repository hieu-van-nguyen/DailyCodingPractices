//go:build ignore

// This problem was asked by Google.
//
// Given two non-empty binary trees s and t, check whether tree t has
// exactly the same structure and node values with a subtree of s. A
// subtree of s is a tree consists of a node in s and all of this node's
// descendants. The tree s could also be considered as a subtree of itself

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

// SameTree is true if the two trees have the same shape and values all the way down (two empty trees are the same).
func SameTree(a, b *Node) bool {
	if a == nil || b == nil {
		return a == b
	}
	return a.val == b.val && SameTree(a.left, b.left) && SameTree(a.right, b.right)
}

// IsSubtree: for every node of s, test whether the tree rooted there is identical to t (same shape and values, all
// the way down to the leaves -- a node with extra descendants in s does not match). s itself counts.
//
// Time Complexity: O(n * m), where n and m are the sizes of s and t
// Space Complexity: O(h) recursion depth
func IsSubtree(s, t *Node) bool {
	if s == nil {
		return false
	}
	return SameTree(s, t) || IsSubtree(s.left, t) || IsSubtree(s.right, t)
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
	s := NewNode(3, NewNode(4, NewNode(1, nil, nil), NewNode(2, nil, nil)), NewNode(5, nil, nil))

	names := []string{"exact subtree", "subtree missing a child", "s is a subtree of itself", "leaf subtree",
		"absent value", "same values, different structure", "extra descendants in s", "duplicate values"}
	trees := []*Node{
		s, s, s, s, s,
		NewNode(1, nil, NewNode(2, nil, NewNode(3, nil, nil))),
		NewNode(3, NewNode(4, NewNode(1, nil, nil), NewNode(2, NewNode(0, nil, nil), nil)), NewNode(5, nil, nil)),
		NewNode(1, NewNode(1, NewNode(1, nil, nil), nil), nil),
	}
	targets := []*Node{
		NewNode(4, NewNode(1, nil, nil), NewNode(2, nil, nil)),
		NewNode(4, NewNode(1, nil, nil), nil),
		s,
		NewNode(5, nil, nil),
		NewNode(9, nil, nil),
		NewNode(1, nil, NewNode(2, NewNode(3, nil, nil), nil)),
		NewNode(4, NewNode(1, nil, nil), NewNode(2, nil, nil)),
		NewNode(1, NewNode(1, nil, nil), nil),
	}
	expected := []bool{true, false, true, true, false, false, false, true}

	for i := range names {
		result := IsSubtree(trees[i], targets[i])
		check(i+1, result == expected[i], fmt.Sprintf("%s | Expected: %v, Got: %v", names[i], expected[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
