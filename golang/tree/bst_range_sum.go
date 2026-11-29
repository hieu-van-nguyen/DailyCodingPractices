//go:build ignore

// This problem was asked by Google.
//
// Given a binary search tree and a range [a, b] (inclusive), return the sum of
// the elements of the binary search tree within the range.
//
// For example, given the following tree:
//
//	    5
//	   / \
//	  3   8
//	 / \ / \
//	2  4 6  10
//
// and the range [4, 9], return 23 (5 + 4 + 6 + 8).

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// TreeNode is a binary search tree node.
type TreeNode struct {
	val   int
	Left  *TreeNode
	Right *TreeNode
	// reads, if non-nil, counts how many times the node's value is read (used by the pruning test; this
	// replaces the Java test subclass that overrides val()).
	reads *int
}

// NewTreeNode creates a leaf node.
func NewTreeNode(val int) *TreeNode {
	return &TreeNode{val: val}
}

// NewTreeNodeWith creates a node with the given children (either may be nil).
func NewTreeNodeWith(val int, left, right *TreeNode) *TreeNode {
	return &TreeNode{val: val, Left: left, Right: right}
}

// Val returns the node's value (an accessor so a test can count reads).
func (n *TreeNode) Val() int {
	if n.reads != nil {
		*n.reads++
	}
	return n.val
}

// RangeSum walks the tree but skips the parts that cannot contain anything in [low, high], using the BST
// ordering: when a node is below the range (val < low), its whole LEFT subtree is smaller still, so only
// the right child matters; when it is above the range (val > high), only the left child matters. A node
// inside the range counts and both children are visited. Visits only the nodes in the range plus the nodes
// along the two boundary paths: O(h + k) for k elements in the range.
//
// The range is inclusive on both ends; an empty range (low > high) sums to 0. An explicit stack is used so
// a degenerate (list-shaped) tree cannot overflow the call stack. Duplicate values, if the tree has any,
// are each counted. The sum is an int64 (values are ints, so it cannot overflow for fewer than 2^32 nodes).
//
// Time Complexity: O(h + k)
// Space Complexity: O(h)
func RangeSum(root *TreeNode, low, high int) int64 {
	if low > high {
		return 0
	}
	var total int64
	stack := []*TreeNode{}
	if root != nil {
		stack = append(stack, root)
	}
	for len(stack) > 0 {
		node := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		value := node.Val()
		if value < low {
			if node.Right != nil {
				stack = append(stack, node.Right)
			}
		} else if value > high {
			if node.Left != nil {
				stack = append(stack, node.Left)
			}
		} else {
			total += int64(value)
			if node.Left != nil {
				stack = append(stack, node.Left)
			}
			if node.Right != nil {
				stack = append(stack, node.Right)
			}
		}
	}
	return total
}

// RangeSumByFlattening is an independent oracle: an in-order traversal of the whole tree, summing the
// values that fall in range.
func RangeSumByFlattening(root *TreeNode, low, high int) int64 {
	values := []int{}
	stack := []*TreeNode{}
	node := root
	for len(stack) > 0 || node != nil {
		for node != nil {
			stack = append(stack, node)
			node = node.Left
		}
		node = stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		values = append(values, node.Val())
		node = node.Right
	}
	var sum int64
	for _, v := range values {
		if low <= v && v <= high {
			sum += int64(v)
		}
	}
	return sum
}

// Insert is plain BST insertion (duplicates go right); used to build test trees.
func Insert(root *TreeNode, value int) *TreeNode {
	if root == nil {
		return NewTreeNode(value)
	}
	node := root
	for {
		if value < node.Val() {
			if node.Left == nil {
				node.Left = NewTreeNode(value)
				return root
			}
			node = node.Left
		} else {
			if node.Right == nil {
				node.Right = NewTreeNode(value)
				return root
			}
			node = node.Right
		}
	}
}

// --- Test Suite ---

// visits counts value reads on nodes built by balanced (replaces Java's CountingNode.visits).
var visits int

func balanced(low, high int) *TreeNode {
	if low > high {
		return nil
	}
	mid := (low + high) / 2
	node := NewTreeNodeWith(mid, balanced(low, mid-1), balanced(mid+1, high))
	node.reads = &visits
	return node
}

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
	root := NewTreeNodeWith(5, NewTreeNodeWith(3, NewTreeNode(2), NewTreeNode(4)),
		NewTreeNodeWith(8, NewTreeNode(6), NewTreeNode(10)))
	result := RangeSum(root, 4, 9)
	check(1, result == 23, fmt.Sprintf("prompt example [4, 9]: 5 + 4 + 6 + 8 | Expected: 23, Got: %d", result))

	ranges := [][2]int{{2, 10}, {0, 100}, {6, 6}, {7, 7}, {9, 20}, {-5, 1}, {5, 5}, {2, 2}, {10, 10}, {9, 4}, {3, 8}}
	expecteds := []int64{38, 38, 6, 0, 10, 0, 5, 2, 10, 0, 26}
	testNumber := 1
	for i := range ranges {
		testNumber++
		low := ranges[i][0]
		high := ranges[i][1]
		result = RangeSum(root, low, high)
		check(testNumber, result == expecteds[i] && expecteds[i] == RangeSumByFlattening(root, low, high),
			fmt.Sprintf("range [%d, %d] | Expected: %d, Got: %d", low, high, expecteds[i], result))
	}

	testNumber++
	check(testNumber, RangeSum(nil, 1, 5) == 0, "empty tree")

	testNumber++
	rng := rand.New(rand.NewSource(150))
	bad := []string{}
	for round := 0; round < 500; round++ {
		var tree *TreeNode
		count := rng.Intn(21)
		for i := 0; i < count; i++ {
			tree = Insert(tree, rng.Intn(61)-20) // duplicates possible
		}
		low := rng.Intn(71) - 25
		high := rng.Intn(71) - 25
		if RangeSum(tree, low, high) != RangeSumByFlattening(tree, low, high) {
			bad = append(bad, fmt.Sprintf("(%d, %d)", low, high))
		}
	}
	check(testNumber, len(bad) == 0,
		fmt.Sprintf("500 seeded random BSTs (with duplicates) and random ranges match flatten-and-filter | Bad: %v",
			bad[:min(2, len(bad))]))

	testNumber++
	chain := NewTreeNode(0)
	node := chain
	for value := 1; value < 100_000; value++ {
		node.Right = NewTreeNode(value)
		node = node.Right
	}
	check(testNumber, RangeSum(chain, 10, 20) == 165, "a 100000-node list-shaped tree (no recursion)")

	testNumber++
	n := (1 << 14) - 1
	tree := balanced(1, n)
	visits = 0
	result = RangeSum(tree, 100, 110)
	reads := visits
	check(testNumber, result == 1155 && reads < 80,
		fmt.Sprintf("pruning: a narrow range in a %d-node balanced tree touches only %d value reads, not %d", n, reads, n))

	if failures > 0 {
		os.Exit(1)
	}
}
