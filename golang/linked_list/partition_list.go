//go:build ignore

// This problem was asked by LinkedIn.
//
// Given a linked list of numbers and a pivot k, partition the linked list
// so that all nodes less than k come before nodes greater than or equal to
// k.
//
// For example, given the linked list 5 -> 1 -> 8 -> 0 -> 3 and k = 3, the
// solution could be 1 -> 0 -> 5 -> 8 -> 3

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

// Partition builds two chains while walking the list once: nodes with val < k go onto `before`, the rest
// onto `after`, each appended at its tail, then the two chains are joined. Appending in order makes the
// partition stable: nodes keep their original relative order inside each group, which gives exactly the
// prompt's 1 -> 0 -> 5 -> 8 -> 3. Nodes are relinked, not copied, and the tail of `after` is cut so no
// cycle is left behind.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func Partition(head *ListNode, k int) *ListNode {
	beforeHead := &ListNode{} // dummy heads
	afterHead := &ListNode{}
	before := beforeHead
	after := afterHead

	for node := head; node != nil; node = node.Next {
		if node.Val < k {
			before.Next = node
			before = node
		} else {
			after.Next = node
			after = node
		}
	}

	after.Next = nil
	before.Next = afterHead.Next
	return beforeHead.Next
}

func fromList(values ...int) *ListNode {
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

func nodes(head *ListNode) []*ListNode {
	result := []*ListNode{}
	for ; head != nil; head = head.Next {
		result = append(result, head)
	}
	return result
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
		{5, 1, 8, 0, 3},
		{},
		{1, 2, 3}, // everything is smaller
		{4, 5, 6}, // nothing is smaller
		{3, 3, 3}, // equal to the pivot goes after
		{3, 1, 2},
		{1},
		{9, 1, 9, 1, 5, 0}, // stable within each group
	}
	ks := []int{3, 3, 10, 1, 3, 3, 1, 5}
	expecteds := [][]int{
		{1, 0, 5, 8, 3}, {}, {1, 2, 3}, {4, 5, 6}, {3, 3, 3}, {1, 2, 3}, {1}, {1, 1, 0, 9, 9, 5},
	}

	number := 0
	for i := range inputs {
		number++
		result := toList(Partition(fromList(inputs[i]...), ks[i]))
		expected := toList(fromList(expecteds[i]...))
		check(number, slices.Equal(result, expected), fmt.Sprintf("%v, k=%d | Expected: %v, Got: %v", inputs[i], ks[i], expected, result))
	}

	number++
	head := fromList(5, 1, 8, 0, 3)
	originals := map[*ListNode]struct{}{}
	for _, n := range nodes(head) {
		originals[n] = struct{}{}
	}
	resultNodes := nodes(Partition(head, 3))
	resultSet := map[*ListNode]struct{}{}
	for _, n := range resultNodes {
		resultSet[n] = struct{}{}
	}
	ok := len(resultSet) == len(originals) && len(resultNodes) == 5
	for n := range originals {
		if _, found := resultSet[n]; !found {
			ok = false
		}
	}
	check(number, ok, "the same node objects are relinked, none lost or duplicated")

	number++
	rng := rand.New(rand.NewSource(34))
	bad := []string{}
	for round := 0; round < 300; round++ {
		values := make([]int, rng.Intn(11))
		for i := range values {
			values[i] = rng.Intn(10)
		}
		k := rng.Intn(11)
		expected := []int{} // stable oracle
		for _, v := range values {
			if v < k {
				expected = append(expected, v)
			}
		}
		for _, v := range values {
			if v >= k {
				expected = append(expected, v)
			}
		}
		if !slices.Equal(toList(Partition(fromList(values...), k)), expected) {
			bad = append(bad, fmt.Sprintf("%v, k=%d", values, k))
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("300 seeded random lists match the stable-partition oracle | Bad: %v", bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
