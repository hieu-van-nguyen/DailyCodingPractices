//go:build ignore

// This problem was asked by Google.
//
// Given the root to a binary tree, implement serialize(root), which
// serializes the tree into a string, and deserialize(s), which deserializes
// the string back into the tree.
//
// For example, given the following Node struct (Go version)
//
// type Node struct {
//     Val   string
//     Left  *Node
//     Right *Node
// }
//
// func NewNodeWithChildren(val any, left, right *Node) *Node { ... }
//
// The following test should pass:
//
// node := NewNodeWithChildren("root", NewNodeWithChildren("left", NewNode("left.left"), nil), NewNode("right"))
// Deserialize(Serialize(node)).Left.Left.Val == "left.left"

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// Node is a binary tree node.
type Node struct {
	// Val is always the string form of the value passed in (like the Python Node, which stores str(val)).
	Val   string
	Left  *Node
	Right *Node
}

// NewNode creates a leaf node holding the string form of val.
func NewNode(val any) *Node {
	return &Node{Val: fmt.Sprint(val)}
}

// NewNodeWithChildren creates a node holding the string form of val with the given children.
func NewNodeWithChildren(val any, left, right *Node) *Node {
	return &Node{Val: fmt.Sprint(val), Left: left, Right: right}
}

// Serialize encodes a tree to a single comma-separated string using a
// level-order (BFS) traversal, writing the literal "None" for every missing
// child. The empty tree is "None". Values must not contain commas and must not
// be the literal "None" (below the root), or they would be indistinguishable
// from the delimiter / the marker.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func Serialize(root *Node) string {
	if root == nil {
		return "None"
	}

	nodes := []string{}
	pending := []*Node{root} // queue as a slice with a head index (it holds nil placeholders too)
	head := 0
	for head < len(pending) {
		node := pending[head]
		head++
		if node == nil {
			nodes = append(nodes, "None")
			continue
		}
		nodes = append(nodes, node.Val)
		pending = append(pending, node.Left, node.Right)
	}
	return strings.Join(nodes, ",")
}

// Deserialize decodes a string produced by Serialize back into a binary tree.
// The first value is the root; then nodes are processed in the same
// level-order, each consuming the next two values as its left and right child
// ("None" meaning no child; running out of values also means no child). "None"
// and the empty string give an empty tree (nil). Empty fields between commas
// are ignored.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func Deserialize(s string) *Node {
	if s == "None" {
		return nil
	}

	values := []string{}
	for _, v := range strings.Split(s, ",") {
		if v != "" {
			values = append(values, v)
		}
	}
	if len(values) == 0 {
		return nil
	}

	next := 0
	root := NewNode(values[next])
	next++
	q := []*Node{root}

	for len(q) > 0 {
		node := q[0]
		q = q[1:]

		leftVal := "None"
		if next < len(values) {
			leftVal = values[next]
			next++
		}
		if leftVal != "None" {
			node.Left = NewNode(leftVal)
			q = append(q, node.Left)
		} else {
			node.Left = nil
		}

		rightVal := "None"
		if next < len(values) {
			rightVal = values[next]
			next++
		}
		if rightVal != "None" {
			node.Right = NewNode(rightVal)
			q = append(q, node.Right)
		} else {
			node.Right = nil
		}
	}

	return root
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

// sameTree is an iterative structural equality (values and shape).
func sameTree(a, b *Node) bool {
	stack := [][2]*Node{{a, b}}
	for len(stack) > 0 {
		pair := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		if pair[0] == nil || pair[1] == nil {
			if pair[0] != pair[1] {
				return false
			}
			continue
		}
		if pair[0].Val != pair[1].Val {
			return false
		}
		stack = append(stack, [2]*Node{pair[0].Left, pair[1].Left})
		stack = append(stack, [2]*Node{pair[0].Right, pair[1].Right})
	}
	return true
}

func randomTree(rng *rand.Rand, depth int) *Node {
	if depth == 0 || rng.Float64() < 0.25 {
		return nil
	}
	val := rng.Intn(100) - 50
	left := randomTree(rng, depth-1)
	right := randomTree(rng, depth-1)
	return NewNodeWithChildren(val, left, right)
}

func main() {
	// Test case 1: the prompt example.
	node1 := NewNodeWithChildren("root", NewNodeWithChildren("left", NewNode("left.left"), nil), NewNode("right"))
	s1 := Serialize(node1)
	rebuilt1 := Deserialize(s1)
	check(1, s1 == "root,left,right,left.left,None,None,None,None,None",
		"Serialized string (BFS order: root, left, right, left.left, then None placeholders): "+s1)
	check(2, rebuilt1 != nil && rebuilt1.Val == "root" && rebuilt1.Left.Val == "left" &&
		rebuilt1.Right.Val == "right" && rebuilt1.Left.Left != nil && rebuilt1.Left.Left.Val == "left.left",
		"Reconstructed tree matches expected structure (Deserialize(Serialize(node)).Left.Left.Val is left.left)")

	// Test case 2: simple single node (a non-string value is stored as its string form).
	rebuilt2 := Deserialize(Serialize(NewNode(1)))
	check(3, rebuilt2 != nil && rebuilt2.Val == "1" && rebuilt2.Left == nil && rebuilt2.Right == nil,
		"Single node serialization/deserialization works")

	// Test case 3: empty tree.
	s3 := Serialize(nil)
	check(4, Deserialize(s3) == nil && s3 == "None", "Empty tree handled correctly")

	// Extras.
	check(5, Deserialize("") == nil && Deserialize(",,") == nil, "empty / delimiter-only strings give an empty tree")

	rng := rand.New(rand.NewSource(21))
	bad := 0
	for round := 0; round < 500; round++ {
		tree := randomTree(rng, 6)
		if !sameTree(tree, Deserialize(Serialize(tree))) {
			bad++
		}
	}
	check(6, bad == 0, fmt.Sprintf("500 seeded random trees survive a serialize/deserialize round trip | Bad: %d", bad))

	var chain *Node
	for i := 0; i < 100_000; i++ {
		chain = NewNodeWithChildren(i, chain, nil)
	}
	check(7, sameTree(chain, Deserialize(Serialize(chain))), "100000-deep chain round trips (iterative)")

	if failures > 0 {
		os.Exit(1)
	}
}
