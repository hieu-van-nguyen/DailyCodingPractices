//go:build ignore

// This problem was asked by Yext.
//
// Two nodes in a binary tree can be called cousins if they are on the same
// level of the tree but have different parents. For example, in the
// following diagram 4 and 6 are cousins.
//
//     1
//    / \
//   2   3
//  / \   \
// 4   5   6
//
// Given a binary tree and a particular node, find all cousins of that node.

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// TreeNode is a binary tree node.
type TreeNode struct {
	Val   int
	Left  *TreeNode
	Right *TreeNode
}

// NewTreeNode returns a node holding val with the given children (nil for none).
func NewTreeNode(val int, left, right *TreeNode) *TreeNode {
	return &TreeNode{Val: val, Left: left, Right: right}
}

var errNotInTree = errors.New("target is not in the tree")

// FindCousins is a level-order (breadth-first) search that remembers each node's parent. Process the tree one
// level at a time; when the level containing target is reached, its cousins are all the other nodes of that
// level whose parent is not target's parent. The search stops as soon as that level is complete, so deeper
// levels are never visited.
//
// target is a node of the tree, matched by identity (so equal values elsewhere in the tree are not confused
// with it). Siblings are not cousins, and the root, which has no level-mates, has none. Cousins are returned
// left to right. Returns an error if the node is not in the tree.
//
// Time Complexity: O(n)
// Space Complexity: O(w), w = the widest level
func FindCousins(root, target *TreeNode) ([]*TreeNode, error) {
	var level, parents []*TreeNode
	if root != nil {
		level = append(level, root)
		parents = append(parents, nil)
	}
	for len(level) > 0 {
		var targetParent *TreeNode
		found := false
		for i := range level {
			if level[i] == target {
				found = true
				targetParent = parents[i]
				break
			}
		}
		if found {
			cousins := []*TreeNode{}
			for i := range level {
				if level[i] != target && parents[i] != targetParent {
					cousins = append(cousins, level[i])
				}
			}
			return cousins, nil
		}
		var nextLevel, nextParents []*TreeNode
		for _, node := range level {
			for _, child := range []*TreeNode{node.Left, node.Right} {
				if child != nil {
					nextLevel = append(nextLevel, child)
					nextParents = append(nextParents, node)
				}
			}
		}
		level = nextLevel
		parents = nextParents
	}
	return nil, errNotInTree
}

type info struct {
	parent *TreeNode
	depth  int
}

// FindCousinsByDepthMap is an independent oracle: record every node's depth and parent with a recursive walk,
// then filter. Result order is unspecified.
func FindCousinsByDepthMap(root, target *TreeNode) ([]*TreeNode, error) {
	infos := map[*TreeNode]info{}
	walk(root, nil, 0, infos)
	targetInfo, ok := infos[target]
	if !ok {
		return nil, errNotInTree
	}
	var result []*TreeNode
	for node, other := range infos {
		if other.depth == targetInfo.depth && other.parent != targetInfo.parent && node != target {
			result = append(result, node)
		}
	}
	return result, nil
}

