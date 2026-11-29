//go:build ignore

// This problem was asked by Google.
//
// Given two singly linked lists that intersect at some point, find the
// intersecting node. The lists are non-cyclical.
//
// For example, given A = 3 -> 7 -> 8 -> 10 and B = 99 -> 1 -> 8 -> 10, return
// the node with value 8.
//
// In this example, assume nodes with the same value are the exact same node
// objects.
//
// Do this in O(M + N) time (where M and N are the lengths of the lists) and
// constant space.

package main

import (
	"fmt"
	"os"
)

// Node is a generic singly linked list node.
type Node[T any] struct {
	Val  T
	Next *Node[T]
}

// NewNode creates a node with the given value and successor (nil for none).
func NewNode[T any](val T, next *Node[T]) *Node[T] {
	return &Node[T]{Val: val, Next: next}
}

// GetIntersectionNode finds the node where two lists converge.
//
// Length-difference walk: measure both lists' lengths, advance the pointer on the longer list by the
// difference so both pointers are the same distance from the end, then step both forward together -- they
// must meet at the intersection node (or both hit nil if there is none). Avoids the O(M+N) extra space a
// visited-set approach would use. Returns the shared node (compared by reference), or nil if the lists never
// converge.
//
// Time Complexity: O(M + N)
// Space Complexity: O(1)
func GetIntersectionNode[T any](headA, headB *Node[T]) *Node[T] {
	lenA := length(headA)
	lenB := length(headB)
	a := headA
	b := headB

	if lenA > lenB {
		for i := 0; i < lenA-lenB; i++ {
			a = a.Next
		}
	} else {
		for i := 0; i < lenB-lenA; i++ {
			b = b.Next
		}
	}

	for a != b {
		a = a.Next
		b = b.Next
	}

	return a // the shared node, or nil if the lists never converge
}

func length[T any](node *Node[T]) int {
	count := 0
	for ; node != nil; node = node.Next {
		count++
	}
	return count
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
	// Shared tail: 8 -> 10
	shared := NewNode(8, NewNode(10, nil))
	a := NewNode(3, NewNode(7, shared))
	b := NewNode(99, NewNode(1, shared))

	result := GetIntersectionNode(a, b)
	got := "nil"
	if result != nil {
		got = fmt.Sprint(result.Val)
	}
	check(1, result == shared, "Expected node with val 8, Got val "+got)

	// Same length lists, intersection near the head.
	shared2 := NewNode("x", nil)
	a2 := NewNode("1", shared2)
	b2 := NewNode("2", shared2)
	result2 := GetIntersectionNode(a2, b2)
	check(2, result2 == shared2, "Expected shared2 node")

	// No intersection at all.
	a3 := NewNode(1, NewNode(2, nil))
	b3 := NewNode(3, NewNode(4, nil))
	result3 := GetIntersectionNode(a3, b3)
	check(3, result3 == nil, fmt.Sprintf("Expected None (nil), Got %v", result3))

	// One list empty.
	result4 := GetIntersectionNode(nil, NewNode(1, nil))
	check(4, result4 == nil, fmt.Sprintf("Expected None (nil), Got %v", result4))

	// Identical single shared node with very different prefix lengths.
	tail := NewNode("end", nil)
	longList := NewNode("1", NewNode("2", NewNode("3", NewNode("4", tail))))
	shortList := NewNode("9", tail)
	result5 := GetIntersectionNode(longList, shortList)
	check(5, result5 == tail, "Expected tail node")

	if failures > 0 {
		os.Exit(1)
	}
}
