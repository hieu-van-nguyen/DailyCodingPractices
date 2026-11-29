//go:build ignore

// This problem was asked by Google.
//
// Given k sorted singly linked lists, write a function to merge all the
// lists into one sorted singly linked list.

package main

import (
	"container/heap"
	"fmt"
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

// entry is a heap entry: (value, counter, node). The counter breaks ties between equal values deterministically.
type entry struct {
	value   int
	counter int
	node    *ListNode
}

// entryHeap implements heap.Interface ordered by (value, counter).
type entryHeap []entry

func (h entryHeap) Len() int { return len(h) }
func (h entryHeap) Less(i, j int) bool {
	if h[i].value != h[j].value {
		return h[i].value < h[j].value
	}
	return h[i].counter < h[j].counter
}
func (h entryHeap) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *entryHeap) Push(x any)   { *h = append(*h, x.(entry)) }
func (h *entryHeap) Pop() any {
	old := *h
	n := len(old)
	x := old[n-1]
	*h = old[:n-1]
	return x
}

// MergeKLists merges k sorted linked lists into one sorted list.
//
// Push the head of every list into a min-heap keyed by value, always popping the smallest and pushing its
// successor (if any) back in. Heap entries are (value, counter, node) triples -- the counter is a tiebreaker
// so that equal values are ordered deterministically (first pushed, first popped) instead of depending on
// the heap's arbitrary choice between equal keys; ListNode itself has no ordering. Existing nodes are
// relinked, not copied.
//
// Time Complexity: O(N log k), where N is the total number of nodes across all lists and k is the number
// of lists
// Space Complexity: O(k) for the heap
func MergeKLists(lists []*ListNode) *ListNode {
	h := &entryHeap{}
	counter := 0
	for _, head := range lists {
		if head != nil {
			heap.Push(h, entry{head.Val, counter, head})
			counter++
		}
	}

	dummy := NewListNode(0, nil)
	tail := dummy

	for h.Len() > 0 {
		e := heap.Pop(h).(entry)
		node := e.node
		tail.Next = node
		tail = node
		if node.Next != nil {
			heap.Push(h, entry{node.Next.Val, counter, node.Next})
			counter++
		}
	}

	return dummy.Next
}

// ToList collects the values of a linked list into a slice.
func ToList(head *ListNode) []int {
	values := []int{}
	for ; head != nil; head = head.Next {
		values = append(values, head.Val)
	}
	return values
}

// FromList builds a linked list from values.
func FromList(values ...int) *ListNode {
	dummy := NewListNode(0, nil)
	tail := dummy
	for _, v := range values {
		tail.Next = NewListNode(v, nil)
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
	listsValues := [][][]int{
		{{1, 4, 5}, {1, 3, 4}, {2, 6}},
		{},
		{{}},
		{{1, 2, 3}},
		// Duplicate values spanning multiple lists -- the shape that needs the (value, counter, node)
		// tiebreaker in the heap entries.
		{{5, 5, 5}, {5, 5}, {5}},
	}
	expecteds := [][]int{
		{1, 1, 2, 3, 4, 4, 5, 6},
		{},
		{},
		{1, 2, 3},
		{5, 5, 5, 5, 5, 5},
	}

	for i := range listsValues {
		lists := make([]*ListNode, len(listsValues[i]))
		for j := range lists {
			lists[j] = FromList(listsValues[i][j]...)
		}
		result := ToList(MergeKLists(lists))
		expected := ToList(FromList(expecteds[i]...))
		check(i+1, slices.Equal(result, expected),
			fmt.Sprintf("lists=%v | Expected: %v, Got: %v", listsValues[i], expected, result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
