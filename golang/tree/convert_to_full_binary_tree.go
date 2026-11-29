//go:build ignore

// This problem was asked by Yahoo.
//
// Recall that a full binary tree is one in which each node is either a leaf
// node, or has two children. Given a binary tree, convert it to a full one
// by removing nodes with only one child.
//
// For example, given the following tree:
//
//	         0
//	      /     \
//	    1         2
//	  /            \
//	3                 4
//	  \             /   \
//	    5          6     7
//
// You should convert it to:
//
//	     0
//	  /     \
//	5         4
//	        /   \
//	       6     7

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// Node is a binary tree node.
type Node struct {
	Val   int
	Left  *Node
	Right *Node
}

// NewNode creates a leaf node.
func NewNode(val int) *Node {
	return &Node{Val: val}
}

// NewNodeWith creates a node with the given children (either may be nil).
func NewNodeWith(val int, left, right *Node) *Node {
	return &Node{Val: val, Left: left, Right: right}
}

// MakeFull converts the tree to a full one, in post-order. A node with two children stays, with both
// subtrees converted. A node with exactly one child is removed: it is replaced by its converted child
// subtree (which may itself have been replaced). A leaf stays as it is. The tree is edited in place by
// re-linking, and the root of the converted tree is returned, which is a different node when the original
// root had a single child (a chain of single children collapses to the leaf at its end). An empty tree
// stays empty.
//
// Time Complexity: O(n)
// Space Complexity: O(h) for the recursion
func MakeFull(root *Node) *Node {
	if root == nil {
		return nil
	}
	if root.Left != nil && root.Right != nil {
		root.Left = MakeFull(root.Left)
		root.Right = MakeFull(root.Right)
		return root
	}
	if root.Left != nil {
		return MakeFull(root.Left)
	}
	if root.Right != nil {
		return MakeFull(root.Right)
	}
	return root
}

// IsFull reports whether every node is a leaf or has two children.
func IsFull(root *Node) bool {
	if root == nil {
		return true
	}
	if (root.Left == nil) != (root.Right == nil) {
		return false
	}
	return IsFull(root.Left) && IsFull(root.Right)
}

// ToTuple renders the tree as nested (val, left, right) tuples, None for an empty child.
func ToTuple(node *Node) string {
	if node == nil {
		return "None"
	}
	return fmt.Sprintf("(%d, %s, %s)", node.Val, ToTuple(node.Left), ToTuple(node.Right))
}

// PreorderOfKeptNodes is the independent oracle input: values of nodes with 0 or 2 children, in preorder,
// from the ORIGINAL tree.
func PreorderOfKeptNodes(node *Node) []int {
	result := []int{}
	collectKept(node, &result)
	return result
}

func collectKept(node *Node, out *[]int) {
	if node == nil {
		return
	}
	if (node.Left == nil) == (node.Right == nil) {
		*out = append(*out, node.Val)
	}
	collectKept(node.Left, out)
	collectKept(node.Right, out)
}

// Preorder returns the values of the tree in preorder.
func Preorder(node *Node) []int {
	result := []int{}
	collectPreorder(node, &result)
	return result
}

func collectPreorder(node *Node, out *[]int) {
	if node == nil {
		return
	}
	*out = append(*out, node.Val)
	collectPreorder(node.Left, out)
	collectPreorder(node.Right, out)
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

var nextLabel int

func randomTree(rng *rand.Rand, depth int) *Node {
	if depth == 0 || rng.Float64() < 0.25 {
		return nil
	}
	label := nextLabel
	nextLabel++
	left := randomTree(rng, depth-1)
	right := randomTree(rng, depth-1)
	return NewNodeWith(label, left, right)
}

func main() {
	tree := NewNodeWith(0, NewNodeWith(1, NewNodeWith(3, nil, NewNode(5)), nil),
		NewNodeWith(2, nil, NewNodeWith(4, NewNode(6), NewNode(7))))
	result := ToTuple(MakeFull(tree))
	expected := "(0, (5, None, None), (4, (6, None, None), (7, None, None)))"
	check(1, result == expected, "prompt example | Expected: "+expected+", Got: "+result)

	check(2, MakeFull(nil) == nil, "empty tree")
	check(3, ToTuple(MakeFull(NewNode(1))) == "(1, None, None)", "single node stays")

	result = ToTuple(MakeFull(NewNodeWith(1, NewNodeWith(2, nil, NewNode(3)), nil)))
	check(4, result == "(3, None, None)",
		"a chain of single children collapses to its leaf, so the root changes | Got: "+result)

	full := NewNodeWith(1, NewNodeWith(2, NewNode(4), NewNode(5)), NewNode(3))
	snapshot := ToTuple(full)
	check(5, ToTuple(MakeFull(full)) == snapshot, "a tree that is already full is unchanged")

	// A one-child node in the middle of a deeper tree: 1 -> (2 -> 3 only-right) and 4.
	tree = NewNodeWith(1, NewNodeWith(2, nil, NewNodeWith(3, NewNode(5), NewNode(6))), NewNode(4))
	result = ToTuple(MakeFull(tree))
	expected = "(1, (3, (5, None, None), (6, None, None)), (4, None, None))"
	check(6, result == expected, "a single-child node deep inside is spliced out | Got: "+result)

	rng := rand.New(rand.NewSource(73))
	bad := 0
	for round := 0; round < 400; round++ {
		original := randomTree(rng, 6)
		expectedValues := PreorderOfKeptNodes(original)
		converted := MakeFull(original)
		if !IsFull(converted) || !slices.Equal(Preorder(converted), expectedValues) {
			bad++
		}
	}
	check(7, bad == 0, fmt.Sprintf("400 seeded random trees: the result is full and holds exactly the 0- and 2-child nodes "+
		"in their original preorder | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
