//go:build ignore

// This problem was asked by Google.
//
// Given the head of a singly linked list, swap every two nodes and return
// its head.
//
// For example, given 1 -> 2 -> 3 -> 4, return 2 -> 1 -> 4 -> 3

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

// SwapPairs relinks nodes rather than swapping values. A dummy node in front
// of the head gives the first pair a predecessor. For each pair (first,
// second) after prev: point prev at second, first at the node after the pair,
// and second at first, then advance prev to first (now the tail of the
// swapped pair). A trailing unpaired node is left as is.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func SwapPairs(head *ListNode) *ListNode {
	dummy := &ListNode{Val: 0, Next: head}
	prev := dummy

	for prev.Next != nil && prev.Next.Next != nil {
		first := prev.Next
		second := first.Next
		first.Next = second.Next
		second.Next = first
		prev.Next = second
		prev = first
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
	inputs := [][]int{{1, 2, 3, 4}, {1, 2, 3}, {1}, {}, {1, 2}, {1, 2, 3, 4, 5, 6, 7}}
	expecteds := [][]int{{2, 1, 4, 3}, {2, 1, 3}, {1}, {}, {2, 1}, {2, 1, 4, 3, 6, 5, 7}} // {1,2,3}: odd length, last node stays
	number := 0
	for i := range inputs {
		number++
		result := ToList(SwapPairs(FromList(inputs[i])))
		check(number, slices.Equal(result, expecteds[i]), fmt.Sprintf("%v | Expected: %v, Got: %v", inputs[i], expecteds[i], result))
	}

	// Nodes must be relinked, not have their values swapped: the original node objects keep their values and
	// just change position.
	number++
	nodes := FromList([]int{1, 2, 3, 4})
	first := nodes
	second := nodes.Next
	newHead := SwapPairs(nodes)
	check(number, newHead == second && second.Next == first && first.Val == 1 && second.Val == 2,
		"node objects are relinked, values untouched")

	if failures > 0 {
		os.Exit(1)
	}
}
