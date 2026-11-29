//go:build ignore

// This problem was asked by Airbnb.
//
// Given a linked list and a positive integer k, rotate the list to the
// right by k places.
//
// For example, given the linked list 7 -> 7 -> 3 -> 5 and k = 2, it should
// become 3 -> 5 -> 7 -> 7.
//
// Given the linked list 1 -> 2 -> 3 -> 4 -> 5 and k = 3, it should become
// 3 -> 4 -> 5 -> 1 -> 2

package main

import (
	"fmt"
	"os"
	"slices"
)

// ListNode is a singly linked list node.
type ListNode struct {
	Val  int
	Next *ListNode
}

// RotateRight does one pass to find the length n and the tail. Rotating right by k is the same as rotating
// by k mod n, so tie the tail to the head to form a ring, walk n - (k mod n) nodes from the head to find the
// new tail, and cut the ring just after it; the node after the cut is the new head. Nodes are relinked, not
// copied.
//
// k = 0 (or any multiple of the length) returns the list unchanged; a non-positive k also returns the list
// unchanged, as in the Python version.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func RotateRight(head *ListNode, k int64) *ListNode {
	if head == nil || head.Next == nil || k <= 0 {
		return head
	}

	length := 1
	tail := head
	for tail.Next != nil {
		tail = tail.Next
		length++
	}

	steps := int(k % int64(length))
	if steps == 0 {
		return head
	}

	tail.Next = head // close into a ring
	newTail := head
	for i := 0; i < length-steps-1; i++ {
		newTail = newTail.Next
	}
	newHead := newTail.Next
	newTail.Next = nil // open the ring again
	return newHead
}

func fromList(values []int) *ListNode {
	var head *ListNode
	for i := len(values) - 1; i >= 0; i-- {
		head = &ListNode{Val: values[i], Next: head}
	}
	return head
}

func toList(head *ListNode) []int {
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
	inputs := [][]int{{7, 7, 3, 5}, {1, 2, 3, 4, 5}, {1, 2, 3}, {1, 2, 3}, {1, 2, 3}, {1, 2, 3}, {1}, {}, {1, 2}}
	ks := []int64{2, 3, 0, 3, 4, 1, 5, 2, 7}
	expecteds := [][]int{
		{3, 5, 7, 7}, {3, 4, 5, 1, 2}, {1, 2, 3}, {1, 2, 3}, {3, 1, 2}, {3, 1, 2}, {1}, {}, {2, 1},
	}
	// 3 = a full turn, 4 = k larger than the length wraps
	number := 0
	for i := range inputs {
		number++
		result := toList(RotateRight(fromList(inputs[i]), ks[i]))
		check(number, slices.Equal(result, expecteds[i]), fmt.Sprintf("%v, k=%d | Expected: %v, Got: %v", inputs[i], ks[i], expecteds[i], result))
	}

	number++
	nodes := fromList([]int{1, 2, 3, 4})
	a := nodes
	c := nodes.Next.Next
	d := nodes.Next.Next.Next
	newHead := RotateRight(nodes, 1)
	check(number, newHead == d && d.Next == a && c.Next == nil, "nodes are relinked (not copied) and the ring is reopened")

	if failures > 0 {
		os.Exit(1)
	}
}
