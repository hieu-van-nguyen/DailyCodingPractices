//go:build ignore

// This problem was asked by Jane Street.
//
// Generate a finite, but an arbitrarily large binary tree quickly in O(1).
//
// That is, generate() should return a tree whose size is unbounded but
// finite.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// lazyNodesCreated counts how many nodes have actually been materialized.
var lazyNodesCreated int64

// LazyNode knows only its remaining height and creates its children the first
// time they are accessed. Nothing below a node exists until someone walks
// there, which is what lets Generate to return in O(1) regardless of how large
// the tree is going to be.
type LazyNode struct {
	height int
	left   *LazyNode
	right  *LazyNode
}

// NewLazyNode creates a node of the given remaining height.
func NewLazyNode(height int) *LazyNode {
	lazyNodesCreated++
	return &LazyNode{height: height}
}

// Created returns the number of nodes materialized so far (the Python class
// attribute LazyNode.created).
func Created() int64 {
	return lazyNodesCreated
}

// ResetCreated sets the materialized-node counter back to zero.
func ResetCreated() {
	lazyNodesCreated = 0
}

// Height returns the node's remaining height.
func (n *LazyNode) Height() int {
	return n.height
}

// Left returns the left child (created and cached on first access), or nil
// for a height-0 leaf.
func (n *LazyNode) Left() *LazyNode {
	if n.height > 0 && n.left == nil {
		n.left = NewLazyNode(n.height - 1)
	}
	return n.left
}

// Right returns the right child (created and cached on first access), or nil
// for a height-0 leaf.
func (n *LazyNode) Right() *LazyNode {
	if n.height > 0 && n.right == nil {
		n.right = NewLazyNode(n.height - 1)
	}
	return n.right
}

// Generate chooses the tree's height by counting consecutive heads from a fair
// coin, then returns only the root; the tree is a complete binary tree of that
// height whose nodes are built on demand.
//
// Every outcome is a finite integer height, so every tree returned is finite
// (size 2^(height + 1) - 1), yet no height is impossible, so the size is
// unbounded. The number of coin flips is geometric, so the expected setup cost
// is O(1) and independent of the tree's size.
//
// Note: the expected size of the tree is infinite (a heavy tail), so fully
// traversing a tree from the default coin is not safe in general; tests inject
// a seeded coin.
//
// coin is a zero-argument function returning true for heads.
//
// Time Complexity: O(1) expected, independent of the tree's size
// Space Complexity: O(1) until nodes are accessed
func Generate(coin func() bool) *LazyNode {
	height := 0
	for coin() {
		height++
	}
	return NewLazyNode(height)
}

// GenerateDefault is Generate with the default fair coin.
func GenerateDefault() *LazyNode {
	return Generate(func() bool { return rand.Float64() < 0.5 })
}

// CountNodes counts the nodes of a (small enough) tree with an explicit stack,
// materializing them as it goes.
//
// Time Complexity: O(n)
// Space Complexity: O(h)
func CountNodes(root *LazyNode) int64 {
	var count int64
	stack := []*LazyNode{root}
	for len(stack) > 0 {
		node := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		count++
		if left := node.Left(); left != nil {
			stack = append(stack, left)
		}
		if right := node.Right(); right != nil {
			stack = append(stack, right)
		}
	}
	return count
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

// coinFrom is a scripted coin; like Python's next(iterator) it fails (panics)
// once the flips run out.
func coinFrom(flips ...bool) func() bool {
	position := 0
	return func() bool {
		if position >= len(flips) {
			panic("coin script exhausted")
		}
		flip := flips[position]
		position++
		return flip
	}
}

func main() {
	// Height 3: three heads, then a tail.
	ResetCreated()
	root := Generate(coinFrom(true, true, true, false))
	check(1, Created() == 1,
		fmt.Sprintf("generate() materializes only the root | Expected: 1, Got: %d", Created()))

	left := root.Left()
	sameAgain := root.Left()
	check(2, Created() == 2 && left == sameAgain,
		fmt.Sprintf("children appear on first access and are cached | Expected: created=2, Got: %d", Created()))

	total := CountNodes(root)
	check(3, total == 15 && Created() == 15,
		fmt.Sprintf("full traversal of a height-3 tree | Expected: 15 nodes, Got: %d (created %d)", total, Created()))

	ResetCreated()
	leaf := Generate(coinFrom(false))
	check(4, leaf.Left() == nil && leaf.Right() == nil && CountNodes(leaf) == 1,
		"height 0 gives a single leaf")

	// Arbitrarily large: 1000 heads in a row still returns instantly with one node, and the tree is exactly
	// 1000 levels deep when walked.
	ResetCreated()
	flips := make([]bool, 1001)
	for i := 0; i < 1000; i++ {
		flips[i] = true
	}
	deep := Generate(coinFrom(flips...))
	createdAtStart := Created()
	depth := 0
	node := deep
	for node.Left() != nil {
		node = node.Left()
		depth++
	}
	check(5, createdAtStart == 1 && depth == 1000 && Created() == 1001,
		fmt.Sprintf("height-1000 tree is lazy but finite | Expected: start=1, depth=1000, Got: start=%d, depth=%d",
			createdAtStart, depth))

	// Live generator path with a seeded coin (deterministic, bounded): every tree must be finite and complete,
	// i.e. size + 1 is a power of two.
	rng := rand.New(rand.NewSource(7))
	allComplete := true
	sizeSet := map[int64]struct{}{}
	for i := 0; i < 50; i++ {
		size := CountNodes(Generate(func() bool { return rng.Float64() < 0.5 }))
		sizeSet[size] = struct{}{}
		allComplete = allComplete && ((size+1)&size) == 0
	}
	sizes := make([]int64, 0, len(sizeSet))
	for size := range sizeSet {
		sizes = append(sizes, size)
	}
	slices.Sort(sizes)
	check(6, allComplete, fmt.Sprintf("50 seeded trees are all finite complete trees | sizes: %v", sizes))

	if failures > 0 {
		os.Exit(1)
	}
}
