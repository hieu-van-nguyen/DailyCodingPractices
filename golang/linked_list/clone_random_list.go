//go:build ignore

// This question was asked by Snapchat.
//
// Given the head to a singly linked list, where each node also has a
// "random" pointer that points to anywhere in the linked list, deep clone
// the list

package main

import (
	"fmt"
	"os"
	"slices"
)

// Node is a singly linked list node with an extra pointer to any node in the list.
type Node struct {
	Val    int
	Next   *Node
	Random *Node
}

// NewNode creates a node with the given value and no pointers.
func NewNode(val int) *Node {
	return &Node{Val: val}
}

// CloneList deep clones a linked list with random pointers.
//
// Two passes with an identity map from each original node to its clone. Pass 1 creates a clone (value only)
// for every node. Pass 2 wires up each clone's Next and Random by translating the original's
// pointers through the map, so every pointer in the copy refers to a node inside the copy -- never back into
// the original list. nil (end of list / no random target) maps to nil.
//
// The original list is not modified.
//
// Time Complexity: O(n)
// Space Complexity: O(n) for the map
func CloneList(head *Node) *Node {
	if head == nil {
		return nil
	}

	// Go maps keyed by pointer compare by identity, like Java's IdentityHashMap.
	clones := map[*Node]*Node{}
	for node := head; node != nil; node = node.Next {
		clones[node] = NewNode(node.Val)
	}

	clones[nil] = nil
	for node := head; node != nil; node = node.Next {
		clones[node].Next = clones[node.Next]
		clones[node].Random = clones[node.Random]
	}

	return clones[head]
}

// Build builds a list from values; randomIndices[i] is an index, or -1 for no random pointer (Python's None).
func Build(values []int, randomIndices []int) *Node {
	nodes := make([]*Node, len(values))
	for i := range values {
		nodes[i] = NewNode(values[i])
	}
	for i := range nodes {
		if i+1 < len(nodes) {
			nodes[i].Next = nodes[i+1]
		}
		if randomIndices[i] >= 0 {
			nodes[i].Random = nodes[randomIndices[i]]
		}
	}
	if len(nodes) > 0 {
		return nodes[0]
	}
	return nil
}

// Walk returns the nodes of the list in order (following Next only).
func Walk(head *Node) []*Node {
	nodes := []*Node{}
	for ; head != nil; head = head.Next {
		nodes = append(nodes, head)
	}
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

func main() {
	//  1 -> 2 -> 3 -> 4 with random: 1->3, 2->1, 3->3 (self), 4->None
	original := Build([]int{1, 2, 3, 4}, []int{2, 0, 2, -1})
	originalNodes := Walk(original)
	clone := CloneList(original)
	cloneNodes := Walk(clone)

	cloneValues := []int{}
	for _, n := range cloneNodes {
		cloneValues = append(cloneValues, n.Val)
	}
	check(1, slices.Equal(cloneValues, []int{1, 2, 3, 4}), "values preserved in order")

	noShared := len(cloneNodes) == len(originalNodes)
	for i := 0; i < len(cloneNodes) && i < len(originalNodes); i++ {
		noShared = noShared && cloneNodes[i] != originalNodes[i]
	}
	check(2, noShared, "no clone node is an original node")

	indexOfClone := map[*Node]int{}
	for i, n := range cloneNodes {
		indexOfClone[n] = i
	}
	// -1 stands for None (a nil random pointer).
	randomTargets := []int{}
	for _, n := range cloneNodes {
		if n.Random != nil {
			randomTargets = append(randomTargets, indexOfClone[n.Random])
		} else {
			randomTargets = append(randomTargets, -1)
		}
	}
	expectedTargets := []int{2, 0, 2, -1}
	check(3, slices.Equal(randomTargets, expectedTargets),
		fmt.Sprintf("random pointers point INTO the clone, same shape | Expected: %v, Got: %v", expectedTargets, randomTargets))

	leaks := false
	for i, c := range cloneNodes {
		if c.Random != nil && c.Random == originalNodes[i].Random {
			leaks = true
		}
	}
	check(4, !leaks, "no clone random pointer aliases an original node")

	originalValues := []int{}
	for _, n := range Walk(original) {
		originalValues = append(originalValues, n.Val)
	}
	originalIntact := slices.Equal(originalValues, []int{1, 2, 3, 4}) &&
		originalNodes[0].Random == originalNodes[2]
	check(5, originalIntact, "original list is unchanged")

	check(6, CloneList(nil) == nil, "empty list -> None (nil)")

	single := Build([]int{7}, []int{0}) // one node whose random points to itself
	clonedSingle := CloneList(single)
	ok := clonedSingle != single && clonedSingle.Random == clonedSingle
	check(7, ok, "single node with self-random maps to the clone itself")

	if failures > 0 {
		os.Exit(1)
	}
}
