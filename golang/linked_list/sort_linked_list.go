//go:build ignore

// This problem was asked by Google.
//
// Given a linked list, sort it in O(n log n) time and constant space.
//
// For example, the linked list 4 -> 1 -> -3 -> 99 should become
// -3 -> 1 -> 4 -> 99

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// ListNode is a singly linked list node.
type ListNode struct {
	Val  int
	Next *ListNode
}

// split cuts the list after size nodes and returns the head of the rest.
func split(head *ListNode, size int) *ListNode {
	for i := 0; i < size-1; i++ {
		if head == nil {
			break
		}
		head = head.Next
	}
	if head == nil {
		return nil
	}
	rest := head.Next
	head.Next = nil
	return rest
}

// merge merges sorted lists a and b onto tail; returns the new tail.
func merge(a, b, tail *ListNode) *ListNode {
	for a != nil && b != nil {
		if a.Val <= b.Val { // <= keeps equal values in their original order
			tail.Next = a
			a = a.Next
		} else {
			tail.Next = b
			b = b.Next
		}
		tail = tail.Next
	}
	if a != nil {
		tail.Next = a
	} else {
		tail.Next = b
	}
	for tail.Next != nil {
		tail = tail.Next
	}
	return tail
}

// SortList sorts the list with a bottom-up merge sort. A recursive merge sort
// would use O(log n) stack space; instead, merge runs of length 1, then 2,
// then 4, ... in passes over the list, relinking nodes in place. That is
// O(n log n) time with genuinely O(1) extra space (a few pointers). The sort
// is stable, and nodes are relinked, not copied.
//
// Time Complexity: O(n log n)
// Space Complexity: O(1)
func SortList(head *ListNode) *ListNode {
	if head == nil || head.Next == nil {
		return head
	}

	length := 0
	for node := head; node != nil; node = node.Next {
		length++
	}

	dummy := &ListNode{Val: 0, Next: head}
	for size := 1; size < length; size *= 2 {
		current := dummy.Next
		tail := dummy
		for current != nil {
			left := current
			right := split(left, size)
			current = split(right, size)
			tail = merge(left, right, tail)
		}
	}
	return dummy.Next
}

// FromList builds a linked list from a slice of values.
func FromList(values []int) *ListNode {
	var head *ListNode
	for i := len(values) - 1; i >= 0; i-- {
		head = &ListNode{Val: values[i], Next: head}
	}
	return head
}

// ToList collects the values of a linked list into a slice.
func ToList(head *ListNode) []int {
	values := []int{}
	for ; head != nil; head = head.Next {
		values = append(values, head.Val)
	}
	return values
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
	inputs := [][]int{
		{4, 1, -3, 99}, {}, {5}, {2, 1}, {1, 2, 3, 4, 5}, {5, 4, 3, 2, 1}, {3, 3, 1, 1, 2},
		{7, 3, 9, 1, 8, 2, 6}, // not a power-of-two length
	}
	expecteds := [][]int{
		{-3, 1, 4, 99}, {}, {5}, {1, 2}, {1, 2, 3, 4, 5}, {1, 2, 3, 4, 5}, {1, 1, 2, 3, 3}, {1, 2, 3, 6, 7, 8, 9},
	}
	number := 0
	for i := range inputs {
		number++
		result := ToList(SortList(FromList(inputs[i])))
		check(number, slices.Equal(result, expecteds[i]), fmt.Sprintf("%v | Expected: %v, Got: %v", inputs[i], expecteds[i], result))
	}

	// Stable and relinking: equal values keep their original node order, and the same node objects come back.
	number++
	a := &ListNode{Val: 1}
	b := &ListNode{Val: 0}
	c := &ListNode{Val: 1}
	a.Next = b
	b.Next = c
	sortedHead := SortList(a)
	var nodes []*ListNode
	for node := sortedHead; node != nil; node = node.Next {
		nodes = append(nodes, node)
	}
	ok := len(nodes) == 3 && nodes[0] == b && nodes[1] == a && nodes[2] == c
	check(number, ok, "stable, and relinks the original node objects")

	number++
	// Seed 11 kept from Java; the random stream differs from Java's Random.
	rng := rand.New(rand.NewSource(11))
	var mismatches [][]int
	for round := 0; round < 200; round++ {
		values := make([]int, rng.Intn(41))
		for i := range values {
			values[i] = rng.Intn(41) - 20
		}
		expected := slices.Clone(values)
		slices.Sort(expected)
		if !slices.Equal(ToList(SortList(FromList(values))), expected) {
			mismatches = append(mismatches, slices.Clone(values))
		}
	}
	shown := mismatches
	if len(shown) > 2 {
		shown = shown[:2]
	}
	check(number, len(mismatches) == 0, fmt.Sprintf("200 seeded random lists match sorted() | Mismatches: %v", shown))

	if failures > 0 {
		os.Exit(1)
	}
}
