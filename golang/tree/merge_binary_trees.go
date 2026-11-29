//go:build ignore

// This problem was asked by Salesforce.
//
// Write a program to merge two binary trees. Each node in the new tree should
// hold a value equal to the sum of the values of the corresponding nodes of
// the input trees.
//
// If only one input tree has a node in a given position, the corresponding
// node in the new tree should match that input node.

package main

import (
	"errors"
	"fmt"
	"maps"
	"math"
	"math/rand"
	"os"
	"reflect"
)

// TreeNode is a binary tree node; values are int64 and sums use addExact, so overflow is never silent.
type TreeNode struct {
	val   int64
	left  *TreeNode
	right *TreeNode
}

// NewTreeNode creates a leaf node.
func NewTreeNode(val int64) *TreeNode { return &TreeNode{val: val} }

// ErrOverflow mirrors Java's ArithmeticException from Math.addExact.
var ErrOverflow = errors.New("long overflow")

// addExact is Math.addExact for int64: it returns ErrOverflow instead of wrapping.
func addExact(a, b int64) (int64, error) {
	if (b > 0 && a > math.MaxInt64-b) || (b < 0 && a < math.MinInt64-b) {
		return 0, ErrOverflow
	}
	return a + b, nil
}

// copyTree makes an iterative deep copy of a whole subtree.
func copyTree(node *TreeNode) *TreeNode {
	if node == nil {
		return nil
	}
	root := &TreeNode{val: node.val}
	stack := [][2]*TreeNode{{node, root}}
	for len(stack) > 0 {
		pair := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		original, duplicate := pair[0], pair[1]
		if original.left != nil {
			duplicate.left = &TreeNode{val: original.left.val}
			stack = append(stack, [2]*TreeNode{original.left, duplicate.left})
		}
		if original.right != nil {
			duplicate.right = &TreeNode{val: original.right.val}
			stack = append(stack, [2]*TreeNode{original.right, duplicate.right})
		}
	}
	return root
}

// MergeTrees walks both trees together, position by position. Where both have a node, create a new node
// holding the sum of the two values and continue into each pair of children. Where only one tree has a node,
// the merged tree gets a copy of that node's entire subtree (nothing in the other tree to add to it).
//
// The result is a brand-new tree: it shares no nodes with either input, and the inputs are left unchanged.
// An explicit stack replaces recursion so that very deep trees cannot overflow it. A value sum that overflows
// int64 returns ErrOverflow.
//
// Time Complexity: O(min(n, m)) to combine, plus O(size of the larger leftover subtrees) to copy them:
// O(n + m) in the worst case
// Space Complexity: O(h) for the stack, plus the output
func MergeTrees(first, second *TreeNode) (*TreeNode, error) {
	if first == nil || second == nil {
		if first != nil {
			return copyTree(first), nil
		}
		return copyTree(second), nil
	}
	sum, err := addExact(first.val, second.val)
	if err != nil {
		return nil, err
	}
	root := &TreeNode{val: sum}
	stack := [][3]*TreeNode{{first, second, root}}
	for len(stack) > 0 {
		triple := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		a, b, merged := triple[0], triple[1], triple[2]

		if a.left != nil && b.left != nil {
			s, err := addExact(a.left.val, b.left.val)
			if err != nil {
				return nil, err
			}
			merged.left = &TreeNode{val: s}
			stack = append(stack, [3]*TreeNode{a.left, b.left, merged.left})
		} else if a.left != nil || b.left != nil {
			if a.left != nil {
				merged.left = copyTree(a.left)
			} else {
				merged.left = copyTree(b.left)
			}
		}

		if a.right != nil && b.right != nil {
			s, err := addExact(a.right.val, b.right.val)
			if err != nil {
				return nil, err
			}
			merged.right = &TreeNode{val: s}
			stack = append(stack, [3]*TreeNode{a.right, b.right, merged.right})
		} else if a.right != nil || b.right != nil {
			if a.right != nil {
				merged.right = copyTree(a.right)
			} else {
				merged.right = copyTree(b.right)
			}
		}
	}
	return root, nil
}

// ValuesByPath is an independent view of a tree: {path: value}, where a path is a string of 'L' and 'R' moves
// from the root ("" is the root itself).
func ValuesByPath(root *TreeNode) map[string]int64 {
	mapping := map[string]int64{}
	type entry struct {
		path string
		node *TreeNode
	}
	var stack []entry
	if root != nil {
		stack = append(stack, entry{"", root})
	}
	for len(stack) > 0 {
		cur := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		mapping[cur.path] = cur.node.val
		if cur.node.left != nil {
			stack = append(stack, entry{cur.path + "L", cur.node.left})
		}
		if cur.node.right != nil {
			stack = append(stack, entry{cur.path + "R", cur.node.right})
		}
	}
	return mapping
}

// Nested is a nested {value, left, right} spec (Java used Object[] triples); nil is an empty side.
type Nested struct {
	Val   int64
	Left  *Nested
	Right *Nested
}

// FromNested builds a tree from a nested spec. Meant for small test trees (recursive).
func FromNested(spec *Nested) *TreeNode {
	if spec == nil {
		return nil
	}
	return &TreeNode{val: spec.Val, left: FromNested(spec.Left), right: FromNested(spec.Right)}
}

