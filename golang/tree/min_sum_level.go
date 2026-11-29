//go:build ignore

// This problem was asked by Facebook.
//
// Given a binary tree, return the level of the tree with minimum sum.

package main

import (
	"fmt"
	"math"
	"os"
)

// Node is a binary tree node holding an int32 value (as Java's int).
type Node struct {
	val   int32
	left  *Node
	right *Node
}

// NewNode creates a leaf node.
func NewNode(val int32) *Node { return &Node{val: val} }

// NewNodeWithChildren creates a node with the given children (either may be nil).
func NewNodeWithChildren(val int32, left, right *Node) *Node {
	return &Node{val: val, left: left, right: right}
}

// MinSumLevel: level-order traversal, summing each level as it is drained. Levels are numbered from 0 at the
// root. Node values may be negative, so a deeper level can easily beat a shallower one. On a tie the shallowest
// level is returned. An empty tree has no levels, so ok is false. Level sums are accumulated in an int64, which
// cannot overflow for any tree that fits in memory.
//
// Time Complexity: O(n)
// Space Complexity: O(w), where w is the maximum width of the tree
func MinSumLevel(root *Node) (level int, ok bool) {
	if root == nil {
		return 0, false
	}

	bestLevel := 0
	var bestSum int64
	haveBest := false
	current := 0
	queue := []*Node{root}
	for len(queue) > 0 {
		var levelSum int64
		for remaining := len(queue); remaining > 0; remaining-- {
			node := queue[0]
			queue = queue[1:]
			levelSum += int64(node.val)
			if node.left != nil {
				queue = append(queue, node.left)
			}
			if node.right != nil {
				queue = append(queue, node.right)
			}
		}
		if !haveBest || levelSum < bestSum {
			bestLevel = current
			bestSum = levelSum
			haveBest = true
		}
		current++
	}

	return bestLevel, true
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

// show renders an optional level the way Java prints an Integer (null for absent).
func show(level int, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprintf("%d", level)
}

func main() {
	names := []string{
		"minimum at the root",                // sums by level: [1, 5, 9]
		"negative values, middle level wins", // sums by level: [10, -3, -2]
		"deepest level wins",                 // sums by level: [1, -2, -9]
		"tie returns shallowest",             // sums by level: [2, 2]
		"empty tree",
		"single node",
	}
	trees := []*Node{
		NewNodeWithChildren(1, NewNodeWithChildren(2, NewNode(4), NewNode(5)), NewNode(3)),
		NewNodeWithChildren(10, NewNodeWithChildren(-5, NewNode(-3), nil), NewNodeWithChildren(2, NewNode(1), nil)),
		NewNodeWithChildren(1, NewNodeWithChildren(-2, NewNode(-9), nil), nil),
		NewNodeWithChildren(2, NewNode(1), NewNode(1)),
		nil,
		NewNode(7),
	}
	// expected level per tree; present=false means "no level" (Java null)
	expected := []int{0, 1, 2, 0, 0, 0}
	present := []bool{true, true, true, true, false, true}

	number := 0
	for i := range trees {
		number++
		result, ok := MinSumLevel(trees[i])
		good := ok == present[i] && (!ok || result == expected[i])
		check(number, good, fmt.Sprintf("%s | Expected: %s, Got: %s", names[i],
			show(expected[i], present[i]), show(result, ok)))
	}

	// Extreme values: level sums beyond the int range must not wrap around.
	number++
	wide := NewNodeWithChildren(0, NewNode(math.MaxInt32), NewNode(math.MaxInt32))
	extremeLow := NewNodeWithChildren(0,
		NewNodeWithChildren(math.MinInt32, NewNode(math.MinInt32), NewNode(math.MinInt32)),
		NewNode(math.MinInt32))
	highResult, highOk := MinSumLevel(wide)
	lowResult, lowOk := MinSumLevel(extremeLow)
	check(number, highOk && highResult == 0 && lowOk && lowResult == 1,
		fmt.Sprintf("sums beyond the int range do not overflow | Got: %s, %s",
			show(highResult, highOk), show(lowResult, lowOk)))

	if failures > 0 {
		os.Exit(1)
	}
}
