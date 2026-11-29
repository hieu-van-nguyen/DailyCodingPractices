//go:build ignore

// This problem was asked by Google.
//
// Given the head of a singly linked list, reverse it in-place.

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

// ReverseList walks the list once, at each step redirecting the current node's Next pointer back to the
// previous node instead of forward, using three rolling pointers (prev, current, next) so the forward link
// isn't lost before it's followed. Returns the new head (the old tail), or nil for an empty list.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func ReverseList(head *ListNode) *ListNode {
	var prev *ListNode
	current := head

	for current != nil {
		nextNode := current.Next
		current.Next = prev
		prev = current
		current = nextNode
	}

	return prev
}

func toList(head *ListNode) []int {
	values := []int{}
	for ; head != nil; head = head.Next {
		values = append(values, head.Val)
	}
	return values
}

func fromList(values []int) *ListNode {
	dummy := &ListNode{}
	tail := dummy
	for _, v := range values {
		tail.Next = &ListNode{Val: v}
		tail = tail.Next
	}
	return dummy.Next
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
	inputs := [][]int{{1, 2, 3, 4, 5}, {1}, {}, {1, 2}}
	expecteds := [][]int{{5, 4, 3, 2, 1}, {1}, {}, {2, 1}}
	for i := range inputs {
		reversedHead := ReverseList(fromList(inputs[i]))
		result := toList(reversedHead)
		expected := slices.Clone(expecteds[i])
		check(i+1, slices.Equal(result, expected), fmt.Sprintf("Input: %v | Expected: %v, Got: %v", inputs[i], expected, result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
