//go:build ignore

// This problem was asked by Amazon.
//
// Given a linked list, remove all consecutive nodes that sum to zero. Print
// out the remaining nodes.
//
// For example, suppose you are given the input 3 -> 4 -> -7 -> 5 -> -6 -> 6.
// In this case, you should first remove 3 -> 4 -> -7, then -6 -> 6, leaving
// only 5

package main

import (
	"bytes"
	"fmt"
	"io"
	"math/rand"
	"os"
	"slices"
	"strconv"
	"strings"
)

// ListNode is a singly linked list node.
type ListNode struct {
	Val  int64
	Next *ListNode
}

func fromList(values []int64) *ListNode {
	var head *ListNode
	for i := len(values) - 1; i >= 0; i-- {
		head = &ListNode{Val: values[i], Next: head}
	}
	return head
}

func toList(head *ListNode) []int64 {
	values := []int64{}
	for ; head != nil; head = head.Next {
		values = append(values, head.Val)
	}
	return values
}

// RemoveZeroSumSublists uses prefix sums. If two positions of the list have the same running sum, the nodes
// between them add up to zero and can be dropped. A dummy node in front stands for "sum 0 before the first
// element".
//
//   - Pass 1: walk the list and remember, for each running sum, the LAST node at which it occurs (later
//     occurrences overwrite earlier ones).
//   - Pass 2: walk again; at each node, with running sum s, link it straight to the node AFTER the last node
//     whose sum was s, which skips everything between.
//
// Taking the LAST occurrence removes the longest zero-sum stretch at once, which also swallows stretches that
// only appear after other removals (3, 4, -7, 5, -6, 6 ends as just 5 in one sweep). Nodes that remain are
// the original node objects, in their original order.
//
// The result contains no run of consecutive nodes that sums to zero. (When several different removal
// orders are possible, the one chosen here is the leftmost-longest.) Running sums use int64 and are
// exact as long as the total of absolute values fits in an int64.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func RemoveZeroSumSublists(head *ListNode) *ListNode {
	dummy := &ListNode{Next: head}
	lastWithSum := map[int64]*ListNode{}
	var running int64
	for node := dummy; node != nil; node = node.Next {
		running += node.Val
		lastWithSum[running] = node
	}

	running = 0
	for node := dummy; node != nil; node = node.Next {
		running += node.Val
		node.Next = lastWithSum[running].Next
	}
	return dummy.Next
}

// remainingText is the text form of the remaining nodes: 'a -> b -> c', or '(empty)' if nothing is left.
func remainingText(head *ListNode) string {
	values := toList(head)
	if len(values) == 0 {
		return "(empty)"
	}
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = strconv.FormatInt(v, 10)
	}
	return strings.Join(parts, " -> ")
}

// out is where PrintRemaining writes; tests swap it to capture the output.
var out io.Writer = os.Stdout

// PrintRemaining prints the remaining nodes as 'a -> b -> c', or '(empty)' if nothing is left.
func PrintRemaining(head *ListNode) {
	fmt.Fprintln(out, remainingText(head))
}

func hasZeroSumRun(values []int64) bool {
	for i := range values {
		var sum int64
		for j := i; j < len(values); j++ {
			sum += values[j]
			if sum == 0 {
				return true
			}
		}
	}
	return false
}

// reachableResults is an independent oracle: every list that can be reached by repeatedly deleting some
// consecutive run that sums to zero, until no such run remains. (Different deletion orders can end in
// different lists.) The result is keyed by the list's printed form.
func reachableResults(values []int64) map[string]bool {
	seen := map[string]bool{}
	finals := map[string]bool{}
	stack := [][]int64{slices.Clone(values)}
	for len(stack) > 0 {
		current := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		key := fmt.Sprint(current)
		if seen[key] {
			continue
		}
		seen[key] = true
		anyMove := false
		for i := range current {
			var sum int64
			for j := i; j < len(current); j++ {
				sum += current[j]
				if sum == 0 {
					anyMove = true
					next := slices.Clone(current[:i])
					next = append(next, current[j+1:]...)
					stack = append(stack, next)
				}
			}
		}
		if !anyMove {
			finals[key] = true
		}
	}
	return finals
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
	first := toList(RemoveZeroSumSublists(fromList([]int64{3, 4, -7, 5, -6, 6})))
	check(1, slices.Equal(first, []int64{5}), fmt.Sprintf("prompt example | Expected: [5], Got: %v", first))

	inputs := [][]int64{
		{}, {0}, {1}, {1, -1}, {1, 2, 3}, {1, 2, -3, 3, 1}, {1, 2, 3, -3, 4}, {1, 2, 3, -3, -2}, {0, 0, 0},
		{5, -5, 7, -7, 9},
	}
	expecteds := [][]int64{
		{}, {}, {1}, {}, {1, 2, 3}, {3, 1}, {1, 2, 4}, {1}, {}, {9},
	}
	number := 1
	for i := range inputs {
		number++
		result := toList(RemoveZeroSumSublists(fromList(inputs[i])))
		ok := slices.Equal(result, expecteds[i]) && reachableResults(inputs[i])[fmt.Sprint(result)]
		check(number, ok, fmt.Sprintf("%v | Expected: %v, Got: %v", inputs[i], expecteds[i], result))
	}

	number++
	original := out
	var buffer bytes.Buffer
	out = &buffer
	PrintRemaining(RemoveZeroSumSublists(fromList([]int64{3, 4, -7, 5, -6, 6, 2})))
	PrintRemaining(RemoveZeroSumSublists(fromList([]int64{1, -1})))
	out = original
	printed := buffer.String()
	check(number, printed == "5 -> 2\n(empty)\n", fmt.Sprintf("the remaining nodes are printed with arrows | Got: \"%s\"", strings.ReplaceAll(printed, "\n", "\\n")))

	number++
	head := fromList([]int64{1, 2, -3, 4, 5})
	nodes := []*ListNode{}
	for walker := head; walker != nil; walker = walker.Next {
		nodes = append(nodes, walker)
	}
	keptNodes := []*ListNode{}
	for kept := RemoveZeroSumSublists(head); kept != nil; kept = kept.Next {
		keptNodes = append(keptNodes, kept)
	}
	check(number, len(keptNodes) == 2 && keptNodes[0] == nodes[3] && keptNodes[1] == nodes[4],
		"the surviving nodes are the original node objects, in order")

	number++
	rng := rand.New(rand.NewSource(120))
	bad := [][]int64{}
	shrunk := 0
	for round := 0; round < 1500; round++ {
		values := make([]int64, rng.Intn(10))
		for i := range values {
			values[i] = int64(rng.Intn(7) - 3)
		}
		result := toList(RemoveZeroSumSublists(fromList(values)))
		if len(result) < len(values) {
			shrunk++
		}
		if hasZeroSumRun(result) || !reachableResults(values)[fmt.Sprint(result)] {
			bad = append(bad, values)
		}
	}
	check(number, len(bad) == 0 && shrunk > 300, fmt.Sprintf("1500 seeded random lists: no zero-sum run remains, and the result "+
		"is one a sequence of removals can reach (%d lists shrank) | Bad: %v", shrunk, bad[:min(2, len(bad))]))

	number++
	bigValues := make([]int64, 100001)
	for i := 0; i < 50000; i++ {
		bigValues[i] = 1
		bigValues[50000+i] = -1
	}
	bigValues[100000] = 7
	check(number, slices.Equal(toList(RemoveZeroSumSublists(fromList(bigValues))), []int64{7}),
		"100001 nodes handled without recursion")

	if failures > 0 {
		os.Exit(1)
	}
}
