//go:build ignore

// This problem was asked by Google.
//
// Given a stack of N elements, interleave the first half of the stack with the second half reversed using only one other queue. This should be done in-place.
//
// Recall that you can only push or pop from a stack, and enqueue or dequeue from a queue.
//
// For example, if the stack is [1, 2, 3, 4, 5], it should become [1, 5, 2, 4, 3]. If the stack is [1, 2, 3, 4], it should become [1, 4, 2, 3].
//
// Hint: Try working backwards from the end state.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// Stack lists the only operations the algorithm may use on the stack: push, pop and size.
type Stack[T any] interface {
	Push(item T)
	Pop() T
	Size() int
}

// queue is used only as a queue: enqueue at the back, dequeue from the front (slice with a head index).
type queue[T any] struct {
	items []T
	head  int
}

func (q *queue[T]) enqueue(item T) { q.items = append(q.items, item) }

func (q *queue[T]) dequeue() T {
	item := q.items[q.head]
	q.head++
	return item
}

func (q *queue[T]) size() int { return len(q.items) - q.head }

// InterleaveStack interleaves the stack in place. Stacks are written bottom to top, so [1, 2, 3, 4, 5] has 5
// on top. The only operations used are push, pop and size on the stack, plus enqueue and dequeue on one
// helper queue. Working backwards from the end state [1, 5, 2, 4, 3] (bottom to top), the pushes must happen
// in the order s0, s(n-1), s1, s(n-2), ... : alternately the ORIGINAL BOTTOM and the ORIGINAL TOP of what is
// left.
//  1. Pop everything into the queue. The queue now reads, front to back, from the old top to the old bottom:
//     s(n-1), ..., s1, s0.
//  2. Repeat until the queue is empty: the back of the queue is the next element still at the bottom end, so
//     rotate the queue (dequeue the front, enqueue it again) size - 1 times to bring it to the front, dequeue
//     it and push it; the front is then the next element of the old top end: dequeue it and push it (if any
//     is left).
//
// For [1, 2, 3, 4, 5]: queue 5 4 3 2 1; push 1, then 5; queue 4 3 2: push 2, then 4; queue 3: push 3. The
// stack reads 1 5 2 4 3. Reaching the back of a queue costs a rotation, so the whole thing is O(n^2) queue
// operations, with no memory besides the one queue.
//
// Time Complexity: O(n^2)
// Space Complexity: O(n) for the queue (the stack itself is reused)
func InterleaveStack[T any](stack Stack[T]) {
	q := &queue[T]{}
	for stack.Size() > 0 {
		q.enqueue(stack.Pop())
	}
	for q.size() > 0 {
		for i := q.size() - 1; i > 0; i-- { // bring the back element to the front
			q.enqueue(q.dequeue())
		}
		stack.Push(q.dequeue())
		if q.size() > 0 {
			stack.Push(q.dequeue())
		}
	}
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

// sliceStack is a stack backed by a slice read bottom to top (the last item is the top). It offers only
// push, pop and size to the algorithm; a pointer to it plays the role of Java's Deque used as a stack.
type sliceStack[T any] struct {
	items []T
}

func (s *sliceStack[T]) Push(item T) { s.items = append(s.items, item) }

func (s *sliceStack[T]) Pop() T {
	item := s.items[len(s.items)-1]
	s.items = s.items[:len(s.items)-1]
	return item
}

func (s *sliceStack[T]) Size() int { return len(s.items) }

// stackOf builds a stack from bottom-to-top items (the last item ends up on top).
func stackOf[T any](bottomToTop ...T) *sliceStack[T] {
	stack := &sliceStack[T]{}
	for _, item := range bottomToTop {
		stack.Push(item)
	}
	return stack
}

// bottomToTop returns the stack's contents read bottom to top.
func bottomToTop[T any](stack *sliceStack[T]) []T {
	return slices.Clone(stack.items)
}

func main() {
	stack := stackOf(1, 2, 3, 4, 5)
	InterleaveStack[int](stack)
	check(1, slices.Equal(bottomToTop(stack), []int{1, 5, 2, 4, 3}), fmt.Sprintf("prompt example, odd length | Expected: [1, 5, 2, 4, 3], Got: %v", bottomToTop(stack)))

	stack = stackOf(1, 2, 3, 4)
	InterleaveStack[int](stack)
	check(2, slices.Equal(bottomToTop(stack), []int{1, 4, 2, 3}), fmt.Sprintf("prompt example, even length | Expected: [1, 4, 2, 3], Got: %v", bottomToTop(stack)))

	inputs := [][]string{{}, {"7"}, {"1", "2"}, {"1", "2", "3"}, {"1", "2", "3", "4", "5", "6"},
		{"a", "b", "c", "d", "e", "f", "g"}}
	expecteds := [][]string{{}, {"7"}, {"1", "2"}, {"1", "3", "2"}, {"1", "6", "2", "5", "3", "4"},
		{"a", "g", "b", "f", "c", "e", "d"}}
	number := 2
	for i := range inputs {
		number++
		strs := stackOf(inputs[i]...)
		InterleaveStack[string](strs)
		check(number, slices.Equal(bottomToTop(strs), expecteds[i]), fmt.Sprintf("%v | Expected: %v, Got: %v", inputs[i], expecteds[i], bottomToTop(strs)))
	}

	// The Stack interface only offers push, pop and size, so the algorithm cannot use anything else.
	number++
	restricted := Stack[int](stackOf[int]())
	for value := 1; value <= 5; value++ {
		restricted.Push(value)
	}
	InterleaveStack(restricted)
	popped := []int{}
	for restricted.Size() > 0 {
		popped = append(popped, restricted.Pop())
	}
	check(number, slices.Equal(popped, []int{3, 4, 2, 5, 1}), fmt.Sprintf("the algorithm runs on a stack that only offers push, pop and "+
		"size (nothing else is available) | Popped: %v", popped))

	number++
	rng := rand.New(rand.NewSource(573))
	bad := [][]int{}
	for round := 0; round < 500; round++ {
		n := rng.Intn(26)
		items := []int{}
		for i := 0; i < n; i++ {
			items = append(items, rng.Intn(100))
		}
		expected := []int{}
		for i := 0; i < n; i++ {
			if i%2 == 0 {
				expected = append(expected, items[i/2])
			} else {
				expected = append(expected, items[n-1-i/2])
			}
		}
		s := stackOf(items...)
		InterleaveStack[int](s)
		if !slices.Equal(bottomToTop(s), expected) {
			bad = append(bad, items)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("500 seeded random stacks match the formula s0, s(n-1), s1, s(n-2), ... | Bad: %v",
		bad[:min(1, len(bad))]))

	number++
	big := &sliceStack[int]{}
	for i := 0; i < 300; i++ {
		big.Push(i)
	}
	same := big
	InterleaveStack[int](big)
	sorted := bottomToTop(big)
	slices.Sort(sorted)
	everyOnce := []int{}
	for i := 0; i < 300; i++ {
		everyOnce = append(everyOnce, i)
	}
	check(number, big == same && slices.Equal(sorted, everyOnce), "it works in place on the same stack object and keeps every "+
		"element once")

	if failures > 0 {
		os.Exit(1)
	}
}
