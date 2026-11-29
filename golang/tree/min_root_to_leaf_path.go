//go:build ignore

// This question was asked by Apple.
//
// Given a binary tree, find a minimum path sum from root to a leaf.
//
// For example, the minimum path in this tree is [10, 5, 1, -1], which has
// sum 15.
//
//   10
//  /  \
// 5    5
//  \     \
//    2    1
//        /
//      -1

package main

import (
	"fmt"
	"os"
	"slices"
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

// Result is the (sum, path) answer; HasSum is false (Java: null sum) and Path empty for an empty tree.
type Result struct {
	Sum    int64
	HasSum bool
	Path   []int32
}

// Equal compares two results by sum (including presence) and path contents.
func (r Result) Equal(o Result) bool {
	return r.HasSum == o.HasSum && r.Sum == o.Sum && slices.Equal(r.Path, o.Path)
}

// MinRootToLeafPath: a leaf is a node with no children (an internal node with one child is not a leaf, so a
// path can't stop there). Recursively, the best path from a node is its value followed by the cheaper of its
// children's best paths (the left child wins a tie); a leaf's best path is just itself. Returns (sum, path),
// or (none, []) for an empty tree. Sums are int64, with an explicit overflow check on the addition.
//
// Time Complexity: O(n)
// Space Complexity: O(h) recursion depth
func MinRootToLeafPath(root *Node) (Result, error) {
	if root == nil {
		return Result{Path: []int32{}}, nil
	}
	return best(root)
}

func best(node *Node) (Result, error) {
	if node.left == nil && node.right == nil {
		return Result{Sum: int64(node.val), HasSum: true, Path: []int32{node.val}}, nil
	}
	var chosen Result
	haveChosen := false
	for _, child := range []*Node{node.left, node.right} {
		if child != nil {
			option, err := best(child)
			if err != nil {
				return Result{}, err
			}
			if !haveChosen || option.Sum < chosen.Sum {
				chosen = option
				haveChosen = true
			}
		}
	}
	path := append([]int32{node.val}, chosen.Path...)
	total := int64(node.val) + chosen.Sum
	// Math.addExact equivalent: overflow iff the operands share a sign that the result does not.
	if (int64(node.val) >= 0) == (chosen.Sum >= 0) && (total >= 0) != (int64(node.val) >= 0) {
		return Result{}, fmt.Errorf("long overflow")
	}
	return Result{Sum: total, HasSum: true, Path: path}, nil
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

func show(r Result) string {
	sum := "None"
	if r.HasSum {
		sum = fmt.Sprintf("%d", r.Sum)
	}
	return fmt.Sprintf("(%s, %v)", sum, r.Path)
}

// mustRun runs MinRootToLeafPath and panics on an unexpected error.
func mustRun(root *Node) Result {
	r, err := MinRootToLeafPath(root)
	if err != nil {
		panic(err)
	}
	return r
}

func main() {
	//   10
	//  /  \
	// 5    5
	//  \     \
	//   2     1
	//        /
	//      -1
	tree := NewNodeWithChildren(10,
		NewNodeWithChildren(5, nil, NewNode(2)),
		NewNodeWithChildren(5, nil, NewNodeWithChildren(1, NewNode(-1), nil)))
	result := mustRun(tree)
	check(1, result.Equal(Result{15, true, []int32{10, 5, 1, -1}}),
		"prompt example | Expected: (15, [10 5 1 -1]), Got: "+show(result))

	result = mustRun(NewNode(4))
	check(2, result.Equal(Result{4, true, []int32{4}}), "single node | Expected: (4, [4]), Got: "+show(result))

	result = mustRun(nil)
	check(3, result.Equal(Result{0, false, []int32{}}), "empty tree | Expected: (None, []), Got: "+show(result))

	// The root has only a left child, so the path must continue down to a leaf: stopping at the root (sum 1,
	// which looks cheaper than 1+9) is not allowed because the root is not a leaf.
	oneChild := NewNodeWithChildren(1, NewNode(9), nil)
	result = mustRun(oneChild)
	check(4, result.Equal(Result{10, true, []int32{1, 9}}),
		"node with one child is not a leaf | Expected: (10, [1 9]), Got: "+show(result))

	// Negative values make a longer path cheaper than a shorter one.
	negative := NewNodeWithChildren(0, NewNode(1), NewNodeWithChildren(5, NewNode(-10), nil))
	result = mustRun(negative)
	check(5, result.Equal(Result{-5, true, []int32{0, 5, -10}}),
		"longer path with negatives wins | Expected: (-5, [0 5 -10]), Got: "+show(result))

	skewed := NewNodeWithChildren(3, NewNodeWithChildren(2, NewNode(1), nil), nil)
	result = mustRun(skewed)
	check(6, result.Equal(Result{6, true, []int32{3, 2, 1}}),
		"left-skewed chain | Expected: (6, [3 2 1]), Got: "+show(result))

	if failures > 0 {
		os.Exit(1)
	}
}
