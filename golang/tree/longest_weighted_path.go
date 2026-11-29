//go:build ignore

// This problem was asked by Uber.
//
// Given a tree where each edge has a weight, compute the length of the
// longest path in the tree.
//
// For example, given the following tree:
//
//    a
//   /|\
//  b c d
//     / \
//    e   f
//   / \
//  g   h
//
// and the weights: a-b: 3, a-c: 5, a-d: 8, d-e: 2, d-f: 4, e-g: 1, e-h: 1,
// the longest path would be c -> a -> d -> f, with a length of 17.
//
// The path does not have to pass through the root, and each node can have
// any amount of children
//
// (Unlike `max_path_sum_two_nodes.go`, this tree is n-ary and the weights
// sit on the edges, not the nodes.)

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
	"strconv"
)

// Node is an n-ary tree node; each child hangs off an edge with a weight.
type Node struct {
	Name     string
	Children []Edge // (child node, edge weight) pairs
}

// NewNode creates a node with no children.
func NewNode(name string) *Node { return &Node{Name: name} }

// Add attaches child via an edge of the given weight and returns the receiver.
func (n *Node) Add(child *Node, weight int64) *Node {
	n.Children = append(n.Children, Edge{Child: child, Weight: weight})
	return n
}

// Edge is a weighted edge to a child node.
type Edge struct {
	Child  *Node
	Weight int64
}

// EdgeSpec is a (parent, child, weight) triple used by Build.
type EdgeSpec struct {
	Parent string
	Child  string
	Weight int64
}

// Sentinel errors, mirroring the Java exception types.
var (
	ErrNegativeWeight = errors.New("edge weights must be non-negative") // IllegalArgumentException
	ErrOverflow       = errors.New("long overflow")                     // ArithmeticException
)

// addExact is Math.addExact for int64: it returns ErrOverflow instead of wrapping.
func addExact(a, b int64) (int64, error) {
	if (b > 0 && a > math.MaxInt64-b) || (b < 0 && a < math.MinInt64-b) {
		return 0, ErrOverflow
	}
	return a + b, nil
}

// LongestPath: the longest path in a tree bends at exactly one "top" node, where it joins the two deepest
// branches hanging below that node. So for each node, compute the longest downward path from it, and consider
// (largest branch + second-largest branch) as a candidate for the global answer, where a branch's length is its
// edge weight plus the child's own longest downward path. The best candidate over all nodes is the answer.
//
// Edge weights must be non-negative (with negative weights the longest path may be a single node, which this
// does not model); a negative weight returns ErrNegativeWeight. An empty tree (nil) or a single node has
// length 0. Iterative post-order, so deep trees don't overflow the stack. Lengths are kept in int64 and
// summed with addExact, so an overflow returns ErrOverflow instead of wrapping.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func LongestPath(root *Node) (int64, error) {
	if root == nil {
		return 0, nil
	}

	down := map[*Node]int64{} // node -> longest downward path starting at it
	var best int64
	var order []*Node
	stack := []*Node{root}
	for len(stack) > 0 {
		node := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		order = append(order, node)
		for _, edge := range node.Children {
			if edge.Weight < 0 {
				return 0, ErrNegativeWeight
			}
			stack = append(stack, edge.Child)
		}
	}

	for i := len(order) - 1; i >= 0; i-- { // children are processed before parents
		node := order[i]
		var largest, second int64
		for _, edge := range node.Children {
			branch, err := addExact(edge.Weight, down[edge.Child])
			if err != nil {
				return 0, err
			}
			if branch > largest {
				second = largest
				largest = branch
			} else if branch > second {
				second = branch
			}
		}
		down[node] = largest
		total, err := addExact(largest, second)
		if err != nil {
			return 0, err
		}
		best = max(best, total)
	}
	return best, nil
}

// Build builds a tree from (parent, child, weight) triples.
func Build(edges []EdgeSpec, rootName string) *Node {
	nodes := map[string]*Node{rootName: NewNode(rootName)}
	for _, edge := range edges {
		if _, ok := nodes[edge.Child]; !ok {
			nodes[edge.Child] = NewNode(edge.Child)
		}
		nodes[edge.Parent].Add(nodes[edge.Child], edge.Weight)
	}
	return nodes[rootName]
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

func e(parent, child string, weight int64) EdgeSpec {
	return EdgeSpec{Parent: parent, Child: child, Weight: weight}
}

// run calls LongestPath and panics on an unexpected error.
func run(root *Node) int64 {
	r, err := LongestPath(root)
	if err != nil {
		panic(err)
	}
	return r
}

func main() {
	promptEdges := []EdgeSpec{e("a", "b", 3), e("a", "c", 5), e("a", "d", 8), e("d", "e", 2),
		e("d", "f", 4), e("e", "g", 1), e("e", "h", 1)}
	result := run(Build(promptEdges, "a"))
	check(1, result == 17, fmt.Sprintf("prompt example (c -> a -> d -> f) | Expected: 17, Got: %d", result))

	result = run(Build([]EdgeSpec{e("a", "b", 6)}, "a"))
	check(2, result == 6, fmt.Sprintf("single edge | Expected: 6, Got: %d", result))

	check(3, run(NewNode("x")) == 0, "single node | Expected: 0")
	check(4, run(nil) == 0, "empty tree | Expected: 0")

	// The best path bends at a deep node and never touches the root: p and q hang below y with heavy edges,
	// while the root's own branches are tiny.
	deepEdges := []EdgeSpec{e("r", "x", 1), e("x", "y", 1), e("y", "p", 10), e("y", "q", 10),
		e("r", "z", 1)}
	result = run(Build(deepEdges, "r"))
	check(5, result == 20, fmt.Sprintf("path that bends below the root (p-y-q) | Expected: 20, Got: %d", result))

	// A plain chain: the whole chain is the path.
	chain := []EdgeSpec{e("a", "b", 2), e("b", "c", 3), e("c", "d", 4)}
	result = run(Build(chain, "a"))
	check(6, result == 9, fmt.Sprintf("chain | Expected: 9, Got: %d", result))

	// A star: the two heaviest spokes win.
	star := []EdgeSpec{e("hub", "s1", 4), e("hub", "s2", 9), e("hub", "s3", 7), e("hub", "s4", 1)}
	result = run(Build(star, "hub"))
	check(7, result == 16, fmt.Sprintf("star graph: two heaviest spokes | Expected: 16, Got: %d", result))

	if _, err := LongestPath(Build([]EdgeSpec{e("a", "b", -1)}, "a")); errors.Is(err, ErrNegativeWeight) {
		check(8, true, "negative weight returns ErrNegativeWeight")
	} else {
		check(8, false, fmt.Sprintf("negative weight | Expected: ErrNegativeWeight, Got: %v", err))
	}

	// Deep tree (10,000-node chain) must not overflow the stack.
	var longChain []EdgeSpec
	for i := 0; i < 10000; i++ {
		longChain = append(longChain, e(strconv.Itoa(i), strconv.Itoa(i+1), 1))
	}
	result = run(Build(longChain, "0"))
	check(9, result == 10000, fmt.Sprintf("10,000-edge chain works without recursion | Expected: 10000, Got: %d", result))

	if failures > 0 {
		os.Exit(1)
	}
}
