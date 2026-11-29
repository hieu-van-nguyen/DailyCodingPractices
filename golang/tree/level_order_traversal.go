//go:build ignore

// This problem was asked by Microsoft.
//
// Print the nodes in a binary tree level-wise. For example, the following
// should print 1, 2, 3, 4, 5.
//
//   1
//  / \
// 2   3
//    / \
//   4   5

package main

import (
	"bytes"
	"fmt"
	"io"
	"os"
	"slices"
	"strings"
)

// Node is an immutable binary tree node.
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

// LevelOrder is a breadth-first traversal that processes one whole level per
// loop iteration, returning a slice of levels (each a slice of values, left to
// right). An empty tree gives an empty slice.
//
// Time Complexity: O(n)
// Space Complexity: O(w), where w is the maximum width of the tree
func LevelOrder[T any](root *Node[T]) [][]T {
	levels := [][]T{}
	if root == nil {
		return levels
	}

	queue := []*Node[T]{root}
	for len(queue) > 0 {
		level := []T{}
		for remaining := len(queue); remaining > 0; remaining-- {
			node := queue[0]
			queue = queue[1:]
			level = append(level, node.Val)
			if node.Left != nil {
				queue = append(queue, node.Left)
			}
			if node.Right != nil {
				queue = append(queue, node.Right)
			}
		}
		levels = append(levels, level)
	}
	return levels
}

// PrintLevelOrder writes the values level by level on one line, separated by
// ", " (e.g. "1, 2, 3, 4, 5"). The destination is injectable (Java swapped
// System.out to capture the text); pass os.Stdout to print.
func PrintLevelOrder[T any](w io.Writer, root *Node[T]) {
	parts := []string{}
	for _, level := range LevelOrder(root) {
		for _, value := range level {
			parts = append(parts, fmt.Sprint(value))
		}
	}
	fmt.Fprint(w, strings.Join(parts, ", ")+"\n")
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

func levelsEqual(a, b [][]int) bool {
	return slices.EqualFunc(a, b, slices.Equal[[]int])
}

func main() {
	//   1
	//  / \
	// 2   3
	//    / \
	//   4   5
	tree := NewNode(1, NewLeaf(2), NewNode(3, NewLeaf(4), NewLeaf(5)))

	result1 := LevelOrder(tree)
	check(1, levelsEqual(result1, [][]int{{1}, {2, 3}, {4, 5}}),
		fmt.Sprintf("Levels | Expected: [[1] [2 3] [4 5]], Got: %v", result1))

	flat := []int{}
	for _, level := range result1 {
		flat = append(flat, level...)
	}
	check(2, slices.Equal(flat, []int{1, 2, 3, 4, 5}),
		fmt.Sprintf("Flattened order | Expected: [1 2 3 4 5], Got: %v", flat))

	result3 := LevelOrder[int](nil)
	check(3, len(result3) == 0, fmt.Sprintf("Empty tree | Expected: [], Got: %v", result3))

	var buffer bytes.Buffer
	PrintLevelOrder(&buffer, tree)
	printed := buffer.String()
	check(4, printed == "1, 2, 3, 4, 5\n",
		fmt.Sprintf("Printed output | Expected: '1, 2, 3, 4, 5\\n', Got: '%s'", strings.ReplaceAll(printed, "\n", "\\n")))

	result5 := LevelOrder(NewLeaf(9))
	check(5, levelsEqual(result5, [][]int{{9}}), fmt.Sprintf("Single node | Expected: [[9]], Got: %v", result5))

	chain := NewNode(1, NewNode(2, NewLeaf(3), nil), nil)
	result6 := LevelOrder(chain)
	check(6, levelsEqual(result6, [][]int{{1}, {2}, {3}}),
		fmt.Sprintf("Left-skewed chain | Expected: [[1] [2] [3]], Got: %v", result6))

	if failures > 0 {
		os.Exit(1)
	}
}
