//go:build ignore

// This problem was asked by Adobe.
//
// You are given a tree with an even number of nodes. Consider each connection
// between a parent and child node to be an "edge". You would like to remove
// some of these edges, such that the disconnected subtrees that remain each
// have an even number of nodes.
//
// For example, suppose your input was the following tree:
//
//    1
//   / \
//  2   3
//     / \
//    4   5
//  / | \
// 6  7  8
//
// In this case, removing the edge (3, 4) satisfies our requirement.
//
// Write a function that returns the maximum number of edges you can remove
// while still satisfying this requirement.

package main

import (
	"errors"
	"fmt"
	"math/bits"
	"math/rand"
	"os"
)

// Node is a tree node with any number of children (the prompt's node 4 has three).
type Node struct {
	Val      int
	Children []*Node
}

// NewNode returns a node holding val; the children slice is copied.
func NewNode(val int, children ...*Node) *Node {
	return &Node{Val: val, Children: append([]*Node{}, children...)}
}

var errOddNodes = errors.New("the tree must have an even number of nodes")

// MaxRemovableEdges: removing the edge between a node and its parent cuts off that node's entire subtree, so
// the piece is even exactly when the subtree size is even. The remaining part is then even too (the total is
// even), and the argument repeats inside each piece. So an edge may be removed exactly when the subtree below
// it has an even number of nodes, and ALL such edges can be removed together: every piece left is the subtree
// of an "even" node minus the subtrees of the even nodes beneath it, which is even minus even. The answer is
// therefore the number of non-root nodes with an even subtree size.
//
// Subtree sizes come from one iterative post-order pass. Returns an error if the tree has an odd number of
// nodes (no valid removal exists at all). An empty tree (nil) has 0 removable edges.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func MaxRemovableEdges(root *Node) (int, error) {
	if root == nil {
		return 0, nil
	}
	var order []*Node
	stack := []*Node{root}
	for len(stack) > 0 {
		node := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		order = append(order, node)
		stack = append(stack, node.Children...)
	}
	size := map[*Node]int{}
	for i := len(order) - 1; i >= 0; i-- { // children before parents
		node := order[i]
		total := 1
		for _, child := range node.Children {
			total += size[child]
		}
		size[node] = total
	}
	if size[root]%2 != 0 {
		return 0, errOddNodes
	}
	count := 0
	for _, node := range order {
		if node != root && size[node]%2 == 0 {
			count++
		}
	}
	return count, nil
}

// MaxRemovableEdgesBySubsets is an independent oracle for small trees: try every subset of edges to remove
// and keep the biggest one for which every remaining piece has an even number of nodes.
func MaxRemovableEdgesBySubsets(root *Node) (int, error) {
	var nodes []*Node
	var edges [][2]*Node
	var stack []*Node
	if root != nil {
		stack = append(stack, root)
	}
	for len(stack) > 0 {
		node := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		nodes = append(nodes, node)
		for _, child := range node.Children {
			edges = append(edges, [2]*Node{node, child})
			stack = append(stack, child)
		}
	}
	if len(nodes)%2 != 0 {
		return 0, errors.New("odd")
	}
	index := map[*Node]int{}
	for i, node := range nodes {
		index[node] = i
	}
	best := 0
	for mask := int64(0); mask < int64(1)<<len(edges); mask++ {
		parent := make([]int, len(nodes))
		for i := range parent {
			parent[i] = i
		}
		for i := range edges {
			if mask>>i&1 == 0 { // edge kept
				parent[find(parent, index[edges[i][0]])] = find(parent, index[edges[i][1]])
			}
		}
		pieces := make([]int, len(nodes))
		for i := range nodes {
			pieces[find(parent, i)]++
		}
		allEven := true
		for _, count := range pieces {
			if count%2 != 0 {
				allEven = false
				break
			}
		}
		if allEven {
			best = max(best, bits.OnesCount64(uint64(mask)))
		}
	}
	return best, nil
}

func find(parent []int, x int) int {
	current := x
	for parent[current] != current {
		parent[current] = parent[parent[current]]
		current = parent[current]
	}
	return current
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

func randomTree(rng *rand.Rand, size int) *Node {
	nodes := []*Node{NewNode(0)}
	for value := 1; value < size; value++ {
		child := NewNode(value)
		parent := nodes[rng.Intn(len(nodes))]
		parent.Children = append(parent.Children, child)
		nodes = append(nodes, child)
	}
	return nodes[0]
}

// removable and subsets are for inputs known to be valid.
func removable(root *Node) int {
	count, err := MaxRemovableEdges(root)
	if err != nil {
		panic(err)
	}
	return count
}

func subsets(root *Node) int {
	count, err := MaxRemovableEdgesBySubsets(root)
	if err != nil {
		panic(err)
	}
	return count
}

func main() {
	n6 := NewNode(6)
	n7 := NewNode(7)
	n8 := NewNode(8)
	n4 := NewNode(4, n6, n7, n8)
	n5 := NewNode(5)
	n2 := NewNode(2)
	n3 := NewNode(3, n4, n5)
	root := NewNode(1, n2, n3)
	result := removable(root)
	check(1, result == 2 && subsets(root) == 2,
		fmt.Sprintf("prompt tree: the edges (3, 4) AND (1, 3) can both go (the prompt only mentions the first) | Expected: 2, Got: %d",
			result))

	check(2, removable(NewNode(1, NewNode(2))) == 0,
		"two nodes: the single edge would leave two odd pieces")
	check(3, removable(nil) == 0, "empty tree")

	path := NewNode(1, NewNode(2, NewNode(3, NewNode(4))))
	check(4, removable(path) == 1 && subsets(path) == 1,
		"a path of four: cut it in the middle")

	var leaves []*Node
	for i := 1; i <= 5; i++ {
		leaves = append(leaves, NewNode(i))
	}
	star := NewNode(0, leaves...)
	check(5, removable(star) == 0, "a star with five leaves (6 nodes): no edge leaves two even pieces")

	_, err := MaxRemovableEdges(NewNode(1, NewNode(2), NewNode(3)))
	check(6, err != nil, "an odd number of nodes returns an error")

	rng := rand.New(rand.NewSource(151))
	sizes := []int{2, 4, 6, 8, 10}
	var bad []int
	positive := 0
	for round := 0; round < 300; round++ {
		tree := randomTree(rng, sizes[rng.Intn(len(sizes))])
		got := removable(tree)
		if got > 0 {
			positive++
		}
		if got != subsets(tree) {
			bad = append(bad, got)
		}
	}
	check(7, len(bad) == 0 && positive > 100,
		fmt.Sprintf("300 seeded random trees of 2-10 nodes match trying every subset of edges (%d allow at least one removal) | Bad: %v",
			positive, bad[:min(3, len(bad))]))

	deep := NewNode(0)
	walker := deep
	for value := 1; value < 100_000; value++ {
		next := NewNode(value)
		walker.Children = append(walker.Children, next)
		walker = next
	}
	deepResult := removable(deep)
	check(8, deepResult == 49_999, fmt.Sprintf("a 100000-node chain (no recursion): every second edge, 49999 of them | Got: %d",
		deepResult))

	if failures > 0 {
		os.Exit(1)
	}
}
