//go:build ignore

// This problem was asked by Uber.
//
// Given a binary tree and an integer k, return whether there exists a root-to-leaf path that sums up to k.
//
// For example, given k = 18 and the following binary tree:
//
// ```
//     8
//    / \
//   4   13
//  / \   \
// 2   6   19
// ```
//
// Return True since the path 8 -> 4 -> 6 sums to 18

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// Node is a binary tree node.
type Node struct {
	Val   int
	Left  *Node
	Right *Node
}

// NewNode creates a leaf node.
func NewNode(val int) *Node {
	return &Node{Val: val}
}

// NewNodeWithChildren creates a node with the given children.
func NewNodeWithChildren(val int, left, right *Node) *Node {
	return &Node{Val: val, Left: left, Right: right}
}

type frame struct {
	node  *Node
	total int64
}

// HasPathSum does a depth-first search carrying the sum of the path so far
// (iteratively, so a very deep tree cannot overflow the stack). The sum is only
// tested at a LEAF, a node with no children, because the path must run all the
// way from the root down to a leaf: for [8, 4] with k = 12, 8 -> 4 is a path to
// the node 4, but 4 is not a leaf if it has children. Values may be negative,
// so a partial sum above k proves nothing and nothing is pruned. An empty tree
// has no paths, so false. Path sums are accumulated in an int64.
//
// Time Complexity: O(n)
// Space Complexity: O(h) for height h
func HasPathSum(root *Node, k int64) bool {
	if root == nil {
		return false
	}
	stack := []frame{{root, int64(root.Val)}}
	for len(stack) > 0 {
		f := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		node := f.node
		total := f.total
		if node.Left == nil && node.Right == nil {
			if total == k {
				return true
			}
			continue
		}
		if node.Left != nil {
			stack = append(stack, frame{node.Left, total + int64(node.Left.Val)})
		}
		if node.Right != nil {
			stack = append(stack, frame{node.Right, total + int64(node.Right.Val)})
		}
	}
	return false
}

// LeafPathSums is an independent oracle: recursively list the sum of every
// root-to-leaf path (for shallow trees).
func LeafPathSums(root *Node) []int64 {
	sums := []int64{}
	if root == nil {
		return sums
	}
	if root.Left == nil && root.Right == nil {
		sums = append(sums, int64(root.Val))
		return sums
	}
	for _, child := range []*Node{root.Left, root.Right} {
		for _, s := range LeafPathSums(child) {
			sums = append(sums, int64(root.Val)+s)
		}
	}
	return sums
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

func randomTree(rng *rand.Rand, depth int) *Node {
	if depth == 0 || rng.Float64() < 0.2 {
		return nil
	}
	val := rng.Intn(15) - 5
	left := randomTree(rng, depth-1)
	right := randomTree(rng, depth-1)
	return NewNodeWithChildren(val, left, right)
}

func main() {
	tree := NewNodeWithChildren(8, NewNodeWithChildren(4, NewNode(2), NewNode(6)),
		NewNodeWithChildren(13, nil, NewNode(19)))
	ks := []int64{18, 14, 40, 8, 12, 21, 0, 27}
	expected := []bool{true, true, true, false, false, false, false, false}
	allMatch := true
	var got strings.Builder
	for i := range ks {
		r := HasPathSum(tree, ks[i])
		allMatch = allMatch && r == expected[i]
		fmt.Fprintf(&got, "%d=%t ", ks[i], r)
	}
	check(1, HasPathSum(tree, 18), fmt.Sprintf("prompt example: 8 -> 4 -> 6 sums to 18 | Got: %t", HasPathSum(tree, 18)))
	sorted := slices.Clone(LeafPathSums(tree))
	slices.Sort(sorted)
	check(2, allMatch && slices.Equal(sorted, []int64{14, 18, 40}),
		"the root-to-leaf sums are exactly 14, 18, 40; partial paths (8, 12, 21, 27) do not count | Got: "+got.String())

	check(3, !HasPathSum(nil, 0), "an empty tree has no path")
	check(4, HasPathSum(NewNode(5), 5) && !HasPathSum(NewNode(5), 4), "a single node is a root-to-leaf path")

	tree = NewNodeWithChildren(1, NewNodeWithChildren(-2, NewNode(1), NewNode(3)),
		NewNodeWithChildren(-3, NewNode(-2), nil))
	check(5, HasPathSum(tree, -4) && HasPathSum(tree, 2) && !HasPathSum(tree, -1),
		"negative values: 1 + -3 + -2 = -4 and 1 + -2 + 3 = 2 (no pruning on partial sums)")

	lopsided := NewNodeWithChildren(10, NewNode(5), nil)
	check(6, HasPathSum(lopsided, 15) && !HasPathSum(lopsided, 10),
		"a node with one child is not a leaf, so 10 alone does not count")

	testNumber := 6
	rng := rand.New(rand.NewSource(194))

	testNumber++
	bad := 0
	firstBad := ""
	for round := 0; round < 1500; round++ {
		random := randomTree(rng, rng.Intn(7))
		sums := map[int64]bool{}
		for _, s := range LeafPathSums(random) {
			sums[s] = true
		}
		for k := -20; k < 40; k += 3 {
			if HasPathSum(random, int64(k)) != sums[int64(k)] {
				if bad == 0 {
					keys := make([]int64, 0, len(sums))
					for s := range sums {
						keys = append(keys, s)
					}
					slices.Sort(keys)
					firstBad = fmt.Sprintf("k=%d sums=%v", k, keys)
				}
				bad++
			}
		}
	}
	check(testNumber, bad == 0, fmt.Sprintf("1500 seeded random trees x 20 targets agree with the set of all path sums | Bad: %d %s",
		bad, firstBad))

	testNumber++
	n := 100_000
	root := NewNode(1)
	node := root
	for i := 0; i < n-1; i++ {
		node.Left = NewNode(1)
		node = node.Left
	}
	check(testNumber, HasPathSum(root, int64(n)) && !HasPathSum(root, int64(n-1)),
		fmt.Sprintf("a chain %d nodes deep (no recursion limit)", n))

	// Extra: sums beyond the int32 range are handled exactly.
	testNumber++
	big := NewNodeWithChildren(math.MaxInt32, NewNode(math.MaxInt32), nil)
	check(testNumber, HasPathSum(big, 2*int64(math.MaxInt32)) && !HasPathSum(big, -2),
		"path sums beyond the int range do not wrap around")

	if failures > 0 {
		os.Exit(1)
	}
}
