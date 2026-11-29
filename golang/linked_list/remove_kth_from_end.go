//go:build ignore

// This problem was asked by Google.
//
// Given a singly linked list and an integer k, remove the kth last element
// from the list. k is guaranteed to be smaller than the length of the list.
//
// The list is very long, so making more than one pass is prohibitively
// expensive.
//
// Do this in constant space and in one pass.
//
// This problem was asked by Amazon.
//
// Given a linked list and an integer k, remove the k-th node from the end of the list and return the head of the list.
//
// k is guaranteed to be smaller than the length of the list.
//
// Do this in one pass.
//
// (The second prompt guarantees k is smaller than the length, so the head is never removed there, but RemoveKthFromEnd also handles k equal to the length.)

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// Node is a singly linked list node.
type Node struct {
	Val  int
	Next *Node
}

// RemoveKthFromEnd uses two pointers separated by a k-node gap: advance `fast` k steps ahead first, then
// move `fast` and `slow` together until `fast` falls off the end. `slow` then sits just before the node to
// remove. A dummy node in front of `head` lets this handle removing the head itself (k equal to the list
// length) without a special case. Precondition (as in the prompts): 1 <= k <= length; otherwise a nil
// pointer dereference panics, like the AttributeError in the Python version.
//
// Time Complexity: O(n), single pass
// Space Complexity: O(1)
func RemoveKthFromEnd(head *Node, k int) *Node {
	dummy := &Node{Next: head}
	fast := dummy

	for i := 0; i < k; i++ {
		fast = fast.Next
	}

	slow := dummy
	for fast.Next != nil {
		fast = fast.Next
		slow = slow.Next
	}

	slow.Next = slow.Next.Next
	return dummy.Next
}

func toList(head *Node) []int {
	values := []int{}
	for ; head != nil; head = head.Next {
		values = append(values, head.Val)
	}
	return values
}

func fromList(values ...int) *Node {
	dummy := &Node{}
	current := dummy
	for _, v := range values {
		current.Next = &Node{Val: v}
		current = current.Next
	}
	return dummy.Next
}

// removeKthFromEndByListing is an independent oracle: copy the values to a slice, delete the element k from
// the end, and rebuild.
func removeKthFromEndByListing(head *Node, k int) *Node {
	values := toList(head)
	values = slices.Delete(values, len(values)-k, len(values)-k+1)
	return fromList(values...)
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
	inputs := [][]int{{1, 2, 3, 4, 5}, {1, 2, 3, 4, 5}, {1, 2, 3, 4, 5}, {1}, {1, 2}}
	ks := []int{2, 1, 5, 1, 2}
	expecteds := [][]int{
		{1, 2, 3, 5}, // remove 4 (2nd from end)
		{1, 2, 3, 4}, // remove tail
		{2, 3, 4, 5}, // remove head
		{},           // remove the only node
		{2},          // remove head of a 2-node list
	}

	for i := range inputs {
		head := fromList(inputs[i]...)
		resultHead := RemoveKthFromEnd(head, ks[i])
		result := toList(resultHead)
		expected := toList(fromList(expecteds[i]...))
		check(i+1, slices.Equal(result, expected), fmt.Sprintf("Input: %v, k=%d | Expected: %v, Got: %v", inputs[i], ks[i], expected, result))
	}

	// --- second prompt: return the head after removing the k-th node from the end ---
	head := fromList(1, 2, 3, 4, 5)
	newHead := RemoveKthFromEnd(head, 3)
	check(6, slices.Equal(toList(newHead), []int{1, 2, 4, 5}) && newHead == head,
		fmt.Sprintf("second prompt: the head of the list is returned (the same node when it is not the one removed) | Got: %v", toList(newHead)))

	rng := rand.New(rand.NewSource(398))
	bad := []string{}
	for round := 0; round < 1000; round++ {
		values := make([]int, 2+rng.Intn(11))
		for i := range values {
			values[i] = rng.Intn(10)
		}
		k := 1 + rng.Intn(len(values)-1) // smaller than the length, as the second prompt guarantees
		if !slices.Equal(toList(RemoveKthFromEnd(fromList(values...), k)), toList(removeKthFromEndByListing(fromList(values...), k))) {
			bad = append(bad, fmt.Sprintf("%v, k=%d", values, k))
		}
	}
	check(7, len(bad) == 0, fmt.Sprintf("1000 seeded random lists and k values match deleting from a list | Bad: %v", bad[:min(1, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
