//go:build ignore

// This problem was asked by Microsoft.
//
// Let's represent an integer in a linked list format by having each node
// represent a digit in the number. The nodes make up the number in
// reversed order.
//
// For example, the following linked list:
//
// 1 -> 2 -> 3 -> 4 -> 5
//
// is the number 54321.
//
// Given two linked lists in this format, return their sum in the same
// linked list format.
//
// For example, given
//
// 9 -> 9
// 5 -> 2
//
// return 124 (99 + 25) as:
//
// 4 -> 2 -> 1

package main

import (
	"fmt"
	"os"
	"slices"
)

// ListNode is a singly linked list node holding one digit.
type ListNode struct {
	Val  int
	Next *ListNode
}

// NewListNode creates a node with the given value and successor (nil for none).
func NewListNode(val int, next *ListNode) *ListNode {
	return &ListNode{Val: val, Next: next}
}

// AddTwoNumbers adds two reversed-digit numbers.
//
// Because the least significant digit comes first, the lists can be added exactly like grade-school
// addition: walk both lists together, add the two digits plus the carry, emit the low digit, and carry the
// rest. Keep going while either list has digits left or a carry remains, so a final carry becomes a
// new most-significant node. A list that runs out early just contributes 0. Inputs are not modified; the
// result is built from fresh nodes.
//
// Time Complexity: O(max(n, m))
// Space Complexity: O(max(n, m)) for the result
func AddTwoNumbers(a, b *ListNode) *ListNode {
	dummy := NewListNode(0, nil)
	tail := dummy
	carry := 0

	for a != nil || b != nil || carry != 0 {
		total := carry
		if a != nil {
			total += a.Val
			a = a.Next
		}
		if b != nil {
			total += b.Val
			b = b.Next
		}
		carry = total / 10
		digit := total % 10
		tail.Next = NewListNode(digit, nil)
		tail = tail.Next
	}

	return dummy.Next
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
	as := [][]int{{9, 9}, {1, 2, 3, 4, 5}, {5}, {9, 9, 9}, {0}, {}, {}}
	bs := [][]int{{5, 2}, {0}, {5}, {1}, {0}, {}, {3, 4}}
	expecteds := [][]int{
		{4, 2, 1},       // 99 + 25 = 124
		{1, 2, 3, 4, 5}, // 54321 + 0
		{0, 1},          // carry creates a new digit
		{0, 0, 0, 1},    // carry ripples past the shorter list
		{0},
		{},
		{3, 4}, // one empty list acts as 0
	}

	number := 0
	for i := range as {
		number++
		result := ToList(AddTwoNumbers(FromList(as[i]...), FromList(bs[i]...)))
		expected := ToList(FromList(expecteds[i]...))
		check(number, slices.Equal(result, expected),
			fmt.Sprintf("%v + %v | Expected: %v, Got: %v", as[i], bs[i], expected, result))
	}

	number++
	a := FromList(9, 9)
	b := FromList(5, 2)
	AddTwoNumbers(a, b)
	ok := slices.Equal(ToList(a), []int{9, 9}) && slices.Equal(ToList(b), []int{5, 2})
	check(number, ok, "input lists are not modified")

	if failures > 0 {
		os.Exit(1)
	}
}
