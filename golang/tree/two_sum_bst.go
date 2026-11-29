//go:build ignore

// This problem was asked by Google.
//
// Given the root of a binary search tree, and a target K, return two nodes
// in the tree whose sum equals K.
//
// For example, given the following tree and K of 20
//
//     10
//    /   \
//  5      15
//        /  \
//      11    15
//
// Return the nodes 5 and 15

package main

import (
	"fmt"
	"os"
)

// Node is a binary search tree node.
type Node struct {
	val   int
	left  *Node
	right *Node
}

// NewNode creates a node with the given children (either may be nil).
func NewNode(val int, left, right *Node) *Node {
	return &Node{val: val, left: left, right: right}
}

// FindTwoSum: an in-order traversal of a BST yields its nodes in sorted order, so the problem becomes the classic
// sorted two-sum: one pointer at the smallest node, one at the largest, move the low pointer up when the sum is too
// small and the high pointer down when it is too large. The two pointers always refer to different list positions,
// so the same node is never used twice (while duplicate values in different nodes are fine). The traversal is
// iterative, so deep trees are fine, and sums are computed as int64.
//
// Returns a two-element slice {lowerNode, higherNode}, or nil if no pair exists.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func FindTwoSum(root *Node, k int64) []*Node {
	var ordered []*Node
	var stack []*Node
	node := root
	for len(stack) > 0 || node != nil {
		for node != nil {
			stack = append(stack, node)
			node = node.left
		}
		node = stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		ordered = append(ordered, node)
		node = node.right
	}

	lo := 0
	hi := len(ordered) - 1
	for lo < hi {
		total := int64(ordered[lo].val) + int64(ordered[hi].val)
		if total == k {
			return []*Node{ordered[lo], ordered[hi]}
		}
		if total < k {
			lo++
		} else {
			hi--
		}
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

func sortedValues(pair []*Node) string {
	if pair == nil {
		return "None"
	}
	a := min(pair[0].val, pair[1].val)
	b := max(pair[0].val, pair[1].val)
	return fmt.Sprintf("[%d, %d]", a, b)
}

func main() {
	n5 := NewNode(5, nil, nil)
	n11 := NewNode(11, nil, nil)
	n15b := NewNode(15, nil, nil)
	n15a := NewNode(15, n11, n15b)
	tree := NewNode(10, n5, n15a)
	allNodes := map[*Node]struct{}{tree: {}, n5: {}, n11: {}, n15a: {}, n15b: {}}

	result := FindTwoSum(tree, 20)
	values := sortedValues(result)
	ok := false
	if result != nil {
		_, in0 := allNodes[result[0]]
		_, in1 := allNodes[result[1]]
		ok = values == "[5, 15]" && result[0] != result[1] && in0 && in1
	}
	check(1, ok, "prompt example, K=20 | Expected: [5, 15], Got: "+values)

	result = FindTwoSum(tree, 100)
	check(2, result == nil, "no pair sums to 100 | Expected: None, Got: "+sortedValues(result))

	result = FindTwoSum(NewNode(10, nil, nil), 20)
	check(3, result == nil, "a single node can't be used twice | Expected: None, Got: "+sortedValues(result))

	dup := NewNode(10, NewNode(10, nil, nil), nil)
	result = FindTwoSum(dup, 20)
	ok = result != nil && result[0] != result[1] && result[0].val+result[1].val == 20
	check(4, ok, "two distinct nodes with equal values | Expected: a pair summing to 20")

	result = FindTwoSum(tree, 21)
	values = sortedValues(result)
	check(5, values == "[10, 11]", "K=21 | Expected: [10, 11], Got: "+values)

	result = FindTwoSum(nil, 5)
	check(6, result == nil, "empty tree | Expected: None, Got: "+sortedValues(result))

	extremes := NewNode(2147483647, NewNode(2147483646, nil, nil), nil)
	check(7, FindTwoSum(extremes, 4_294_967_293) != nil && FindTwoSum(extremes, -2) == nil,
		"sums beyond the int range are handled as longs")

	if failures > 0 {
		os.Exit(1)
	}
}
