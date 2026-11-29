//go:build ignore

// This problem was asked by Google.
//
// Determine whether a doubly linked list is a palindrome. What if it's
// singly linked?
//
// For example, 1 -> 4 -> 3 -> 4 -> 1 returns True while 1 -> 4 returns
// False

package main

import (
	"fmt"
	"os"
	"slices"
)

// DNode is a doubly linked list node.
type DNode struct {
	Val  int
	Prev *DNode
	Next *DNode
}

// SNode is a singly linked list node.
type SNode struct {
	Val  int
	Next *SNode
}

// IsPalindromeDoubly walks to the tail, then moves one pointer inward from each end, comparing values. It
// stops when the pointers meet (odd length) or when the front pointer's next is the back pointer (even
// length).
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func IsPalindromeDoubly(head *DNode) bool {
	if head == nil {
		return true
	}

	tail := head
	for tail.Next != nil {
		tail = tail.Next
	}

	lo := head
	hi := tail
	for lo != hi {
		if lo.Val != hi.Val {
			return false
		}
		if lo.Next == hi {
			break
		}
		lo = lo.Next
		hi = hi.Prev
	}
	return true
}

func reverse(head *SNode) *SNode {
	var prev *SNode
	for head != nil {
		next := head.Next
		head.Next = prev
		prev = head
		head = next
	}
	return prev
}

// IsPalindromeSingly has no backward pointers, so it finds the middle with slow/fast pointers, reverses the
// second half in place, compares it against the first half, then reverses it back so the caller's list is
// left exactly as found.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func IsPalindromeSingly(head *SNode) bool {
	if head == nil {
		return true
	}

	slow := head
	fast := head
	for fast != nil && fast.Next != nil {
		slow = slow.Next
		fast = fast.Next.Next
	}

	// Odd length: `fast` stops on the last node and `slow` on the middle, which is skipped. Even length:
	// `fast` is nil and `slow` is the first node of the second half.
	secondStart := slow
	if fast != nil {
		secondStart = slow.Next
	}
	reversedHead := reverse(secondStart)

	first := head
	second := reversedHead
	result := true
	for second != nil {
		if first.Val != second.Val {
			result = false
			break
		}
		first = first.Next
		second = second.Next
	}

	reverse(reversedHead) // restore the second half
	return result
}

func buildSingly(values ...int) *SNode {
	var head *SNode
	for i := len(values) - 1; i >= 0; i-- {
		head = &SNode{Val: values[i], Next: head}
	}
	return head
}

func buildDoubly(values ...int) *DNode {
	var head, tail *DNode
	for _, v := range values {
		node := &DNode{Val: v}
		node.Prev = tail
		if tail == nil {
			head = node
		} else {
			tail.Next = node
		}
		tail = node
	}
	return head
}

func singlyToList(head *SNode) []int {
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
	valueSets := [][]int{{1, 4, 3, 4, 1}, {1, 4}, {}, {7}, {1, 2, 2, 1}, {1, 2, 3, 1}}
	expecteds := []bool{true, false, true, true, true, false}

	number := 0
	for i, values := range valueSets {
		number++
		doubly := IsPalindromeDoubly(buildDoubly(values...))
		check(number, doubly == expecteds[i], fmt.Sprintf("doubly %v | Expected: %v, Got: %v", values, expecteds[i], doubly))
		number++
		singly := IsPalindromeSingly(buildSingly(values...))
		check(number, singly == expecteds[i], fmt.Sprintf("singly %v | Expected: %v, Got: %v", values, expecteds[i], singly))
	}

	// The singly-linked check temporarily reverses half the list; the caller's list must come back intact
	// for both outcomes.
	restoreSets := [][]int{{1, 2, 3, 2, 1}, {1, 2, 3, 4}}
	for _, values := range restoreSets {
		number++
		head := buildSingly(values...)
		IsPalindromeSingly(head)
		restored := singlyToList(head)
		expected := singlyToList(buildSingly(values...))
		check(number, slices.Equal(restored, expected), fmt.Sprintf("singly list restored after check | Expected: %v, Got: %v", expected, restored))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
