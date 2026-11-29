//go:build ignore

// This problem was asked by Apple.
//
// Implement a queue using two stacks. Recall that a queue is a FIFO
// (first-in, first-out) data structure with the following methods:
// enqueue, which inserts an element into the queue, and dequeue, which
// removes it.

package main

import (
	"fmt"
	"os"
	"slices"
)

// QueueUsingTwoStacks: inStack receives every enqueue in LIFO order. outStack
// serves dequeues in FIFO order; it is refilled by reversing inStack onto it only
// when it runs dry. Each element is moved from inStack to outStack at most once, so
// the amortized cost per operation is O(1) even though a single dequeue can
// occasionally be O(n). Like the Python original, Dequeue reports "nothing" on an
// empty queue (ok == false, the Go form of Java's null).
//
// Time Complexity: O(1) amortized per enqueue/dequeue
// Space Complexity: O(n)
type QueueUsingTwoStacks[T any] struct {
	inStack  []T
	outStack []T
}

// NewQueueUsingTwoStacks returns an empty queue.
func NewQueueUsingTwoStacks[T any]() *QueueUsingTwoStacks[T] {
	return &QueueUsingTwoStacks[T]{}
}

// Enqueue inserts value at the back of the queue.
func (q *QueueUsingTwoStacks[T]) Enqueue(value T) {
	q.inStack = append(q.inStack, value)
}

// Dequeue removes and returns the front value; ok is false when the queue is empty.
func (q *QueueUsingTwoStacks[T]) Dequeue() (value T, ok bool) {
	if len(q.outStack) == 0 {
		for len(q.inStack) > 0 {
			last := len(q.inStack) - 1
			q.outStack = append(q.outStack, q.inStack[last])
			q.inStack = q.inStack[:last]
		}
	}
	if len(q.outStack) == 0 {
		return value, false
	}
	last := len(q.outStack) - 1
	value = q.outStack[last]
	q.outStack = q.outStack[:last]
	return value, true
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
	q := NewQueueUsingTwoStacks[int]()

	// Interleaved enqueue/dequeue -- this is the shape that catches a broken "only refill when fully empty"
	// implementation, since outStack still holds items when 3 is enqueued.
	q.Enqueue(1)
	q.Enqueue(2)
	result1, ok1 := q.Dequeue()
	check(1, ok1 && result1 == 1, fmt.Sprintf("dequeue() after enqueue(1),enqueue(2) | Expected: 1, Got: %d", result1))

	q.Enqueue(3)
	result2, ok2 := q.Dequeue()
	result3, ok3 := q.Dequeue()
	check(2, ok2 && result2 == 2, fmt.Sprintf("dequeue() | Expected: 2, Got: %d", result2))
	check(3, ok3 && result3 == 3, fmt.Sprintf("dequeue() | Expected: 3, Got: %d", result3))

	// Queue is now empty.
	_, ok4 := q.Dequeue()
	got4 := "null"
	if ok4 {
		got4 = "a value"
	}
	check(4, !ok4, "dequeue() on empty queue | Expected: null, Got: "+got4)

	// Basic FIFO ordering over a longer run.
	q2 := NewQueueUsingTwoStacks[int]()
	for _, v := range []int{10, 20, 30, 40} {
		q2.Enqueue(v)
	}
	results := make([]int, 4)
	for i := range results {
		results[i], _ = q2.Dequeue()
	}
	check(5, slices.Equal(results, []int{10, 20, 30, 40}),
		fmt.Sprintf("FIFO order | Expected: [10, 20, 30, 40], Got: %v", results))

	if failures > 0 {
		os.Exit(1)
	}
}
