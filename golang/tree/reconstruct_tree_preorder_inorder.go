//go:build ignore

// This problem was asked by Google.
//
// Given pre-order and in-order traversals of a binary tree, write a
// function to reconstruct the tree.
//
// For example, given the following preorder traversal:
//
// [a, b, d, e, c, f, g]
//
// And the following inorder traversal:
//
// [d, b, e, a, f, c, g]
//
// You should return the following tree:
//
//	    a
//	   / \
//	  b   c
//	 / \ / \
//	d  e f  g

package main

import (
	"errors"
	"fmt"
	"os"
	"slices"
	"strings"
)

// Node is a generic binary tree node.
type Node[T comparable] struct {
	Val   T
	Left  *Node[T]
	Right *Node[T]
}

// NewNode creates a leaf node.
func NewNode[T comparable](val T) *Node[T] {
	return &Node[T]{Val: val}
}

// ErrNoSuchElement mirrors Java's NoSuchElementException (Python's KeyError /
// StopIteration).
var ErrNoSuchElement = errors.New("no such element")

// BuildTree reconstructs a tree from its pre-order and in-order traversals.
// The first element of preorder is always the current subtree's root. Its
// position in inorder splits that traversal into the left subtree's in-order
// sequence (everything before it) and the right subtree's (everything after),
// and their sizes tell us exactly how to split the remaining preorder slice the
// same way. A precomputed value -> index map turns each lookup into an O(1)
// operation instead of a linear scan.
//
// Values must be distinct. A value of preorder missing from inorder, or a
// preorder that runs out before the in-order ranges are exhausted, returns
// ErrNoSuchElement. The recursion depth equals the tree height.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func BuildTree[T comparable](preorder, inorder []T) (*Node[T], error) {
	indexOf := make(map[T]int, len(inorder))
	for i, v := range inorder {
		indexOf[v] = i
	}
	pos := 0
	return build(preorder, &pos, indexOf, 0, len(inorder)-1)
}

func build[T comparable](preorder []T, pos *int, indexOf map[T]int, inStart, inEnd int) (*Node[T], error) {
	if inStart > inEnd {
		return nil, nil
	}

	if *pos >= len(preorder) { // preorder is exhausted
		return nil, fmt.Errorf("%w: preorder exhausted", ErrNoSuchElement)
	}
	rootVal := preorder[*pos]
	*pos++
	root := NewNode(rootVal)

	mid, ok := indexOf[rootVal]
	if !ok {
		return nil, fmt.Errorf("%w: value %v is not in the inorder traversal", ErrNoSuchElement, rootVal)
	}
	var err error
	if root.Left, err = build(preorder, pos, indexOf, inStart, mid-1); err != nil {
		return nil, err
	}
	if root.Right, err = build(preorder, pos, indexOf, mid+1, inEnd); err != nil {
		return nil, err
	}

	return root, nil
}

// ToPreorder returns the pre-order traversal of the tree.
func ToPreorder[T comparable](root *Node[T]) []T {
	out := []T{}
	preorderWalk(root, &out)
	return out
}

func preorderWalk[T comparable](node *Node[T], out *[]T) {
	if node == nil {
		return
	}
	*out = append(*out, node.Val)
	preorderWalk(node.Left, out)
	preorderWalk(node.Right, out)
}

// ToInorder returns the in-order traversal of the tree.
func ToInorder[T comparable](root *Node[T]) []T {
	out := []T{}
	inorderWalk(root, &out)
	return out
}

func inorderWalk[T comparable](node *Node[T], out *[]T) {
	if node == nil {
		return
	}
	inorderWalk(node.Left, out)
	*out = append(*out, node.Val)
	inorderWalk(node.Right, out)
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

// listString formats a slice like Java's List.toString: [a, b, c].
func listString[T any](items []T) string {
	parts := make([]string, len(items))
	for i, v := range items {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func roundTrips[T comparable](number int, preorder, inorder []T) bool {
	tree, err := BuildTree(preorder, inorder)
	resultPre := ToPreorder(tree)
	resultIn := ToInorder(tree)
	ok := err == nil && slices.Equal(resultPre, preorder) && slices.Equal(resultIn, inorder)
	check(number, ok, "preorder="+listString(preorder)+", inorder="+listString(inorder)+
		" | Rebuilt preorder="+listString(resultPre)+", inorder="+listString(resultIn))
	return ok
}

func main() {
	roundTrips(1, []string{"a", "b", "d", "e", "c", "f", "g"}, []string{"d", "b", "e", "a", "f", "c", "g"})
	roundTrips(2, []int{1}, []int{1})
	roundTrips(3, []int{}, []int{})
	roundTrips(4, []int{1, 2, 3}, []int{2, 1, 3}) // balanced 3-node tree
	roundTrips(5, []int{1, 2, 3}, []int{3, 2, 1}) // entirely left-skewed

	// Extra: the prompt tree has the expected shape.
	tree, _ := BuildTree([]string{"a", "b", "d", "e", "c", "f", "g"}, []string{"d", "b", "e", "a", "f", "c", "g"})
	check(6, tree.Val == "a" && tree.Left.Val == "b" && tree.Right.Val == "c" &&
		tree.Left.Left.Val == "d" && tree.Left.Right.Val == "e" &&
		tree.Right.Left.Val == "f" && tree.Right.Right.Val == "g",
		"prompt tree has the drawn shape")

	// Extra: inconsistent input is reported rather than silently accepted.
	_, err1 := BuildTree([]int{1, 2}, []int{1, 3})
	missing := errors.Is(err1, ErrNoSuchElement)
	_, err2 := BuildTree([]int{1}, []int{1, 2})
	exhausted := errors.Is(err2, ErrNoSuchElement)
	check(7, missing && exhausted, "value missing from inorder, or preorder too short -> NoSuchElementException")

	// Extra: a 100000-deep left-skewed tree (Go's growable stacks make the recursion safe).
	n := 100_000
	pre := make([]int, 0, n)
	in := make([]int, 0, n)
	for i := 0; i < n; i++ {
		pre = append(pre, n-i)
		in = append(in, i+1)
	}
	deep, err := BuildTree(pre, in)
	deepOk := err == nil && slices.Equal(ToPreorder(deep), pre) && slices.Equal(ToInorder(deep), in)
	check(8, deepOk, "100000-deep left-skewed tree rebuilds correctly")

	if failures > 0 {
		os.Exit(1)
	}
}
