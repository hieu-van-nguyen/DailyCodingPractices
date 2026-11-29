//go:build ignore

// This problem was asked by Microsoft.
//
// Implement 3 stacks using a single list:
//
// class Stack {
//     private final List<T> list = new ArrayList<>();
//
//     public T pop(int stackNumber);
//
//     public void push(T item, int stackNumber);
// }

package main

import (
	"errors"
	"fmt"
	"os"
	"slices"
)

// ErrEmptyStack is returned by Pop on an empty stack (Java NoSuchElementException).
var ErrEmptyStack = errors.New("pop from empty stack")

// ErrBadStackNumber is returned for stack numbers outside 0..2 (Java IllegalArgumentException).
var ErrBadStackNumber = errors.New("stackNumber must be 0, 1 or 2")

// ThreeStacksOneList implements three stacks on one backing slice.
//
// Interleaved layout: stack k (0, 1 or 2) stores its i-th element at index 3 * i + k of the single backing
// list. Each stack's elements are therefore in their own residue class mod 3, so the stacks can never overlap,
// and each push/pop only touches the end of its own slice.
//
// Because the list is contiguous, a shorter stack leaves unused slots ("holes", stored as the zero value)
// behind a longer one; sizes tracks each stack's real length so holes are never read. Trailing holes are
// trimmed after a pop so the list shrinks when the top of the layout empties.
//
// Pop on an empty stack returns ErrEmptyStack; stack numbers outside 0..2 return ErrBadStackNumber. Zero
// values (nil for T = any) may be stored and are returned unchanged.
//
// Time Complexity: O(1) amortized for both operations
// Space Complexity: O(3 * max stack size) -- the price of interleaving when one stack grows much larger
// than the others
type ThreeStacksOneList[T any] struct {
	list  []T
	sizes [3]int
}

// NewThreeStacksOneList creates an empty set of three stacks.
func NewThreeStacksOneList[T any]() *ThreeStacksOneList[T] {
	return &ThreeStacksOneList[T]{}
}

// BackingList returns a copy of the single backing list (including holes as zero values).
func (s *ThreeStacksOneList[T]) BackingList() []T {
	return slices.Clone(s.list)
}

func checkStackNumber(stackNumber int) error {
	if stackNumber < 0 || stackNumber > 2 {
		return ErrBadStackNumber
	}
	return nil
}

// Push adds item on top of the given stack.
func (s *ThreeStacksOneList[T]) Push(item T, stackNumber int) error {
	if err := checkStackNumber(stackNumber); err != nil {
		return err
	}
	index := 3*s.sizes[stackNumber] + stackNumber
	var zero T
	for len(s.list) <= index {
		s.list = append(s.list, zero)
	}
	s.list[index] = item
	s.sizes[stackNumber]++
	return nil
}

// Pop removes and returns the top of the given stack.
func (s *ThreeStacksOneList[T]) Pop(stackNumber int) (T, error) {
	var zero T
	if err := checkStackNumber(stackNumber); err != nil {
		return zero, err
	}
	if s.sizes[stackNumber] == 0 {
		return zero, fmt.Errorf("%w %d", ErrEmptyStack, stackNumber)
	}
	s.sizes[stackNumber]--
	index := 3*s.sizes[stackNumber] + stackNumber
	item := s.list[index]
	s.list[index] = zero
	s.list = s.list[:s.liveEnd()]
	return item, nil
}

// liveEnd is the smallest list length that still covers every live element.
func (s *ThreeStacksOneList[T]) liveEnd() int {
	end := 0
	for k := 0; k < 3; k++ {
		if s.sizes[k] > 0 {
			end = max(end, 3*s.sizes[k]-3+k+1)
		}
	}
	return end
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

// mustPop pops and ignores the error (tests only use it where success is expected).
func mustPop[T any](s *ThreeStacksOneList[T], n int) T {
	v, _ := s.Pop(n)
	return v
}

func main() {
	s := NewThreeStacksOneList[string]()
	s.Push("a1", 0)
	s.Push("b1", 1)
	s.Push("c1", 2)
	s.Push("a2", 0)
	s.Push("a3", 0)
	s.Push("b2", 1)

	got := []string{mustPop(s, 0), mustPop(s, 1), mustPop(s, 2), mustPop(s, 0), mustPop(s, 1), mustPop(s, 0)}
	expected := []string{"a3", "b2", "c1", "a2", "b1", "a1"}
	check(1, slices.Equal(got, expected), fmt.Sprintf("interleaved pushes, per-stack LIFO order | Expected: %v, Got: %v", expected, got))

	t := NewThreeStacksOneList[int]()
	t.Push(1, 0)
	t.Push(2, 1)
	t.Push(3, 2)
	check(2, slices.Equal(t.BackingList(), []int{1, 2, 3}), fmt.Sprintf("one backing list holds all three | Got: %v", t.BackingList()))

	t.Push(4, 0)
	t.Push(5, 0)
	ok := mustPop(t, 1) == 2 && mustPop(t, 0) == 5 && mustPop(t, 0) == 4 && mustPop(t, 0) == 1 && mustPop(t, 2) == 3
	check(3, ok, "stacks are independent: popping one doesn't disturb the others")
	check(4, len(t.BackingList()) == 0, fmt.Sprintf("list shrinks back to empty | Got: %v", t.BackingList()))

	u := NewThreeStacksOneList[any]()
	for i := 0; i < 5; i++ {
		u.Push(i, 1)
	}
	u.Push("x", 0)
	ok = true
	for i := 4; i >= 0; i-- {
		ok = ok && mustPop(u, 1) == i
	}
	ok = ok && mustPop(u, 0) == "x"
	check(5, ok, "one deep stack beside shallow ones")

	_, err := NewThreeStacksOneList[int]().Pop(0)
	check(6, errors.Is(err, ErrEmptyStack), "pop from empty raises NoSuchElementException (ErrEmptyStack)")

	err = NewThreeStacksOneList[int]().Push(1, 3)
	check(7, errors.Is(err, ErrBadStackNumber), "bad stack number raises IllegalArgumentException (ErrBadStackNumber)")

	v := NewThreeStacksOneList[any]()
	v.Push(nil, 0)
	v.Push(nil, 0)
	v1, err1 := v.Pop(0)
	v2, err2 := v.Pop(0)
	ok = v1 == nil && v2 == nil && err1 == nil && err2 == nil
	check(8, ok, "null values are stored and returned, not mistaken for holes")

	if failures > 0 {
		os.Exit(1)
	}
}
