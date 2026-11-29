//go:build ignore

// This problem was asked by Apple.
//
// Given a tree, find the largest tree/subtree that is a BST.
//
// Given a tree, return the size of the largest tree/subtree that is a BST.
//
// (Using the same BST definition as p89: the left subtree's values are all
// <= the root, and the right subtree's values are all >= the root.)

package main

import (
	"fmt"
	"math"
	"os"
)

// Node is an immutable binary tree node.
type Node struct {
	Val   int
	Left  *Node
	Right *Node
}

// NewNode builds a node with the given children (either may be nil).
func NewNode(val int, left, right *Node) *Node {
	return &Node{Val: val, Left: left, Right: right}
}

// NewLeaf builds a node without children.
func NewLeaf(val int) *Node {
	return NewNode(val, nil, nil)
}

// info is a per-subtree summary: validity, size and value range (min/max are
// +/- infinity for an empty subtree).
type info struct {
	isBst bool
	size  int
	min   int64
	max   int64
}

// LargestBstSubtree works post-order: for each node, first learn whether its
// left and right subtrees are themselves valid BSTs (and their size/min/max),
// then decide whether the current node extends that into a larger valid BST or
// whether the subtree is broken. Each subtree reports (isBst, size, min, max)
// so each parent can check the <=/>= constraint against its children's min/max
// without re-walking the subtree. An empty subtree reports
// (true, 0, +infinity, -infinity), played here by math.MaxInt64 /
// math.MinInt64 (every int value lies strictly between them).
//
// Whenever a subtree turns out not to be a BST, its reported size is
// irrelevant to the parent (the parent can never be a BST either), but the
// running best size found so far has already recorded it.
//
// Time Complexity: O(n)
// Space Complexity: O(h), recursion depth
func LargestBstSubtree(root *Node) int {
	best := 0
	helper(root, &best)
	return best
}

func helper(node *Node, best *int) info {
	if node == nil {
		return info{true, 0, math.MaxInt64, math.MinInt64}
	}

	left := helper(node.Left, best)
	right := helper(node.Right, best)

	val := int64(node.Val)
	if left.isBst && right.isBst && left.max <= val && val <= right.min {
		size := left.size + right.size + 1
		*best = max(*best, size)
		return info{true, size, min(left.min, val), max(right.max, val)}
	}

	return info{false, 0, math.MinInt64, math.MaxInt64}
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
	// Entire tree is a valid BST -> answer is the whole tree's size.
	wholeBst := NewNode(5, NewLeaf(3), NewLeaf(8))
	result1 := LargestBstSubtree(wholeBst)
	check(1, result1 == 3, fmt.Sprintf("Entire tree is a BST | Expected: 3, Got: %d", result1))

	//        10
	//       /  \
	//      5    15
	//     / \     \
	//    1   8     7   <- 7 breaks the BST property at the root (7 < 10
	//                     but sits in the right subtree), and also at 15
	//                     (7 < 15, fine) -- but the left subtree {5,1,8}
	//                     is itself a valid 3-node BST.
	leftSubtreeBst := NewNode(10,
		NewNode(5, NewLeaf(1), NewLeaf(8)),
		NewNode(15, nil, NewLeaf(7)))
	result2 := LargestBstSubtree(leftSubtreeBst)
	check(2, result2 == 3, fmt.Sprintf("Largest valid BST is the left subtree | Expected: 3, Got: %d", result2))

	// Single node.
	result3 := LargestBstSubtree(NewLeaf(42))
	check(3, result3 == 1, fmt.Sprintf("Single node | Expected: 1, Got: %d", result3))

	// Empty tree.
	result4 := LargestBstSubtree(nil)
	check(4, result4 == 0, fmt.Sprintf("Empty tree | Expected: 0, Got: %d", result4))

	// Equal values allowed (per the <=/>= rule) without breaking the BST.
	equalValues := NewNode(5, NewLeaf(5), NewLeaf(5))
	result5 := LargestBstSubtree(equalValues)
	check(5, result5 == 3, fmt.Sprintf("Equal values form a valid BST | Expected: 3, Got: %d", result5))

	if failures > 0 {
		os.Exit(1)
	}
}
