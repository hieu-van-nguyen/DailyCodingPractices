//go:build ignore

// This problem was asked by Google.
//
// Given the sequence of keys visited by a postorder traversal of a binary
// search tree, reconstruct the tree.
//
// For example, given the sequence 2, 4, 3, 8, 7, 5, you should construct
// the following tree:
//
//	    5
//	   / \
//	  3   7
//	 / \   \
//	2   4   8

package main

import (
	"errors"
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

// ErrNotPostorder is returned when the sequence is not the postorder of any BST.
var ErrNotPostorder = errors.New("sequence is not the postorder traversal of a BST")

// BuildBstFromPostorder reconstructs the BST. Postorder is left, right, root, so the LAST key is the root.
// Read the sequence backwards (root, then right subtree, then left subtree) and keep an open interval
// (low, high) that the next key must fall in: a key outside it belongs to some ancestor's other side, so
// the current subtree ends there. Going right first is essential, because reversed postorder visits the
// right subtree before the left one.
//
// Keys are assumed distinct. If the sequence is not the postorder of any BST (a key out of range is left
// over, or a key repeats), ErrNotPostorder is returned. An empty sequence returns nil, nil.
//
// Time Complexity: O(n)
// Space Complexity: O(h) recursion, h up to n for a skewed tree
func BuildBstFromPostorder(postorder []int) (*Node, error) {
	index := len(postorder) - 1
	root := build(postorder, &index, math.MinInt64, math.MaxInt64)
	if index != -1 {
		return nil, ErrNotPostorder
	}
	return root, nil
}

// low and high are exclusive bounds; MinInt64 / MaxInt64 stand in for -infinity / +infinity.
func build(postorder []int, index *int, low, high int64) *Node {
	if *index < 0 || !(low < int64(postorder[*index]) && int64(postorder[*index]) < high) {
		return nil
	}
	node := NewNode(postorder[*index])
	*index--
	node.Right = build(postorder, index, int64(node.Val), high)
	node.Left = build(postorder, index, low, int64(node.Val))
	return node
}

// PostorderOf returns the keys of the tree in postorder.
func PostorderOf(node *Node) []int {
	result := []int{}
	collectPostorder(node, &result)
	return result
}

func collectPostorder(node *Node, out *[]int) {
	if node == nil {
		return
	}
	collectPostorder(node.Left, out)
	collectPostorder(node.Right, out)
	*out = append(*out, node.Val)
}

// ToTuple renders the structure as (val, left, right) tuples, None for an empty child.
func ToTuple(node *Node) string {
	if node == nil {
		return "None"
	}
	return fmt.Sprintf("(%d, %s, %s)", node.Val, ToTuple(node.Left), ToTuple(node.Right))
}

// Insert adds val to the BST rooted at root and returns the root.
func Insert(root *Node, val int) *Node {
	if root == nil {
		return NewNode(val)
	}
	if val < root.Val {
		root.Left = Insert(root.Left, val)
	} else {
		root.Right = Insert(root.Right, val)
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

// listString formats like Java's List.toString / Arrays.toString: [1, 2, 3].
func listString(xs []int) string {
	parts := make([]string, len(xs))
	for i, x := range xs {
		parts[i] = fmt.Sprint(x)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func throwsNotPostorder(bad []int) bool {
	_, err := BuildBstFromPostorder(bad)
	return err != nil
}

// mustBuild builds a tree from a sequence that is known to be valid.
func mustBuild(postorder []int) *Node {
	root, err := BuildBstFromPostorder(postorder)
	if err != nil {
		panic(err)
	}
	return root
}

func main() {
	result := ToTuple(mustBuild([]int{2, 4, 3, 8, 7, 5}))
	expected := "(5, (3, (2, None, None), (4, None, None)), (7, None, (8, None, None)))"
	check(1, result == expected, "prompt example | Expected: "+expected+", Got: "+result)

	check(2, mustBuild([]int{}) == nil, "empty sequence -> None")

	result = ToTuple(mustBuild([]int{7}))
	check(3, result == "(7, None, None)", "single key | Got: "+result)

	result = ToTuple(mustBuild([]int{1, 2, 3}))
	expected = "(3, (2, (1, None, None), None), None)"
	check(4, result == expected, "left-skewed chain | Got: "+result)

	result = ToTuple(mustBuild([]int{3, 2, 1}))
	expected = "(1, None, (2, None, (3, None, None)))"
	check(5, result == expected, "right-skewed chain | Got: "+result)

	// Round trip against independently built trees: insert a random permutation, take its postorder, rebuild,
	// and compare structure.
	rng := rand.New(rand.NewSource(11))
	mismatches := []string{}
	for round := 0; round < 300; round++ {
		pool := []int{}
		for i := 0; i < 100; i++ {
			pool = append(pool, i)
		}
		rng.Shuffle(len(pool), func(i, j int) { pool[i], pool[j] = pool[j], pool[i] })
		count := 1 + rng.Intn(12)
		keys := pool[:count]
		var original *Node
		for _, key := range keys {
			original = Insert(original, key)
		}
		post := PostorderOf(original)
		rebuilt := mustBuild(post)
		if ToTuple(rebuilt) != ToTuple(original) {
			mismatches = append(mismatches, listString(keys))
		}
	}
	check(6, len(mismatches) == 0, fmt.Sprintf("300 seeded random BSTs round-trip with identical structure | Mismatches: %v",
		mismatches[:min(2, len(mismatches))]))

	bads := [][]int{{3, 1, 2}, {1, 1}}
	names := []string{"not a BST postorder", "duplicate key"}
	for i := range bads {
		check(7+i, throwsNotPostorder(bads[i]),
			names[i]+" "+listString(bads[i])+" returns an error")
	}

	sequence := []int{2, 4, 3, 8, 7, 5}
	ok := slices.Equal(PostorderOf(mustBuild(sequence)), []int{2, 4, 3, 8, 7, 5})
	check(9, ok, "the rebuilt tree's postorder is the input")

	if failures > 0 {
		os.Exit(1)
	}
}
