//go:build ignore

// This problem was asked by Amazon.
//
// Given a complete binary tree, count the number of nodes in faster than
// O(n) time. Recall that a complete binary tree has every level filled
// except the last, and the nodes in the last level are filled starting from
// the left.

package main

import (
	"fmt"
	"os"
	"strings"
)

// Node is a binary tree node. Val is optional (nil when absent). Child reads go through
// Left/Right so a test can count them: when reads is non-nil it is incremented on every read.
type Node struct {
	Val   *int
	left  *Node
	right *Node
	reads *int
}

// NewNode returns a node holding val with no children.
func NewNode(val int) *Node {
	return &Node{Val: &val}
}

// NewNodeWithChildren returns a node holding val with the given children.
func NewNodeWithChildren(val int, left, right *Node) *Node {
	return &Node{Val: &val, left: left, right: right}
}

// Left is the left child (an accessor so a test can count child reads).
func (n *Node) Left() *Node {
	if n.reads != nil {
		*n.reads++
	}
	return n.left
}

// Right is the right child (counted like Left).
func (n *Node) Right() *Node {
	if n.reads != nil {
		*n.reads++
	}
	return n.right
}

// SetLeft sets the left child.
func (n *Node) SetLeft(value *Node) { n.left = value }

// SetRight sets the right child.
func (n *Node) SetRight(value *Node) { n.right = value }

// CountNodes compares the heights of the leftmost path and the rightmost path. If they are equal, the tree is
// perfect, with 2^h - 1 nodes and nothing more to look at. Otherwise count the root plus both subtrees
// recursively. In a complete tree at most one subtree of any node is not perfect, so only one branch keeps
// recursing: one O(log n) height walk per level of an O(log n) descent.
//
// Time Complexity: O(log^2 n)
// Space Complexity: O(log n) for the recursion
func CountNodes(root *Node) int64 {
	if root == nil {
		return 0
	}

	leftHeight := 0
	node := root
	for node != nil {
		leftHeight++
		node = node.Left()
	}
	rightHeight := 0
	node = root
	for node != nil {
		rightHeight++
		node = node.Right()
	}

	if leftHeight == rightHeight {
		return (int64(1) << leftHeight) - 1
	}
	return 1 + CountNodes(root.Left()) + CountNodes(root.Right())
}

// BuildCompleteTree builds a complete tree with n nodes: node i has children 2i and 2i + 1 (heap numbering).
func BuildCompleteTree(n int) *Node {
	return buildCompleteTreeWith(n, NewNode)
}

func buildCompleteTreeWith(n int, nodeFactory func(int) *Node) *Node {
	nodes := make([]*Node, n+1)
	for i := 1; i <= n; i++ {
		nodes[i] = nodeFactory(i)
	}
	for i := 1; i <= n; i++ {
		if 2*i <= n {
			nodes[i].SetLeft(nodes[2*i])
		}
		if 2*i+1 <= n {
			nodes[i].SetRight(nodes[2*i+1])
		}
	}
	if n > 0 {
		return nodes[1]
	}
	return nil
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
	check(1, CountNodes(nil) == 0, "empty tree | Expected: 0")
	check(2, CountNodes(NewNode(1)) == 1, "single node | Expected: 1")

	// Hand-built: root with two children and one grandchild on the left.
	tree := NewNodeWithChildren(1, NewNodeWithChildren(2, NewNode(4), nil), NewNode(3))
	result := CountNodes(tree)
	check(3, result == 4, fmt.Sprintf("last level only partly filled | Expected: 4, Got: %d", result))

	var bad []string
	badCount := 0
	for n := 0; n < 300; n++ {
		if CountNodes(BuildCompleteTree(n)) != int64(n) {
			if badCount < 5 {
				bad = append(bad, fmt.Sprint(n))
			}
			badCount++
		}
	}
	check(4, badCount == 0, fmt.Sprintf("complete trees of every size from 0 to 299 | Bad: [%s]", strings.Join(bad, ", ")))

	// Prove sub-linear work: count how many times child pointers are read.
	n := 100000
	reads := 0
	big := buildCompleteTreeWith(n, func(i int) *Node {
		node := NewNode(i)
		node.reads = &reads
		return node
	})
	reads = 0
	result = CountNodes(big)
	ok := result == int64(n) && reads < 2000
	check(5, ok, fmt.Sprintf("%d nodes counted with far fewer than n child reads | Got: %d, reads: %d", n, result, reads))

	perfect := BuildCompleteTree(1023)
	check(6, CountNodes(perfect) == 1023, "perfect tree is answered from its height | Expected: 1023")

	if failures > 0 {
		os.Exit(1)
	}
}
