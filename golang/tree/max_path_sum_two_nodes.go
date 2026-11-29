//go:build ignore

// This problem was asked by Google.
//
// Given a binary tree of integers, find the maximum path sum between two
// nodes. The path must go through at least one node, and does not need to
// go through the root.

package main

import (
	"fmt"
	"math"
	"os"
)

// Node is a binary tree node holding an int32 value (as Java's int).
type Node struct {
	val   int32
	left  *Node
	right *Node
}

// NewNode creates a leaf node.
func NewNode(val int32) *Node { return &Node{val: val} }

// NewNodeWithChildren creates a node with the given children (either may be nil).
func NewNodeWithChildren(val int32, left, right *Node) *Node {
	return &Node{val: val, left: left, right: right}
}

// MaxPathSum: post-order: for each node, compute the best sum obtainable by continuing a path downward from it
// through at most one child (needed by its parent to extend a path further up). While computing that, also
// check the best path that bends at this node, using both children -- that candidate can't be extended
// further by the parent, but it's a valid standalone path and a candidate for the global answer.
// Negative-sum branches are clipped to 0 so a path can simply skip a child subtree that would only hurt it.
//
// Sums are kept in int64. An empty tree has no path at all: the Python version returns -infinity, and here
// the sentinel math.MinInt64 is returned instead.
//
// Time Complexity: O(n)
// Space Complexity: O(h), recursion depth
func MaxPathSum(root *Node) int64 {
	best := int64(math.MinInt64)
	downward(root, &best)
	return best
}

func downward(node *Node, best *int64) int64 {
	if node == nil {
		return 0
	}

	leftGain := max(downward(node.left, best), 0)
	rightGain := max(downward(node.right, best), 0)

	*best = max(*best, int64(node.val)+leftGain+rightGain)

	return int64(node.val) + max(leftGain, rightGain)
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
	// Single node.
	result1 := MaxPathSum(NewNode(5))
	check(1, result1 == 5, fmt.Sprintf("Single node | Expected: 5, Got: %d", result1))

	//    1
	//   / \
	//  2   3
	// Best path: 2 -> 1 -> 3 = 6 (goes through the root).
	throughRoot := NewNodeWithChildren(1, NewNode(2), NewNode(3))
	result2 := MaxPathSum(throughRoot)
	check(2, result2 == 6, fmt.Sprintf("Path through root | Expected: 6, Got: %d", result2))

	//      -10
	//      /  \
	//     9    20
	//         /  \
	//        15   7
	// Best path: 15 -> 20 -> 7 = 42, doesn't touch the root at all.
	notThroughRoot := NewNodeWithChildren(-10, NewNode(9), NewNodeWithChildren(20, NewNode(15), NewNode(7)))
	result3 := MaxPathSum(notThroughRoot)
	check(3, result3 == 42, fmt.Sprintf("Best path skips the root | Expected: 42, Got: %d", result3))

	// All-negative tree: the best "path" is just the single least negative node (a path must include at least
	// one node).
	allNegative := NewNodeWithChildren(-3, NewNode(-5), NewNode(-1))
	result4 := MaxPathSum(allNegative)
	check(4, result4 == -1, fmt.Sprintf("All-negative tree | Expected: -1, Got: %d", result4))

	// Linear chain (no branching) -- the whole chain is the best path.
	chain := NewNodeWithChildren(1, NewNodeWithChildren(2, NewNode(3), nil), nil)
	result5 := MaxPathSum(chain)
	check(5, result5 == 6, fmt.Sprintf("Linear chain | Expected: 6, Got: %d", result5))

	// Extra (Java): an empty tree has no path, so the sentinel comes back.
	check(6, MaxPathSum(nil) == math.MinInt64,
		"Empty tree returns the math.MinInt64 sentinel (Python: -infinity)")

	// Extra (Java): sums beyond the int range do not overflow because they are kept in int64.
	huge := NewNodeWithChildren(math.MaxInt32, NewNode(math.MaxInt32), NewNode(math.MaxInt32))
	expected := int64(3) * math.MaxInt32
	result7 := MaxPathSum(huge)
	check(7, result7 == expected, fmt.Sprintf("Values near MaxInt32 | Expected: %d, Got: %d", expected, result7))

	if failures > 0 {
		os.Exit(1)
	}
}