func walk(node, parent *TreeNode, depth int, infos map[*TreeNode]info) {
	if node == nil {
		return
	}
	infos[node] = info{parent, depth}
	walk(node.Left, node, depth+1, infos)
	walk(node.Right, node, depth+1, infos)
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

// values returns the sorted values of nodes.
func values(nodes []*TreeNode) []int {
	out := []int{}
	for _, node := range nodes {
		out = append(out, node.Val)
	}
	slices.Sort(out)
	return out
}

// mustCousins is FindCousins for inputs known to be valid.
func mustCousins(root, target *TreeNode) []*TreeNode {
	found, err := FindCousins(root, target)
	if err != nil {
		panic(err)
	}
	return found
}

func identitySet(nodes []*TreeNode) map[*TreeNode]struct{} {
	set := map[*TreeNode]struct{}{}
	for _, node := range nodes {
		set[node] = struct{}{}
	}
	return set
}

func sameSet(a, b map[*TreeNode]struct{}) bool {
	if len(a) != len(b) {
		return false
	}
	for node := range a {
		if _, ok := b[node]; !ok {
			return false
		}
	}
	return true
}

func main() {
	n4 := NewTreeNode(4, nil, nil)
	n5 := NewTreeNode(5, nil, nil)
	n6 := NewTreeNode(6, nil, nil)
	n2 := NewTreeNode(2, n4, n5)
	n3 := NewTreeNode(3, nil, n6)
	root := NewTreeNode(1, n2, n3)

	check(1, slices.Equal(values(mustCousins(root, n4)), []int{6}),
		fmt.Sprintf("prompt example: 4 and 6 are cousins | Got: %v", values(mustCousins(root, n4))))
	check(2, slices.Equal(values(mustCousins(root, n6)), []int{4, 5}), "6's cousins are 4 and 5")
	check(3, slices.Equal(values(mustCousins(root, n5)), []int{6}), "5's cousin is 6; its sibling 4 is not")
	check(4, len(mustCousins(root, n2)) == 0 && len(mustCousins(root, n3)) == 0,
		"2 and 3 are siblings, not cousins")
	check(5, len(mustCousins(root, root)) == 0, "the root has no cousins")
	ordered := []int{}
	for _, node := range mustCousins(root, n6) {
		ordered = append(ordered, node.Val)
	}
	check(6, slices.Equal(ordered, []int{4, 5}), "cousins come out left to right")

	leaf := NewTreeNode(1, nil, nil)
	check(7, len(mustCousins(leaf, leaf)) == 0, "single-node tree")

	stranger := NewTreeNode(4, nil, nil)
	var errs []string
	for _, tree := range []*TreeNode{root, nil} {
		if _, err := FindCousins(tree, stranger); err == nil {
			errs = append(errs, "accepted")
		}
	}
	check(8, len(errs) == 0,
		"a node that is not in the tree (even one with an equal value) returns an error")

	a := NewTreeNode(7, nil, nil)
	b := NewTreeNode(7, nil, nil)
	twinRoot := NewTreeNode(0, NewTreeNode(1, a, nil), NewTreeNode(2, b, nil))
	forA := mustCousins(twinRoot, a)
	forB := mustCousins(twinRoot, b)
	ok := len(forA) == 1 && forA[0] == b && len(forB) == 1 && forB[0] == a
	check(9, ok, "nodes with equal values are told apart by identity")

	rng := rand.New(rand.NewSource(106))
	var bad []string
	nonempty := 0
	for round := 0; round < 400; round++ {
		size := 1 + rng.Intn(14)
		var nodes []*TreeNode
		var treeRoot *TreeNode
		for value := 0; value < size; value++ {
			node := NewTreeNode(value, nil, nil)
			nodes = append(nodes, node)
			if treeRoot == nil {
				treeRoot = node
				continue
			}
			for {
				parent := nodes[rng.Intn(len(nodes)-1)]
				left := rng.Intn(2) == 0
				slot := &parent.Right
				if left {
					slot = &parent.Left
				}
				if *slot == nil {
					*slot = node
					break
				}
			}
		}
		for _, node := range nodes {
			found := mustCousins(treeRoot, node)
			if len(found) > 0 {
				nonempty++
			}
			oracle, _ := FindCousinsByDepthMap(treeRoot, node)
			if len(found) != len(oracle) || !sameSet(identitySet(found), identitySet(oracle)) {
				bad = append(bad, fmt.Sprintf("%d->%v", node.Val, values(found)))
			}
		}
	}
	ok = len(bad) == 0 && nonempty > 200
	check(10, ok, fmt.Sprintf("every node of 400 seeded random trees matches the depth-map oracle (%d non-empty answers) | Bad: %v",
		nonempty, bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
