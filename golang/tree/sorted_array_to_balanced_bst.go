//go:build ignore

// This problem was asked by Etsy.
//
// Given a sorted array, convert it into a height-balanced binary search tree.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/bits"
	"os"
	"slices"
	"strings"
)

// TreeNode is a binary tree node.
type TreeNode struct {
	Val   int
	Left  *TreeNode
	Right *TreeNode
}

// ErrNotSorted mirrors Java's IllegalArgumentException for unsorted input.
var ErrNotSorted = errors.New("input must be sorted")

// SortedArrayToBst makes the middle element the root: everything before it is
// not larger and goes into the left subtree, everything after it is not
// smaller and goes into the right subtree, and the two halves differ in size by
// at most one. Doing the same recursively keeps every node's two subtrees
// within one level of each other, so the tree is height-balanced (and, in fact,
// as short as a tree of that size can be: the bit length of n levels, i.e.
// bits.Len(n)). For an even count, the lower of the two middle elements is the
// root.
//
// The recursion works on index ranges, so no sub-arrays are copied, and its
// depth is only about log2(n). Returns ErrNotSorted if the slice is not sorted
// (non-decreasing; equal values are allowed). An empty slice gives nil. The
// input slice is not modified.
//
// Time Complexity: O(n)
// Space Complexity: O(log n) of recursion, plus the O(n) tree
func SortedArrayToBst(values []int) (*TreeNode, error) {
	for i := 0; i+1 < len(values); i++ {
		if values[i] > values[i+1] {
			return nil, ErrNotSorted
		}
	}
	return build(values, 0, len(values)-1), nil
}

func build(values []int, low, high int) *TreeNode {
	if low > high {
		return nil
	}
	mid := int(uint(low+high) >> 1)
	return &TreeNode{Val: values[mid], Left: build(values, low, mid-1), Right: build(values, mid+1, high)}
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

func inOrderWalk(node *TreeNode, out *[]int) {
	if node == nil {
		return
	}
	inOrderWalk(node.Left, out)
	*out = append(*out, node.Val)
	inOrderWalk(node.Right, out)
}

func inOrder(node *TreeNode) []int {
	out := []int{}
	inOrderWalk(node, &out)
	return out
}

func height(node *TreeNode) int {
	if node == nil {
		return 0
	}
	return 1 + max(height(node.Left), height(node.Right))
}

func abs(x int) int {
	if x < 0 {
		return -x
	}
	return x
}

func isBalanced(node *TreeNode) bool {
	return node == nil || (abs(height(node.Left)-height(node.Right)) <= 1 &&
		isBalanced(node.Left) && isBalanced(node.Right))
}

func isBstRange(node *TreeNode, low, high int64) bool {
	return node == nil || (low <= int64(node.Val) && int64(node.Val) <= high &&
		isBstRange(node.Left, low, int64(node.Val)) && isBstRange(node.Right, int64(node.Val), high))
}

func isBst(node *TreeNode) bool {
	return isBstRange(node, math.MinInt64, math.MaxInt64)
}

func shape(node *TreeNode) string {
	if node == nil {
		return "None"
	}
	return fmt.Sprintf("(%d, %s, %s)", node.Val, shape(node.Left), shape(node.Right))
}

// listString formats a slice like Java's List.toString / Arrays.toString: [a, b, c].
func listString[T any](items []T) string {
	parts := make([]string, len(items))
	for i, v := range items {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

// mustBst builds a tree from input that is known to be sorted.
func mustBst(values []int) *TreeNode {
	root, err := SortedArrayToBst(values)
	if err != nil {
		panic(err)
	}
	return root
}

func main() {
	check(1, mustBst([]int{}) == nil, "empty array gives no tree")
	check(2, shape(mustBst([]int{7})) == "(7, None, None)", "one element")

	result := shape(mustBst([]int{1, 2, 3}))
	check(3, result == "(2, (1, None, None), (3, None, None))",
		"three elements: the middle is the root | Got: "+result)

	result = shape(mustBst([]int{1, 2, 3, 4}))
	check(4, result == "(2, (1, None, None), (3, None, (4, None, None)))",
		"four elements: the lower middle is the root | Got: "+result)

	result = shape(mustBst([]int{1, 2, 3, 4, 5, 6, 7}))
	expected := "(4, (2, (1, None, None), (3, None, None)), (6, (5, None, None), (7, None, None)))"
	check(5, result == expected, "seven elements make a perfect tree | Got: "+result)

	bad := []int{}
	for n := 0; n < 200; n++ {
		values := make([]int, n)
		for i := 0; i < n; i++ {
			values[i] = i
		}
		root := mustBst(values)
		bitLength := bits.Len(uint(n))
		if !(slices.Equal(inOrder(root), values) && isBst(root) && isBalanced(root) &&
			height(root) == bitLength) {
			bad = append(bad, n)
		}
	}
	check(6, len(bad) == 0, "sizes 0-199: in-order equals the input, valid BST, height-balanced, and the "+
		"minimum possible height | Bad: "+listString(bad[:min(5, len(bad))]))

	dupes := []int{1, 1, 2, 2, 2, 3, 3}
	root := mustBst(dupes)
	check(7, slices.Equal(inOrder(root), dupes) && isBst(root) && isBalanced(root),
		"duplicates are kept and the tree stays balanced")

	root = mustBst([]int{-9, -3, 0, 5, 9})
	check(8, shape(root) == "(0, (-9, None, (-3, None, None)), (5, None, (9, None, None)))" && isBalanced(root),
		"negative numbers | Got: "+shape(root))

	accepted := []string{}
	badInputs := [][]int{{2, 1}, {1, 3, 2}, {5, 4, 3}}
	for _, badInput := range badInputs {
		if _, err := SortedArrayToBst(badInput); err == nil {
			accepted = append(accepted, listString(badInput))
		}
	}
	check(9, len(accepted) == 0, "unsorted input raises IllegalArgumentException | Accepted: "+listString(accepted))

	big := make([]int, 100_000)
	for i := range big {
		big[i] = i
	}
	root = mustBst(big)
	check(10, height(root) == 17 && slices.Equal(inOrder(root), big),
		"100000 elements: height 17 = ceil(log2(100001))")

	original := []int{1, 2, 3, 4}
	mustBst(original)
	check(11, slices.Equal(original, []int{1, 2, 3, 4}), "the input is not modified")

	extremes := []int{math.MinInt32, -1, 0, math.MaxInt32}
	root = mustBst(extremes)
	check(12, slices.Equal(inOrder(root), extremes) && isBst(root) && isBalanced(root),
		"extreme int values (no overflow in comparisons or the midpoint)")

	if failures > 0 {
		os.Exit(1)
	}
}
