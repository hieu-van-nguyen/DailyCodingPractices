//go:build ignore

// This question was asked by BufferBox.
//
// Given a binary tree where all nodes are either 0 or 1, prune the tree so
// that subtrees containing all 0s are removed.
//
// For example, given the following tree:
//
//	   0
//	  / \
//	 1   0
//	    / \
//	   1   0
//	  / \
//	 0   0
//
// should be pruned to:
//
//	   0
//	  / \
//	 1   0
//	    /
//	   1
//
// We do not remove the tree at the root or its left child because it still
// has a 1 as a descendant.

package main

import (
	"fmt"
	"os"
)

// Node is a binary tree node holding 0 or 1.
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

// Prune works post-order: prune both children first, then a node is removable
// exactly when it is a 0 and nothing survived beneath it. Returns the (possibly
// nil) new root; a tree that is entirely 0s prunes to nil. Mutates the tree in
// place.
//
// Time Complexity: O(n)
// Space Complexity: O(h) recursion depth
func Prune(root *Node) *Node {
	if root == nil {
		return nil
	}

	root.Left = Prune(root.Left)
	root.Right = Prune(root.Right)

	if root.Val == 0 && root.Left == nil && root.Right == nil {
		return nil
	}
	return root
}

// ToTuple returns a snapshot string "(val,left,right)" with "-" for a missing
// child, for easy comparison (Python's nested tuple).
func ToTuple(node *Node) string {
	if node == nil {
		return "-"
	}
	return fmt.Sprintf("(%d,%s,%s)", node.Val, ToTuple(node.Left), ToTuple(node.Right))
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
	//     0
	//    / \
	//   1   0
	//      / \
	//     1   0
	//    / \
	//   0   0
	tree := NewNodeWithChildren(0, NewNode(1),
		NewNodeWithChildren(0, NewNodeWithChildren(1, NewNode(0), NewNode(0)), NewNode(0)))
	expected := "(0,(1,-,-),(0,(1,-,-),-))"
	result := ToTuple(Prune(tree))
	check(1, result == expected, "prompt example | Expected: "+expected+", Got: "+result)

	pruned := Prune(NewNodeWithChildren(0, NewNode(0), NewNodeWithChildren(0, NewNode(0), nil)))
	check(2, pruned == nil, "all zeros prunes to nothing | Expected: null, Got: "+ToTuple(pruned))

	result = ToTuple(Prune(NewNodeWithChildren(1, NewNode(1), NewNode(1))))
	check(3, result == "(1,(1,-,-),(1,-,-))", "all ones is untouched | Got: "+result)

	pruned = Prune(nil)
	check(4, pruned == nil, "empty tree | Expected: null, Got: "+ToTuple(pruned))

	// A 0 with a deep 1 beneath it must be kept all the way down.
	chain := NewNodeWithChildren(0, NewNodeWithChildren(0, NewNodeWithChildren(0, NewNode(1), nil), nil), nil)
	result = ToTuple(Prune(chain))
	expected = "(0,(0,(0,(1,-,-),-),-),-)"
	check(5, result == expected, "zeros on the path to a deep 1 are kept | Got: "+result)

	// Only the 0-leaf is removed; the root 1 stays.
	result = ToTuple(Prune(NewNodeWithChildren(1, NewNode(0), nil)))
	check(6, result == "(1,-,-)", "a 1-root loses its 0-leaf | Got: "+result)

	// A single 0 node is itself an all-zero tree.
	check(7, Prune(NewNode(0)) == nil, "single 0 node prunes to null")

	// Extra: 100000-deep chains (Go's growable stacks make the recursion safe).
	var deepAllZero *Node
	deepWithOne := NewNode(1)
	for i := 0; i < 100_000; i++ {
		deepAllZero = NewNodeWithChildren(0, deepAllZero, nil)
		deepWithOne = NewNodeWithChildren(0, nil, deepWithOne)
	}
	keptRoot := Prune(deepWithOne)
	depth := 0
	for node := keptRoot; node != nil; node = node.Right {
		depth++
	}
	deepOk := Prune(deepAllZero) == nil && depth == 100_001
	check(8, deepOk, "100000-deep chains: all zeros vanishes, the chain leading to a 1 is kept intact")

	if failures > 0 {
		os.Exit(1)
	}
}