// ToNested is the inverse of FromNested, comparable with reflect.DeepEqual.
func ToNested(root *TreeNode) *Nested {
	if root == nil {
		return nil
	}
	return &Nested{Val: root.val, Left: ToNested(root.left), Right: ToNested(root.right)}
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

// n is shorthand for a nested spec {value, left, right}.
func n(value int64, left, right *Nested) *Nested {
	return &Nested{Val: value, Left: left, Right: right}
}

func same(x, y *Nested) bool {
	return reflect.DeepEqual(x, y)
}

func show(nested *Nested) string {
	if nested == nil {
		return "None"
	}
	return fmt.Sprintf("(%d, %s, %s)", nested.Val, show(nested.Left), show(nested.Right))
}

func collect(root *TreeNode) []*TreeNode {
	var nodes []*TreeNode
	var stack []*TreeNode
	if root != nil {
		stack = append(stack, root)
	}
	for len(stack) > 0 {
		node := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		nodes = append(nodes, node)
		if node.left != nil {
			stack = append(stack, node.left)
		}
		if node.right != nil {
			stack = append(stack, node.right)
		}
	}
	return nodes
}

func randomTree(rng *rand.Rand, size int) *TreeNode {
	if size == 0 {
		return nil
	}
	root := &TreeNode{val: int64(rng.Intn(19) - 9)}
	nodes := []*TreeNode{root}
	for i := 0; i < size-1; i++ {
		for {
			parent := nodes[rng.Intn(len(nodes))]
			goLeft := rng.Intn(2) == 0
			slot := &parent.right
			if goLeft {
				slot = &parent.left
			}
			if *slot == nil {
				node := &TreeNode{val: int64(rng.Intn(19) - 9)}
				*slot = node
				nodes = append(nodes, node)
				break
			}
		}
	}
	return root
}

// merge runs MergeTrees and panics on an unexpected error.
func merge(a, b *TreeNode) *TreeNode {
	m, err := MergeTrees(a, b)
	if err != nil {
		panic(err)
	}
	return m
}

func main() {
	a := FromNested(n(1, n(3, n(5, nil, nil), nil), n(2, nil, nil)))
	b := FromNested(n(2, n(1, nil, n(4, nil, nil)), n(3, nil, n(7, nil, nil))))
	merged := merge(a, b)
	expected := n(3, n(4, n(5, nil, nil), n(4, nil, nil)), n(5, nil, n(7, nil, nil)))
	check(1, same(ToNested(merged), expected),
		"overlapping trees: values add, one-sided positions are copied | Expected: "+show(expected)+
			", Got: "+show(ToNested(merged)))

	check(2, merge(nil, nil) == nil, "two empty trees")
	only := FromNested(n(4, n(2, nil, nil), nil))
	ok := same(ToNested(merge(only, nil)), ToNested(only)) &&
		same(ToNested(only), ToNested(merge(nil, only)))
	check(3, ok, "merging with an empty tree gives a copy of the other")

	leftOnly := FromNested(n(1, n(2, n(3, nil, nil), nil), nil))
	rightOnly := FromNested(n(10, nil, n(20, nil, n(30, nil, nil))))
	result := ToNested(merge(leftOnly, rightOnly))
	check(4, same(result, n(11, n(2, n(3, nil, nil), nil), n(20, nil, n(30, nil, nil)))),
		"trees that only overlap at the root keep each other's branches | Got: "+show(result))

	snapshotA := ToNested(a)
	snapshotB := ToNested(b)
	merged = merge(a, b)
	inputNodes := map[*TreeNode]struct{}{}
	for _, node := range collect(a) {
		inputNodes[node] = struct{}{}
	}
	for _, node := range collect(b) {
		inputNodes[node] = struct{}{}
	}
	shared := 0
	for _, node := range collect(merged) {
		if _, found := inputNodes[node]; found {
			shared++
		}
	}
	check(5, same(ToNested(a), snapshotA) && same(ToNested(b), snapshotB) && shared == 0,
		fmt.Sprintf("the inputs are unchanged and no node is shared with them | Shared: %d", shared))

	mutating := merge(only, nil)
	mutating.val = 999
	check(6, only.val == 4, "even a one-sided merge returns a copy: editing it does not touch the input")

	twin := FromNested(n(1, n(2, nil, nil), n(3, nil, nil)))
	result = ToNested(merge(twin, twin))
	check(7, same(result, n(2, n(4, nil, nil), n(6, nil, nil))),
		"merging a tree with itself doubles every value | Got: "+show(result))

	rng := rand.New(rand.NewSource(138))
	bad := 0
	for round := 0; round < 800; round++ {
		first := randomTree(rng, rng.Intn(13))
		second := randomTree(rng, rng.Intn(13))
		pathsA := ValuesByPath(first)
		pathsB := ValuesByPath(second)
		expectedPaths := map[string]int64{}
		for path, v := range pathsA {
			expectedPaths[path] = v + pathsB[path]
		}
		for path, v := range pathsB {
			expectedPaths[path] = v + pathsA[path]
		}
		if !maps.Equal(ValuesByPath(merge(first, second)), expectedPaths) {
			bad++
		}
	}
	check(8, bad == 0, "800 seeded random pairs: the merged tree has a node at every position either input has, "+
		fmt.Sprintf("holding the sum | Bad: %d", bad))

	length := 60000
	chainA := NewTreeNode(1)
	chainB := NewTreeNode(2)
	nodeA := chainA
	nodeB := chainB
	for i := 0; i < length; i++ {
		nodeA.left = NewTreeNode(1)
		nodeB.left = NewTreeNode(2)
		nodeA = nodeA.left
		nodeB = nodeB.left
	}
	merged = merge(chainA, chainB)
	depth := 0
	walker := merged
	for walker.left != nil {
		depth++
		walker = walker.left
	}
	check(9, depth == length && walker.val == 3, "two chains of 60000 nodes merge without recursion")

	if failures > 0 {
		os.Exit(1)
	}
}
