//go:build ignore

// This problem was asked by Morgan Stanley.
//
// In Ancient Greece, it was common to write text with the first line going
// left to right, the second line going right to left, and continuing to go
// back and forth. This style was called "boustrophedon".
//
// Given a binary tree, write an algorithm to print the nodes in
// boustrophedon order.
//
// For example, given the following tree:
//
//	       1
//	    /     \
//	  2         3
//	 / \       / \
//	4   5     6   7
//
// You should return [1, 3, 2, 4, 5, 6, 7]

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"sort"
	"strings"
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

// Boustrophedon does a level-order traversal in which every second level is read backwards. Process one
// whole level at a time from a queue, collecting its values left to right; reverse that level's list when
// the level number is odd (the first level, number 0, goes left to right; the next goes right to left; and
// so on). The levels are concatenated into one list. An empty tree gives an empty list.
//
// Time Complexity: O(n)
// Space Complexity: O(w) for the widest level w, plus the output
func Boustrophedon(root *Node) []int {
	order := []int{}
	if root == nil {
		return order
	}

	queue := []*Node{root}
	level := 0
	for len(queue) > 0 {
		values := []int{}
		next := []*Node{}
		for _, node := range queue {
			values = append(values, node.Val)
			if node.Left != nil {
				next = append(next, node.Left)
			}
			if node.Right != nil {
				next = append(next, node.Right)
			}
		}
		queue = next
		if level%2 == 1 {
			slices.Reverse(values)
		}
		order = append(order, values...)
		level++
	}
	return order
}

func walk(node *Node, depth int, levels map[int][]int) {
	if node == nil {
		return
	}
	levels[depth] = append(levels[depth], node.Val)
	walk(node.Left, depth+1, levels)
	walk(node.Right, depth+1, levels)
}

// BoustrophedonByDepth is an independent oracle: a depth-first walk groups values by depth; odd depths are
// reversed.
func BoustrophedonByDepth(root *Node) []int {
	levels := map[int][]int{}
	walk(root, 0, levels)
	depths := make([]int, 0, len(levels))
	for d := range levels {
		depths = append(depths, d)
	}
	sort.Ints(depths)
	result := []int{}
	for _, d := range depths {
		values := slices.Clone(levels[d])
		if d%2 == 1 {
			slices.Reverse(values)
		}
		result = append(result, values...)
	}
	return result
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

// listString formats like Java's List.toString: [1, 2, 3].
func listString(xs []int) string {
	parts := make([]string, len(xs))
	for i, x := range xs {
		parts[i] = fmt.Sprint(x)
	}
	return "[" + strings.Join(parts, ", ") + "]"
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
	tree := NewNodeWith(1, NewNodeWith(2, NewNode(4), NewNode(5)), NewNodeWith(3, NewNode(6), NewNode(7)))
	result := Boustrophedon(tree)
	check(1, slices.Equal(result, []int{1, 3, 2, 4, 5, 6, 7}),
		"prompt example | Expected: [1, 3, 2, 4, 5, 6, 7], Got: "+listString(result))

	check(2, len(Boustrophedon(nil)) == 0, "empty tree")
	check(3, slices.Equal(Boustrophedon(NewNode(9)), []int{9}), "single node")

	// Four levels: level 3 is odd, so it is reversed again.
	perfect := NewNodeWith(1,
		NewNodeWith(2, NewNodeWith(4, NewNode(8), NewNode(9)), NewNodeWith(5, NewNode(10), NewNode(11))),
		NewNodeWith(3, NewNodeWith(6, NewNode(12), NewNode(13)), NewNodeWith(7, NewNode(14), NewNode(15))))
	result = Boustrophedon(perfect)
	expected := []int{1, 3, 2, 4, 5, 6, 7, 15, 14, 13, 12, 11, 10, 9, 8}
	check(4, slices.Equal(result, expected),
		"four levels: left-to-right, right-to-left, left-to-right, right-to-left | Got: "+listString(result))

	leftChain := NewNodeWith(1, NewNodeWith(2, NewNodeWith(3, NewNode(4), nil), nil), nil)
	rightChain := NewNodeWith(1, nil, NewNodeWith(2, nil, NewNode(3)))
	ok := slices.Equal(Boustrophedon(leftChain), []int{1, 2, 3, 4}) && slices.Equal(Boustrophedon(rightChain), []int{1, 2, 3})
	check(5, ok, "chains have one node per level, so the order is unchanged")

	uneven := NewNodeWith(1, NewNodeWith(2, nil, NewNode(5)), NewNodeWith(3, NewNode(6), nil))
	result = Boustrophedon(uneven)
	check(6, slices.Equal(result, []int{1, 3, 2, 5, 6}),
		"missing children are skipped, levels stay aligned | Got: "+listString(result))

	rng := rand.New(rand.NewSource(77))
	bad := 0
	for round := 0; round < 400; round++ {
		t := randomTree(rng, 6)
		if !slices.Equal(Boustrophedon(t), BoustrophedonByDepth(t)) {
			bad++
		}
	}
	check(7, bad == 0, fmt.Sprintf("400 seeded random trees match the depth-grouped oracle | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
