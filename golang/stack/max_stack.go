//go:build ignore

// This problem was asked by Amazon.
//
// Implement a stack that has the following methods:
//
// push(val), which pushes an element onto the stack
// pop(), which pops off and returns the topmost element of the stack. If
//     there are no elements in the stack, then it should throw an error or
//     return nil.
// max(), which returns the maximum value in the stack currently. If there
//     are no elements in the stack, then it should throw an error or return
//     nil.
//
// Each method should run in constant time.

package main

import (
	"cmp"
	"fmt"
	"os"
)

// MaxStack is a stack with O(1) push, pop and max. Elements must be ordered. Like the Python original, Pop
// and Max report an empty stack (here with ok=false, the Go form of returning null).
type MaxStack[T cmp.Ordered] struct {
	stack []T
	// Parallel stack: maxStack[i] is the max of stack[0..i], so its top is always the current overall max
	// without ever rescanning.
	maxStack []T
}

// NewMaxStack returns an empty MaxStack.
func NewMaxStack[T cmp.Ordered]() *MaxStack[T] {
	return &MaxStack[T]{}
}

// Push pushes val; the parallel stack records the larger of val and the previous maximum.
//
// Time Complexity: O(1) amortized
func (s *MaxStack[T]) Push(val T) {
	s.stack = append(s.stack, val)
	currentMax := val
	if len(s.maxStack) > 0 {
		previous := s.maxStack[len(s.maxStack)-1]
		if cmp.Compare(previous, val) > 0 {
			currentMax = previous
		}
	}
	s.maxStack = append(s.maxStack, currentMax)
}

// Pop removes and returns the top element, or ok=false if the stack is empty.
//
// Time Complexity: O(1)
func (s *MaxStack[T]) Pop() (val T, ok bool) {
	if len(s.stack) == 0 {
		return val, false
	}
	s.maxStack = s.maxStack[:len(s.maxStack)-1]
	val = s.stack[len(s.stack)-1]
	s.stack = s.stack[:len(s.stack)-1]
	return val, true
}

// Max returns the maximum element currently in the stack, or ok=false if it is empty.
//
// Time Complexity: O(1)
func (s *MaxStack[T]) Max() (val T, ok bool) {
	if len(s.maxStack) == 0 {
		return val, false
	}
	return s.maxStack[len(s.maxStack)-1], true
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

// orNull formats an optional int like Java's Integer (null when absent).
func orNull(v *int) string {
	if v == nil {
		return "null"
	}
	return fmt.Sprint(*v)
}

// checkEquals compares a (value, ok) result with an optional expected value (nil means expected null).
func checkEquals(number int, val int, ok bool, expected *int) {
	var result *int
	if ok {
		result = &val
	}
	same := (result == nil && expected == nil) || (result != nil && expected != nil && *result == *expected)
	check(number, same, fmt.Sprintf("Expected: %s, Got: %s", orNull(expected), orNull(result)))
}

func intp(v int) *int { return &v }

func main() {
	stack := NewMaxStack[int]()

	v, ok := stack.Max()
	checkEquals(1, v, ok, nil) // empty stack

	stack.Push(3)
	v, ok = stack.Max()
	checkEquals(2, v, ok, intp(3))

	stack.Push(1)
	v, ok = stack.Max()
	checkEquals(3, v, ok, intp(3))

	stack.Push(5)
	v, ok = stack.Max()
	checkEquals(4, v, ok, intp(5))

	v, ok = stack.Pop()
	checkEquals(5, v, ok, intp(5))
	v, ok = stack.Max()
	checkEquals(6, v, ok, intp(3)) // max reverts after popping the 5

	stack.Push(5)
	stack.Push(5)
	v, ok = stack.Max()
	checkEquals(7, v, ok, intp(5))
	v, ok = stack.Pop()
	checkEquals(8, v, ok, intp(5))
	v, ok = stack.Max()
	checkEquals(9, v, ok, intp(5)) // duplicate max still present

	v, ok = stack.Pop()
	checkEquals(10, v, ok, intp(5))
	v, ok = stack.Pop()
	checkEquals(11, v, ok, intp(1))
	v, ok = stack.Max()
	checkEquals(12, v, ok, intp(3))
	v, ok = stack.Pop()
	checkEquals(13, v, ok, intp(3))
	v, ok = stack.Pop()
	checkEquals(14, v, ok, nil) // popping an empty stack
	v, ok = stack.Max()
	checkEquals(15, v, ok, nil) // empty again

	if failures > 0 {
		os.Exit(1)
	}
}
