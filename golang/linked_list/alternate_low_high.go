//go:build ignore

// This problem was asked by Fitbit.
//
// Given a linked list, rearrange the node values such that they appear in
// alternating low -> high -> low -> high ... form. For example, given
// 1 -> 2 -> 3 -> 4 -> 5, you should return 1 -> 3 -> 2 -> 5 -> 4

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

// NewListNode creates a node with the given value and successor (nil for none).
func NewListNode(val int, next *ListNode) *ListNode {
	return &ListNode{Val: val, Next: next}
}

// AlternateLowHigh rearranges node values into low -> high -> low -> high form.
//
// One pass, swapping values locally. Walk the list with the position i of each node: nodes at even positions
// must be <= their successor, nodes at odd positions >= their successor. When a pair is the wrong way
// round, swap the two values. A swap never breaks the pair before it: if position i is odd and was <= its
// successor but we swap them, the new value at i is the larger one, still >= the node before it (that
// node, at an even position, was <= the old value, and the new value is larger still). Only the node
// values move, so the nodes themselves stay linked as they were, and the same list (head) is returned.
//
// For 1 -> 2 -> 3 -> 4 -> 5 this gives exactly the prompt's 1 -> 3 -> 2 -> 5 -> 4. Equal values are
// allowed (non-strict).
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func AlternateLowHigh(head *ListNode) *ListNode {
	node := head
	position := 0
	for node != nil && node.Next != nil {
		var outOfOrder bool
		if position%2 == 0 {
			outOfOrder = node.Val > node.Next.Val
		} else {
			outOfOrder = node.Val < node.Next.Val
		}
		if outOfOrder {
			node.Val, node.Next.Val = node.Next.Val, node.Val
		}
		node = node.Next
		position++
	}
	return head
}

// FromList builds a linked list from values.
func FromList(values ...int) *ListNode {
	var head *ListNode
	for i := len(values) - 1; i >= 0; i-- {
		head = NewListNode(values[i], head)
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

// IsAlternating reports whether values go low, high, low, high ... (non-strict).
func IsAlternating(values []int) bool {
	for i := 0; i+1 < len(values); i++ {
		a := values[i]
		b := values[i+1]
		if i%2 == 0 && a > b || i%2 != 0 && a < b {
			return false
		}
	}
	return true
}

func sorted(values []int) []int {
	cp := slices.Clone(values)
	slices.Sort(cp)
	return cp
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
	head := FromList(1, 2, 3, 4, 5)
	result := ToList(AlternateLowHigh(head))
	check(1, slices.Equal(result, []int{1, 3, 2, 5, 4}), fmt.Sprintf("prompt example | Expected: [1 3 2 5 4], Got: %v", result))

	head = FromList()
	check(2, AlternateLowHigh(head) == nil, "empty list")
	check(3, slices.Equal(ToList(AlternateLowHigh(FromList(7))), []int{7}), "single node")

	result = ToList(AlternateLowHigh(FromList(5, 4, 3, 2, 1)))
	check(4, IsAlternating(result) && slices.Equal(sorted(result), []int{1, 2, 3, 4, 5}), fmt.Sprintf("descending input | Got: %v", result))

	result = ToList(AlternateLowHigh(FromList(2, 2, 2, 2)))
	check(5, slices.Equal(result, []int{2, 2, 2, 2}), fmt.Sprintf("equal values are fine | Got: %v", result))

	head = FromList(3, 1, 2)
	nodesBefore := []*ListNode{head, head.Next, head.Next.Next}
	returned := AlternateLowHigh(head)
	nodesAfter := []*ListNode{returned, returned.Next, returned.Next.Next}
	ok := returned == head && nodesBefore[0] == nodesAfter[0] && nodesBefore[1] == nodesAfter[1] &&
		nodesBefore[2] == nodesAfter[2] && IsAlternating(ToList(returned))
	check(6, ok, fmt.Sprintf("only values move: same head and same node objects in the same order | Got: %v", ToList(returned)))

	rng := rand.New(rand.NewSource(75))
	var bad [][]int
	for round := 0; round < 500; round++ {
		values := make([]int, rng.Intn(13))
		for i := range values {
			values[i] = rng.Intn(10)
		}
		original := ToList(FromList(values...))
		out := ToList(AlternateLowHigh(FromList(values...)))
		if !IsAlternating(out) || !slices.Equal(sorted(out), sorted(original)) {
			bad = append(bad, original)
		}
	}
	if len(bad) > 2 {
		bad = bad[:2]
	}
	if bad == nil {
		bad = [][]int{}
	}
	check(7, len(bad) == 0, fmt.Sprintf("500 seeded random lists end low-high-low-high with the same values | Bad: %v", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
