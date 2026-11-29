//go:build ignore

// This problem was asked by Netflix.
//
// A Cartesian tree with sequence S is a binary tree defined by the following
// two properties:
//
// - It is heap-ordered, so that each parent value is strictly less than that
//   of its children.
// - An in-order traversal of the tree produces nodes with values that
//   correspond exactly to S.
//
// For example, given the sequence [3, 2, 6, 1, 9], the resulting Cartesian
// tree would be:
//
//	      1
//	    /   \
//	  2       9
//	 / \
//	3   6
//
// Given a sequence S, construct the corresponding Cartesian tree

package main

import (
	"errors"
	"fmt"
	"math/rand"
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

// NewTreeNode creates a leaf node.
func NewTreeNode(val int) *TreeNode {
	return &TreeNode{Val: val}
}

// ErrDuplicateValues is returned when the sequence contains a repeated value.
var ErrDuplicateValues = errors.New("a Cartesian tree with strict heap order needs distinct values")

// BuildCartesianTree builds the tree in one left-to-right pass with a stack holding the "right spine" of
// the tree built so far (the path from the root going right), whose values increase from bottom to top.
// For each new value v:
//   - pop every spine node larger than v. The last one popped (the one highest in the tree) becomes v's
//     LEFT child: it and its whole subtree come before v in the sequence and are larger than v;
//   - v becomes the RIGHT child of the node now on top of the stack, if any (that node is smaller than v
//     and nothing between them is);
//   - push v.
//
// The bottom of the stack at the end is the root. Every element is pushed and popped at most once, so this
// is O(n), against O(n log n) or worse for repeatedly splitting at the minimum. No recursion is used, so
// even a sorted input (a tree as deep as it is long) is fine.
//
// Values must be distinct: "strictly less than its children" cannot be satisfied if the minimum of some
// part appears twice (one copy would have to be a descendant of the other), so duplicates return
// ErrDuplicateValues. An empty sequence gives nil, nil.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func BuildCartesianTree(sequence []int) (*TreeNode, error) {
	distinct := make(map[int]struct{}, len(sequence))
	for _, value := range sequence {
		distinct[value] = struct{}{}
	}
	if len(distinct) != len(sequence) {
		return nil, ErrDuplicateValues
	}
	// The stack is a slice so the bottom (the root) stays reachable at the end.
	stack := []*TreeNode{}
	for _, value := range sequence {
		node := NewTreeNode(value)
		var lastPopped *TreeNode
		for len(stack) > 0 && stack[len(stack)-1].Val > value {
			lastPopped = stack[len(stack)-1]
			stack = stack[:len(stack)-1]
		}
		node.Left = lastPopped
		if len(stack) > 0 {
			stack[len(stack)-1].Right = node
		}
		stack = append(stack, node)
	}
	if len(stack) == 0 {
		return nil, nil
	}
	return stack[0], nil
}

// BuildBySplitting is an independent oracle: the definition itself. The minimum is the root; what lies
// before it forms the left subtree, what lies after it the right one.
func BuildBySplitting(sequence []int) *TreeNode {
	return split(sequence, 0, len(sequence))
}

func split(sequence []int, from, to int) *TreeNode {
	if from >= to {
		return nil
	}
	position := from
	for i := from + 1; i < to; i++ {
		if sequence[i] < sequence[position] {
			position = i
		}
	}
	node := NewTreeNode(sequence[position])
	node.Left = split(sequence, from, position)
	node.Right = split(sequence, position+1, to)
	return node
}

// Shape renders the nested tuple (value, left, right) of the tree as a string; recursive, for small trees.
func Shape(node *TreeNode) string {
	if node == nil {
		return "None"
	}
	return fmt.Sprintf("(%d, %s, %s)", node.Val, Shape(node.Left), Shape(node.Right))
}

// InOrder is an iterative in-order traversal (safe for very deep trees).
func InOrder(root *TreeNode) []int {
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
		values = append(values, node.Val)
		node = node.Right
	}
	return values
}

