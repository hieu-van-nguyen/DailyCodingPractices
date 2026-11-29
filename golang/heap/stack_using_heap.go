//go:build ignore

// This problem was asked by Amazon.
//
// Implement a stack API using only a heap. A stack implements the
// following methods:
//
// push(item), which adds an element to the stack
// pop(), which removes and returns the most recently added element (or
// throws an error if there is nothing on the stack)
// Recall that a heap has the following operations:
//
// push(item), which adds a new key to the heap
// pop(), which removes and returns the max value of the heap

package main

import (
	"container/heap"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"reflect"
	"slices"
)

// errEmpty is returned when popping from an empty heap or stack (Java: NoSuchElementException).
var errEmpty = errors.New("pop from empty")

// int64MaxHeap implements heap.Interface as a max-heap of int64 keys.
type int64MaxHeap []int64

func (h int64MaxHeap) Len() int           { return len(h) }
func (h int64MaxHeap) Less(i, j int) bool { return h[i] > h[j] }
func (h int64MaxHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *int64MaxHeap) Push(x any)        { *h = append(*h, x.(int64)) }
func (h *int64MaxHeap) Pop() any {
	old := *h
	last := len(old) - 1
	top := old[last]
	*h = old[:last]
	return top
}

// MaxHeap is the only structure the stack may use: Push(item) and Pop() returning the maximum. It is a thin
// wrapper over container/heap with a max-ordered slice (Go's heap package is ordered by Less). The heap holds
// plain int64 keys.
type MaxHeap struct {
	data int64MaxHeap
}

// NewMaxHeap returns an empty MaxHeap.
func NewMaxHeap() *MaxHeap {
	return &MaxHeap{}
}

// Push adds a key to the heap.
func (h *MaxHeap) Push(item int64) {
	heap.Push(&h.data, item)
}

// Pop removes and returns the maximum; returns an error when empty.
func (h *MaxHeap) Pop() (int64, error) {
	if h.data.Len() == 0 {
		return 0, fmt.Errorf("heap: %w", errEmpty)
	}
	return heap.Pop(&h.data).(int64), nil
}

// Size returns the number of keys in the heap.
func (h *MaxHeap) Size() int {
	return h.data.Len()
}

// HeapStack is a stack built only on a MaxHeap.
//
// "Most recently added" must be the maximum, so each pushed element is paired with a strictly increasing
// sequence number and the heap is ordered by that number: the newest push always has the largest number and
// therefore pops first. The heap itself only ever holds those sequence numbers (keeping its contract: push a
// key, pop the max); a map takes each sequence number back to the real value, so the stack can hold
// arbitrary, even non-comparable (or nil) values.
//
// Pop() on an empty stack returns an error (Java: NoSuchElementException, Python: IndexError).
//
// Time Complexity: O(log n) per push/pop
// Space Complexity: O(n)
type HeapStack[T any] struct {
	heap    *MaxHeap
	values  map[int64]T
	counter int64
}

// NewHeapStack returns an empty HeapStack.
func NewHeapStack[T any]() *HeapStack[T] {
	return &HeapStack[T]{heap: NewMaxHeap(), values: map[int64]T{}}
}

// Push adds an item on top of the stack.
func (s *HeapStack[T]) Push(item T) {
	s.counter++
	s.values[s.counter] = item
	s.heap.Push(s.counter)
}

// Pop removes and returns the most recently pushed item; returns an error when the stack is empty.
func (s *HeapStack[T]) Pop() (T, error) {
	var zero T
	if s.heap.Size() == 0 {
		return zero, fmt.Errorf("stack: %w", errEmpty)
	}
	key, _ := s.heap.Pop()
	value := s.values[key]
	delete(s.values, key)
	return value, nil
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

// mustPop pops and panics on error; used where the tests expect a value.
func mustPop[T any](s *HeapStack[T]) T {
	v, err := s.Pop()
	if err != nil {
		panic(err)
	}
	return v
}

func main() {
	s := NewHeapStack[string]()
	s.Push("a")
	s.Push("b")
	s.Push("c")
	got := []string{mustPop(s), mustPop(s), mustPop(s)}
	check(1, slices.Equal(got, []string{"c", "b", "a"}), fmt.Sprintf("LIFO order | Expected: [c b a], Got: %v", got))

	// Interleaved push/pop is the shape that catches an implementation that only works for
	// push-all-then-pop-all.
	t := NewHeapStack[int]()
	t.Push(1)
	t.Push(2)
	first := mustPop(t)
	t.Push(3)
	t.Push(4)
	var rest []int
	for i := 0; i < 3; i++ {
		rest = append(rest, mustPop(t))
	}
	check(2, first == 2 && slices.Equal(rest, []int{4, 3, 1}),
		fmt.Sprintf("interleaved push/pop | Expected: 2 then [4 3 1], Got: %d then %v", first, rest))

	// Values smaller and larger than earlier ones: order is by arrival, not by value (a plain max-heap of the
	// values would get this wrong).
	u := NewHeapStack[int]()
	for _, value := range []int{50, 10, 99, 1} {
		u.Push(value)
	}
	var gotU []int
	for i := 0; i < 4; i++ {
		gotU = append(gotU, mustPop(u))
	}
	check(3, slices.Equal(gotU, []int{1, 99, 10, 50}),
		fmt.Sprintf("order follows arrival, not value | Expected: [1 99 10 50], Got: %v", gotU))

	// Duplicates.
	v := NewHeapStack[string]()
	v.Push("x")
	v.Push("x")
	check(4, mustPop(v) == "x" && mustPop(v) == "x", "duplicate values both returned")

	_, err := NewHeapStack[int]().Pop()
	check(5, errors.Is(err, errEmpty), "pop on empty returns an error (Java: NoSuchElementException)")

	// Emptying the stack and reusing it.
	w := NewHeapStack[int]()
	w.Push(1)
	mustPop(w)
	_, err = w.Pop()
	emptied := errors.Is(err, errEmpty)
	w.Push(7)
	check(6, emptied && mustPop(w) == 7, "pop after emptying fails, and the stack is reusable after being emptied")

	// Arbitrary (non-numeric, non-comparable) values work, including nil.
	x := NewHeapStack[any]()
	m := map[string]int{"k": 1}
	x.Push(m)
	x.Push(nil)
	check(7, mustPop(x) == nil && reflect.DeepEqual(m, mustPop(x)), "non-comparable values (map, nil)")

	// Larger run against a plain slice used as a reference stack.
	r := rand.New(rand.NewSource(3))
	heapStack := NewHeapStack[int]()
	var reference []int
	ok := true
	for step := 0; step < 500; step++ {
		if len(reference) > 0 && r.Float64() < 0.45 {
			top := reference[len(reference)-1]
			reference = reference[:len(reference)-1]
			ok = ok && mustPop(heapStack) == top
		} else {
			value := r.Intn(1001)
			heapStack.Push(value)
			reference = append(reference, value)
		}
	}
	check(8, ok, "500 seeded random operations agree with a plain list stack")

	if failures > 0 {
		os.Exit(1)
	}
}
