//go:build ignore

// This problem was asked by Dropbox.
//
// Given the root to a binary search tree, find the second largest node in
// the tree.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// Node is a binary search tree node.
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

// SecondLargest finds the second largest value. The largest node is found by
// walking right until there are no more right children. The second largest is
// then either that node's parent (if the largest node has no left subtree,
// since then its parent is the next value down) or the maximum of the largest
// node's left subtree (if it has one, since everything in that subtree is
// smaller than the largest but the subtree's own max is the next-highest
// overall).
//
// Returns ok=false when the tree has fewer than two nodes.
//
// Time Complexity: O(h), where h is the tree height
// Space Complexity: O(1)
func SecondLargest(root *Node) (val int, ok bool) {
	if root == nil || (root.Left == nil && root.Right == nil) {
		return 0, false // fewer than two nodes in the tree
	}

	node := root
	var parent *Node
	for node.Right != nil {
		parent = node
		node = node.Right
	}

	if node.Left != nil {
		node = node.Left
		for node.Right != nil {
			node = node.Right
		}
		return node.Val, true
	}

	return parent.Val, true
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

func insert(root *Node, val int) *Node {
	if root == nil {
		return NewNode(val)
	}
	node := root
	for {
		if val < node.Val {
			if node.Left == nil {
				node.Left = NewNode(val)
				break
			}
			node = node.Left
		} else {
			if node.Right == nil {
				node.Right = NewNode(val)
				break
			}
			node = node.Right
		}
	}
	return root
}

func randomValues(rng *rand.Rand) []int {
	n := rng.Intn(12)
	values := []int{}
	for i := 0; i < n; i++ {
		values = append(values, rng.Intn(40)-20)
	}
	return values
}

// optString formats an optional value the way Java prints an Integer (null when absent).
func optString(val int, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprint(val)
}

func main() {
	//        5
	//       / \
	//      3   8
	//     / \   \
	//    2   4   9
	root := NewNodeWithChildren(5, NewNodeWithChildren(3, NewNode(2), NewNode(4)),
		NewNodeWithChildren(8, nil, NewNode(9)))

	//     5
	//      \
	//       8
	//      /
	//     6
	rightHeavyWithLeftChild := NewNodeWithChildren(5, nil, NewNodeWithChildren(8, NewNode(6), nil))

	trees := []*Node{
		root,                                    // largest is 9, its parent is 8
		rightHeavyWithLeftChild,                 // largest is 8, its left subtree max is 6
		NewNodeWithChildren(1, NewNode(0), nil), // simple 2-node tree
		NewNode(1),                              // single node, no second largest
		nil,                                     // empty tree
	}
	type optInt struct {
		val int
		ok  bool
	}
	expected := []optInt{{8, true}, {6, true}, {0, true}, {0, false}, {0, false}}

	number := 0
	for i, tree := range trees {
		number++
		val, ok := SecondLargest(tree)
		check(number, val == expected[i].val && ok == expected[i].ok,
			"Expected: "+optString(expected[i].val, expected[i].ok)+", Got: "+optString(val, ok))
	}

	// Extra: seeded random BSTs (distinct values) against the sorted list.
	number++
	rng := rand.New(rand.NewSource(77))
	bad := 0
	for round := 0; round < 500; round++ {
		// Distinct values, keeping first-seen order (Java LinkedHashSet).
		values := []int{}
		for _, v := range randomValues(rng) {
			if !slices.Contains(values, v) {
				values = append(values, v)
			}
		}
		var tree *Node
		for _, v := range values {
			tree = insert(tree, v)
		}
		slices.Sort(values)
		wantOk := len(values) >= 2
		want := 0
		if wantOk {
			want = values[len(values)-2]
		}
		got, gotOk := SecondLargest(tree)
		if want != got || wantOk != gotOk {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("500 seeded random BSTs match the second-largest of the sorted values | Bad: %d", bad))

	// Extra: a 100000-deep right chain (iterative, no recursion).
	number++
	chain := NewNode(0)
	tail := chain
	for i := 1; i < 100_000; i++ {
		tail.Right = NewNode(i)
		tail = tail.Right
	}
	chainResult, chainOk := SecondLargest(chain)
	check(number, chainOk && chainResult == 99_998, "100000-deep right chain | Got: "+optString(chainResult, chainOk))

	if failures > 0 {
		os.Exit(1)
	}
}
