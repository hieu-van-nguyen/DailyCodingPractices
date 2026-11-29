//go:build ignore

// This problem was asked by LinkedIn.
//
// Determine whether a tree is a valid binary search tree.
//
// A binary search tree is a tree with two children, left and right, and
// satisfies the constraint that the key in the left child must be less
// than or equal to the root and the key in the right child must be
// greater than or equal to the root.

package main

import (
	"fmt"
	"math"
	"os"
)

// Node is a binary tree node (values are 32-bit, as in the Java int).
type Node struct {
	val   int32
	left  *Node
	right *Node
}

// NewNode creates a node with the given children (either may be nil).
func NewNode(val int32, left, right *Node) *Node {
	return &Node{val: val, left: left, right: right}
}

// IsValidBst carries a (lower, upper) bound down from the root, not just a check against the immediate parent -- a
// node must respect every ancestor's constraint, not only its direct parent's. Each step down narrows the bound:
// going left tightens the upper bound to the current value, going right tightens the lower bound. The bounds
// start at math.MinInt64 / math.MaxInt64 (Python used -inf / inf), which every int32 value satisfies.
//
// Time Complexity: O(n)
// Space Complexity: O(h), recursion depth
func IsValidBst(root *Node) bool {
	return IsValidBstBounded(root, math.MinInt64, math.MaxInt64)
}

// IsValidBstBounded checks that every value in root's tree lies within [lower, upper] and the BST rule holds.
func IsValidBstBounded(root *Node, lower, upper int64) bool {
	if root == nil {
		return true
	}

	val := int64(root.val)
	if !(lower <= val && val <= upper) {
		return false
	}

	return IsValidBstBounded(root.left, lower, val) && IsValidBstBounded(root.right, val, upper)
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
	//   5
	//  / \
	// 3   8
	valid := NewNode(5, NewNode(3, nil, nil), NewNode(8, nil, nil))
	result1 := IsValidBst(valid)
	check(1, result1, fmt.Sprintf("Valid small BST | Expected: true, Got: %v", result1))

	//   5
	//  / \
	// 8   3   <- direct children swapped relative to the root
	invalidDirect := NewNode(5, NewNode(8, nil, nil), NewNode(3, nil, nil))
	result2 := IsValidBst(invalidDirect)
	check(2, !result2, fmt.Sprintf("Direct child violation | Expected: false, Got: %v", result2))

	// Ancestor-bound violation that a parent-only check would miss:
	//      10
	//     /
	//    5
	//     \
	//      15     <- 15 > 5 passes a check against its immediate parent,
	//                but 15 sits in 10's LEFT subtree, where every value
	//                must be <= 10. A BST checker that only compares each
	//                node to its direct parent would wrongly call this
	//                valid.
	grandparentViolation := NewNode(10, NewNode(5, nil, NewNode(15, nil, nil)), nil)
	result3 := IsValidBst(grandparentViolation)
	check(3, !result3, fmt.Sprintf("15 violates ancestor 10 despite passing parent 5 | Expected: false, Got: %v", result3))

	// Equal values allowed on both sides, per this prompt's <= / >= rule.
	equalValues := NewNode(5, NewNode(5, nil, nil), NewNode(5, nil, nil))
	result4 := IsValidBst(equalValues)
	check(4, result4, fmt.Sprintf("Equal values allowed | Expected: true, Got: %v", result4))

	// Single node and empty tree.
	check(5, IsValidBst(NewNode(1, nil, nil)), "Single node | Expected: true")
	check(6, IsValidBst(nil), "Empty tree | Expected: true")

	extremes := NewNode(0, NewNode(math.MinInt32, nil, nil), NewNode(math.MaxInt32, nil, nil))
	extremesBad := NewNode(math.MinInt32, nil, NewNode(math.MinInt32, NewNode(0, nil, nil), nil))
	check(7, IsValidBst(extremes) && !IsValidBst(extremesBad),
		"extreme int values stay within the initial bounds | Expected: true then false")

	if failures > 0 {
		os.Exit(1)
	}
}
