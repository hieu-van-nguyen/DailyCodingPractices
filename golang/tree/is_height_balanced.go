//go:build ignore

// This problem was asked by PayPal.
//
// Given a binary tree, determine whether or not it is height-balanced. A
// height-balanced binary tree can be defined as one in which the heights of
// the two subtrees of any node never differ by more than one.

package main

import (
	"fmt"
	"math/rand"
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

type frame struct {
	node         *Node
	childrenDone bool
}

// IsBalanced does one post-order pass that computes every node's height from
// its children's heights and checks the balance rule on the way, instead of
// recomputing heights at every node (which would cost O(n^2) on a long chain).
// The first node whose subtrees differ in height by more than one ends the
// search with false. The traversal uses an explicit stack, so a very deep tree
// cannot overflow the call stack. An empty tree (nil) has height 0 and is
// balanced.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func IsBalanced(root *Node) bool {
	heights := map[*Node]int{} // node -> height, filled children-first
	stack := []frame{{root, false}}
	for len(stack) > 0 {
		fr := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		node := fr.node
		if node == nil {
			continue
		}
		if !fr.childrenDone {
			stack = append(stack, frame{node, true})
			stack = append(stack, frame{node.Right, false})
			stack = append(stack, frame{node.Left, false})
		} else {
			left := heightOf(heights, node.Left)
			right := heightOf(heights, node.Right)
			if abs(left-right) > 1 {
				return false
			}
			heights[node] = 1 + max(left, right)
		}
	}
	return true
}

func heightOf(heights map[*Node]int, child *Node) int {
	if child != nil {
		return heights[child]
	}
	return 0
}

func abs(x int) int {
	if x < 0 {
		return -x
	}
	return x
}

// IsBalancedNaive is an independent oracle: the textbook recursion that
// recomputes heights at every node.
func IsBalancedNaive(node *Node) bool {
	if node == nil {
		return true
	}
	return abs(height(node.Left)-height(node.Right)) <= 1 &&
		IsBalancedNaive(node.Left) && IsBalancedNaive(node.Right)
}

func height(n *Node) int {
	if n == nil {
		return 0
	}
	return 1 + max(height(n.Left), height(n.Right))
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

func randomTree(rng *rand.Rand, depth int) *Node {
	if depth == 0 || rng.Float64() < 0.2 {
		return nil
	}
	left := randomTree(rng, depth-1)
	right := randomTree(rng, depth-1)
	return NewNode(0, left, right)
}

func main() {
	check(1, IsBalanced(nil), "empty tree | Expected: true")
	check(2, IsBalanced(NewLeaf(1)), "single node | Expected: true")
	check(3, IsBalanced(NewNode(1, NewLeaf(2), nil)), "a child on one side only: heights 1 and 0 | Expected: true")
	check(4, !IsBalanced(NewNode(1, NewNode(2, NewLeaf(3), nil), nil)),
		"a chain of three: heights 2 and 0 | Expected: false")
	check(5, IsBalanced(NewNode(1, NewNode(2, NewLeaf(4), NewLeaf(5)), NewNode(3, NewLeaf(6), NewLeaf(7)))),
		"perfect tree | Expected: true")

	// The root's two subtrees both have height 3, but the left one is itself unbalanced:
	// node 2 has a chain of height 2 on the left and nothing on the right.
	unbalancedInside := NewNode(1, NewNode(2, NewNode(4, NewLeaf(8), nil), nil),
		NewNode(3, NewNode(5, NewLeaf(9), nil), NewLeaf(6)))
	check(6, !IsBalanced(unbalancedInside), "balanced at the root but not deeper down | Expected: false")

	var chain *Node
	for i := 0; i < 5000; i++ {
		chain = NewNode(i, chain, nil)
	}
	check(7, !IsBalanced(chain), "a 5000-deep chain is handled without recursion | Expected: false")

	rng := rand.New(rand.NewSource(66))
	bad := 0
	outcomes := map[bool]struct{}{}
	for round := 0; round < 400; round++ {
		tree := randomTree(rng, 5)
		result := IsBalanced(tree)
		outcomes[result] = struct{}{}
		if result != IsBalancedNaive(tree) {
			bad++
		}
	}
	check(8, bad == 0 && len(outcomes) == 2,
		fmt.Sprintf("400 seeded random trees match the naive recursion (both outcomes occur) | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