// IsHeapOrdered is an iterative check that every parent is strictly less than its children.
func IsHeapOrdered(root *TreeNode) bool {
	stack := []*TreeNode{}
	if root != nil {
		stack = append(stack, root)
	}
	for len(stack) > 0 {
		node := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		for _, child := range []*TreeNode{node.Left, node.Right} {
			if child != nil {
				if !(node.Val < child.Val) {
					return false
				}
				stack = append(stack, child)
			}
		}
	}
	return true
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

// listString formats like Java's Arrays.toString: [1, 2, 3].
func listString(xs []int) string {
	parts := make([]string, len(xs))
	for i, x := range xs {
		parts[i] = fmt.Sprint(x)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func stringsString(xs []string) string {
	return "[" + strings.Join(xs, ", ") + "]"
}

func sequenceRange(from, to, step int) []int {
	adjust := 1
	if step <= 0 {
		adjust = -1
	}
	count := max(0, (to-from+step-adjust)/step)
	result := make([]int, count)
	for i := 0; i < count; i++ {
		result[i] = from + i*step
	}
	return result
}

// mustBuild builds a tree from a sequence that is known to have distinct values.
func mustBuild(sequence []int) *TreeNode {
	root, err := BuildCartesianTree(sequence)
	if err != nil {
		panic(err)
	}
	return root
}

func main() {
	tree := mustBuild([]int{3, 2, 6, 1, 9})
	expected := "(1, (2, (3, None, None), (6, None, None)), (9, None, None))"
	check(1, Shape(tree) == expected, "prompt example | Expected: "+expected+", Got: "+Shape(tree))

	check(2, mustBuild([]int{}) == nil, "empty sequence gives no tree")
	check(3, Shape(mustBuild([]int{7})) == "(7, None, None)", "one element")

	result := Shape(mustBuild([]int{1, 2, 3}))
	check(4, result == "(1, None, (2, None, (3, None, None)))",
		"an increasing sequence leans right | Got: "+result)

	result = Shape(mustBuild([]int{3, 2, 1}))
	check(5, result == "(1, (2, (3, None, None), None), None)",
		"a decreasing sequence leans left | Got: "+result)

	result = Shape(mustBuild([]int{2, 1, 3}))
	check(6, result == "(1, (2, None, None), (3, None, None))", "a valley: the minimum is the root")

	accepted := []string{}
	for _, dup := range [][]int{{1, 1}, {3, 2, 3}, {5, 4, 5, 4}} {
		if _, err := BuildCartesianTree(dup); err == nil {
			accepted = append(accepted, listString(dup))
		}
	}
	check(7, len(accepted) == 0, "duplicate values return an error | Accepted: "+stringsString(accepted))

	rng := rand.New(rand.NewSource(137))
	bad := []string{}
	for round := 0; round < 1000; round++ {
		pool := []int{}
		for v := -30; v < 60; v++ {
			pool = append(pool, v)
		}
		rng.Shuffle(len(pool), func(i, j int) { pool[i], pool[j] = pool[j], pool[i] })
		values := slices.Clone(pool[:rng.Intn(15)])
		built := mustBuild(values)
		if Shape(built) != Shape(BuildBySplitting(values)) || !slices.Equal(InOrder(built), values) ||
			!IsHeapOrdered(built) {
			bad = append(bad, listString(values))
		}
	}
	check(8, len(bad) == 0, "1000 seeded random sequences: same tree as splitting at the minimum, in-order "+
		"equals the input, heap-ordered | Bad: "+stringsString(bad[:min(1, len(bad))]))

	n := 100_000
	ascendingInput := sequenceRange(0, n, 1)
	descendingInput := sequenceRange(n, 0, -1)
	ascending := mustBuild(ascendingInput)
	descending := mustBuild(descendingInput)
	ok := slices.Equal(InOrder(ascending), ascendingInput) && IsHeapOrdered(ascending) &&
		slices.Equal(InOrder(descending), descendingInput) && IsHeapOrdered(descending)
	check(9, ok, "100000 sorted values give trees 100000 deep, built (and checked) without recursion")

	// Insertion-ordered distinct values (Java LinkedHashSet): a slice plus a membership map.
	seen := map[int]struct{}{}
	big := []int{}
	for len(big) < 200_000 {
		v := rng.Intn(10_000_000)
		if _, dup := seen[v]; !dup {
			seen[v] = struct{}{}
			big = append(big, v)
		}
	}
	built := mustBuild(big)
	check(10, slices.Equal(InOrder(built), big) && IsHeapOrdered(built),
		"200000 random values in a single linear pass")

	if failures > 0 {
		os.Exit(1)
	}
}
