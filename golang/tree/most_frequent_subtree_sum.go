//go:build ignore

// This problem was asked by Apple.
//
// Given the root of a binary tree, find the most frequent subtree sum. The
// subtree sum of a node is the sum of all values under a node, including
// the node itself.
//
// For example, given the following tree:
//
//   5
//  / \
// 2  -5
//
// Return 2 as it occurs twice: once as the left leaf, and once as the sum
// of 2 + 5 - 5

package main

import (
	"fmt"
	"maps"
	"math"
	"math/rand"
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

// SubtreeSumCounts: one post-order pass: a node's subtree sum is its value plus its children's subtree sums,
// so each sum is computed once from already-known child results and tallied in a map (sum -> count).
// Iterative, so a deeply skewed tree can't overflow the stack. Sums are int64 (no overflow for any tree that
// fits in memory).
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func SubtreeSumCounts(root *Node) map[int64]int {
	counts := map[int64]int{}
	if root == nil {
		return counts
	}

	type frame struct {
		node         *Node
		childrenDone bool
	}
	sums := map[*Node]int64{} // node -> its subtree sum
	stack := []frame{{root, false}}
	for len(stack) > 0 {
		f := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		if !f.childrenDone {
			stack = append(stack, frame{f.node, true})
			for _, child := range []*Node{f.node.left, f.node.right} {
				if child != nil {
					stack = append(stack, frame{child, false})
				}
			}
		} else {
			total := int64(f.node.val)
			for _, child := range []*Node{f.node.left, f.node.right} {
				if child != nil {
					total += sums[child]
					delete(sums, child)
				}
			}
			sums[f.node] = total
			counts[total]++
		}
	}
	return counts
}

// MostFrequentSubtreeSums returns all subtree sums tied for the highest frequency, sorted ascending
// (empty slice for an empty tree).
func MostFrequentSubtreeSums(root *Node) []int64 {
	counts := SubtreeSumCounts(root)
	best := []int64{}
	if len(counts) == 0 {
		return best
	}
	top := 0
	for _, c := range counts {
		top = max(top, c)
	}
	for sum, c := range counts {
		if c == top {
			best = append(best, sum)
		}
	}
	slices.Sort(best)
	return best
}

// MostFrequentSubtreeSum returns the most frequent subtree sum; if several sums tie, the smallest is returned
// (use MostFrequentSubtreeSums for all of them). ok is false for an empty tree.
func MostFrequentSubtreeSum(root *Node) (sum int64, ok bool) {
	best := MostFrequentSubtreeSums(root)
	if len(best) == 0 {
		return 0, false
	}
	return best[0], true
}

// SubtreeSumCountsBruteForce is an independent oracle: for every node, re-walk its whole subtree (O(n^2)).
// Recursive, so for shallow trees.
func SubtreeSumCountsBruteForce(root *Node) map[int64]int {
	counts := map[int64]int{}
	for _, node := range nodesOf(root) {
		var total int64
		for _, v := range valuesUnder(node) {
			total += int64(v)
		}
		counts[total]++
	}
	return counts
}

func valuesUnder(node *Node) []int32 {
	if node == nil {
		return nil
	}
	values := []int32{node.val}
	values = append(values, valuesUnder(node.left)...)
	values = append(values, valuesUnder(node.right)...)
	return values
}

func nodesOf(node *Node) []*Node {
	if node == nil {
		return nil
	}
	nodes := []*Node{node}
	nodes = append(nodes, nodesOf(node.left)...)
	nodes = append(nodes, nodesOf(node.right)...)
	return nodes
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
	if depth == 0 || rng.Float64() < 0.25 {
		return nil
	}
	val := int32(rng.Intn(7) - 3)
	left := randomTree(rng, depth-1)
	right := randomTree(rng, depth-1)
	return NewNodeWithChildren(val, left, right)
}

// showOpt renders an optional sum the way Java prints a Long (null for absent).
func showOpt(v int64, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprintf("%d", v)
}

func main() {
	tree := NewNodeWithChildren(5, NewNode(2), NewNode(-5))
	result, ok := MostFrequentSubtreeSum(tree)
	check(1, ok && result == 2, "prompt example | Expected: 2, Got: "+showOpt(result, ok))

	counts := SubtreeSumCounts(tree)
	expectedCounts := map[int64]int{2: 2, -5: 1}
	check(2, maps.Equal(counts, expectedCounts), fmt.Sprintf("tally is {2: 2, -5: 1} | Got: %v", counts))

	_, emptyOk := MostFrequentSubtreeSum(nil)
	check(3, !emptyOk && len(MostFrequentSubtreeSums(nil)) == 0, "empty tree")
	single, singleOk := MostFrequentSubtreeSum(NewNode(9))
	check(4, singleOk && single == 9, "single node")

	//      1
	//     / \
	//    2   3        sums: 2, 3, 6 each once -> tie, smallest wins
	tie := NewNodeWithChildren(1, NewNode(2), NewNode(3))
	tieSingle, tieOk := MostFrequentSubtreeSum(tie)
	good := slices.Equal(MostFrequentSubtreeSums(tie), []int64{2, 3, 6}) && tieOk && tieSingle == 2
	check(5, good, fmt.Sprintf("ties: all returned sorted, single call returns the smallest | Got: %v", MostFrequentSubtreeSums(tie)))

	//       3
	//      / \
	//     1   2
	//    /     \
	//   -1      -2     sums: -1, 0, -2, 0, 3 -> 0 twice
	tree = NewNodeWithChildren(3, NewNodeWithChildren(1, NewNode(-1), nil), NewNodeWithChildren(2, nil, NewNode(-2)))
	result, ok = MostFrequentSubtreeSum(tree)
	check(6, ok && result == 0, "zero sums from two branches | Expected: 0, Got: "+showOpt(result, ok))

	var chain *Node
	for i := 0; i < 5000; i++ {
		chain = NewNodeWithChildren(1, chain, nil)
	}
	counts = SubtreeSumCounts(chain)
	check(7, len(counts) == 5000 && counts[5000] == 1,
		fmt.Sprintf("5000-deep chain without recursion | distinct sums: %d", len(counts)))

	rng := rand.New(rand.NewSource(19))
	bad := 0
	for round := 0; round < 300; round++ {
		root := randomTree(rng, 5)
		if !maps.Equal(SubtreeSumCounts(root), SubtreeSumCountsBruteForce(root)) {
			bad++
		}
	}
	check(8, bad == 0, fmt.Sprintf("300 seeded random trees match the O(n^2) oracle | Bad: %d", bad))

	// Extra: values near the int limits must not overflow the sums.
	extreme := NewNodeWithChildren(math.MaxInt32, NewNode(math.MaxInt32), NewNode(math.MaxInt32))
	extremeCounts := SubtreeSumCounts(extreme)
	check(9, extremeCounts[math.MaxInt32] == 2 && extremeCounts[3*math.MaxInt32] == 1,
		fmt.Sprintf("sums beyond the int range are kept exactly | Got: %v", extremeCounts))

	if failures > 0 {
		os.Exit(1)
	}
}
