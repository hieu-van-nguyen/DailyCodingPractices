//go:build ignore

// This problem was asked by Palantir.
//
// Typically, an implementation of in-order traversal of a binary tree has
// O(h) space complexity, where h is the height of the tree. Write a program
// to compute the in-order traversal of a binary tree using O(1) space

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// Node is a binary tree node; the pointers are mutable because the Morris
// traversal threads them temporarily.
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

// InorderConstantSpace is the Morris traversal. Instead of a stack, temporarily
// thread the tree: for a node with a left subtree, find the rightmost node of
// that subtree (its in-order predecessor) and point its empty right pointer
// back at the node. Reaching the node a second time through that thread shows
// the left subtree is finished, so visit the node, remove the thread, and move
// right. A node without a left child is visited immediately.
//
// Every thread is removed again before the traversal ends, so the tree is
// returned exactly as it was (this is why the function collects a slice
// instead of being an iterator: abandoning an iterator half way would leave
// threads in the tree).
//
// Time Complexity: O(n) (each edge is walked at most about twice)
// Space Complexity: O(1) extra, apart from the output slice
func InorderConstantSpace[T any](root *Node[T]) []T {
	values := []T{}
	node := root
	for node != nil {
		if node.Left == nil {
			values = append(values, node.Val)
			node = node.Right
			continue
		}

		predecessor := node.Left
		for predecessor.Right != nil && predecessor.Right != node {
			predecessor = predecessor.Right
		}

		if predecessor.Right == nil {
			predecessor.Right = node // create the thread, then go left
			node = node.Left
		} else {
			predecessor.Right = nil // left side done: remove the thread
			values = append(values, node.Val)
			node = node.Right
		}
	}
	return values
}

// InorderRecursive is an independent oracle: the ordinary O(h)-space recursion.
func InorderRecursive[T any](node *Node[T]) []T {
	values := []T{}
	collect(node, &values)
	return values
}

func collect[T any](node *Node[T], out *[]T) {
	if node == nil {
		return
	}
	collect(node.Left, out)
	*out = append(*out, node.Val)
	collect(node.Right, out)
}

// Snapshot records every node's identity with the identities of its children,
// to prove the tree is unchanged.
func Snapshot[T any](root *Node[T]) map[*Node[T]][2]*Node[T] {
	state := map[*Node[T]][2]*Node[T]{}
	stack := []*Node[T]{}
	if root != nil {
		stack = append(stack, root)
	}
	for len(stack) > 0 {
		node := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		state[node] = [2]*Node[T]{node.Left, node.Right}
		if node.Left != nil {
			stack = append(stack, node.Left)
		}
		if node.Right != nil {
			stack = append(stack, node.Right)
		}
	}
	return state
}

// SameSnapshot is true if both snapshots hold the same nodes with the same
// child identities.
func SameSnapshot[T any](a, b map[*Node[T]][2]*Node[T]) bool {
	if len(a) != len(b) {
		return false
	}
	for key, value := range a {
		other, found := b[key]
		if !found || other[0] != value[0] || other[1] != value[1] {
			return false
		}
	}
	return true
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

var nextLabel = 0

func randomTree(rng *rand.Rand, depth int) *Node[int] {
	if depth == 0 || rng.Float64() < 0.25 {
		return nil
	}
	label := nextLabel
	nextLabel++
	left := randomTree(rng, depth-1)
	right := randomTree(rng, depth-1)
	return NewNode(label, left, right)
}

func main() {
	//        4
	//       / \
	//      2   6
	//     / \ / \
	//    1  3 5  7
	tree := NewNode(4, NewNode(2, NewLeaf(1), NewLeaf(3)),
		NewNode(6, NewLeaf(5), NewLeaf(7)))
	result := InorderConstantSpace(tree)
	check(1, slices.Equal(result, []int{1, 2, 3, 4, 5, 6, 7}), fmt.Sprintf("balanced tree | Got: %v", result))

	check(2, len(InorderConstantSpace[int](nil)) == 0, "empty tree")
	check(3, slices.Equal(InorderConstantSpace(NewLeaf(9)), []int{9}), "single node")

	before := Snapshot(tree)
	InorderConstantSpace(tree)
	check(4, SameSnapshot(Snapshot(tree), before), "the tree's pointers are exactly as before (all threads removed)")

	// Not a BST: in-order is simply left, node, right.
	odd := NewNode("root", NewNode("L", nil, NewLeaf("LR")), NewNode("R", NewLeaf("RL"), nil))
	oddResult := InorderConstantSpace(odd)
	check(5, slices.Equal(oddResult, []string{"L", "LR", "root", "RL", "R"}),
		fmt.Sprintf("arbitrary values, not a search tree | Got: %v", oddResult))

	var chain *Node[int]
	for value := 0; value < 100000; value++ {
		chain = NewNode(value, chain, nil) // a left-leaning chain 100000 deep
	}
	chainResult := InorderConstantSpace(chain)
	ok := len(chainResult) == 100000
	for i := 0; ok && i < len(chainResult); i++ {
		ok = chainResult[i] == i
	}
	check(6, ok, "100000-deep chain, which would overflow a recursive traversal")

	rng := rand.New(rand.NewSource(43))
	bad := 0
	for round := 0; round < 300; round++ {
		root := randomTree(rng, 6)
		state := Snapshot(root)
		if !slices.Equal(InorderConstantSpace(root), InorderRecursive(root)) || !SameSnapshot(Snapshot(root), state) {
			bad++
		}
	}
	check(7, bad == 0, fmt.Sprintf("300 seeded random trees: same order as the recursion, structure untouched | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
