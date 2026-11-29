//go:build ignore

// This problem was asked by Google.
//
// A quack is a data structure combining properties of both stacks and queues. It can be viewed as a list of elements written left to right such that three operations are possible:
//
// Push(x): add a new item x to the left end of the list
// Pop(): remove and return the item on the left end of the list
// Pull(): remove the item on the right end of the list.
// Implement a quack using three stacks and O(1) additional memory, so that the amortized time for any push, pop, or pull operation is O(1)

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"reflect"
	"slices"
)

// ErrEmpty is returned by Pop and Pull on an empty quack (the Java
// NoSuchElementException / Python IndexError).
var ErrEmpty = errors.New("empty quack")

// Quack: read as a list from left to right, the quack is: left stack (top =
// left end), then right stack (bottom -> top = left -> right). Push and Pop
// work on the left stack, Pull on the right stack, so each is O(1) while its
// stack has items. When one side runs dry, the third (helper) stack lets us
// rebalance using only stack moves (pop one, push onto another) and a few
// integer counters (O(1) extra memory): all the items are on the other stack,
// and we deal the half of them nearest the empty end across to the empty
// stack, lifting the other half out of the way onto the helper and back. After
// that both sides hold about half, so at least n/2 cheap operations must
// happen before the next rebalance of that size: the O(n) rebalance is paid
// for by those operations, giving O(1) amortised cost (potential =
// | left size - right size |). The helper is empty between operations.
//
// Pull returns the removed item too (the prompt only says to remove it). Pop
// or Pull on an empty quack returns ErrEmpty. Items may be nil-able types (the
// stacks are slices used only at their end).
//
// Time Complexity: O(1) amortised for Push, Pop and Pull
// Space Complexity: O(n) for the items, O(1) beyond the three stacks
type Quack[T any] struct {
	left   []T
	right  []T
	helper []T
	moves  int64 // element transfers, to measure the amortised cost
}

// NewQuack creates an empty quack.
func NewQuack[T any]() *Quack[T] {
	return &Quack[T]{}
}

func (q *Quack[T]) move(source, target *[]T) {
	last := len(*source) - 1
	*target = append(*target, (*source)[last])
	*source = (*source)[:last]
	q.moves++
}

func popLast[T any](stack *[]T) T {
	last := len(*stack) - 1
	value := (*stack)[last]
	*stack = (*stack)[:last]
	return value
}

// Push adds a new item to the left end of the list.
func (q *Quack[T]) Push(item T) {
	q.left = append(q.left, item)
}

// Pop removes and returns the item on the left end of the list.
func (q *Quack[T]) Pop() (T, error) {
	if len(q.left) == 0 {
		if len(q.right) == 0 {
			var zero T
			return zero, fmt.Errorf("%w: pop from an empty quack", ErrEmpty)
		}
		q.rebalance(&q.right, &q.left)
	}
	return popLast(&q.left), nil
}

// Pull removes and returns the item on the right end of the list.
func (q *Quack[T]) Pull() (T, error) {
	if len(q.right) == 0 {
		if len(q.left) == 0 {
			var zero T
			return zero, fmt.Errorf("%w: pull from an empty quack", ErrEmpty)
		}
		q.rebalance(&q.left, &q.right)
	}
	return popLast(&q.right), nil
}

// rebalance moves the half of full that is nearest to the empty side onto
// empty, keeping the order of everything. In full that half is the BOTTOM
// part, because the empty side's end of the list is at the bottom of the full
// stack.
func (q *Quack[T]) rebalance(full, empty *[]T) {
	n := len(*full)
	keepTop := n / 2 // items staying in `full` (the far half)
	for i := 0; i < keepTop; i++ {
		q.move(full, &q.helper) // lift the far half out of the way
	}
	for len(*full) > 0 {
		q.move(full, empty) // deal the near half across (this reverses it, as needed)
	}
	for len(q.helper) > 0 {
		q.move(&q.helper, full) // put the far half back, order restored
	}
}

// Size returns the number of items.
func (q *Quack[T]) Size() int {
	return len(q.left) + len(q.right)
}

// Moves returns the number of element transfers between stacks so far (for measuring the amortised cost).
func (q *Quack[T]) Moves() int64 {
	return q.moves
}

// HelperIsEmpty is for tests: the helper stack must be empty between operations.
func (q *Quack[T]) HelperIsEmpty() bool {
	return len(q.helper) == 0
}

// ToList returns the items left to right (for inspection and tests).
func (q *Quack[T]) ToList() []T {
	result := slices.Clone(q.left)
	slices.Reverse(result)
	return append(result, q.right...)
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

// must returns v, panicking on error (tests only call it when an item exists).
func must[T any](v T, err error) T {
	if err != nil {
		panic(err)
	}
	return v
}

func main() {
	quack := NewQuack[int]()
	for value := 1; value <= 4; value++ {
		quack.Push(value) // list is now 4 3 2 1 (left to right)
	}
	ok := reflect.DeepEqual(quack.ToList(), []int{4, 3, 2, 1}) && must(quack.Pop()) == 4 && must(quack.Pull()) == 1 &&
		reflect.DeepEqual(quack.ToList(), []int{3, 2})
	check(1, ok, fmt.Sprintf("push 1..4 gives 4 3 2 1; pop returns 4, pull removes 1, leaving 3 2 | Got: %v", quack.ToList()))

	quack = NewQuack[int]()
	ok = quack.Size() == 0
	if _, err := quack.Pop(); !errors.Is(err, ErrEmpty) {
		ok = false
	}
	if _, err := quack.Pull(); !errors.Is(err, ErrEmpty) {
		ok = false
	}
	check(2, ok, "pop and pull on an empty quack return ErrEmpty")

	quack = NewQuack[int]()
	for value := 1; value <= 7; value++ {
		quack.Push(value)
	}
	var pulled []int
	for i := 0; i < 7; i++ {
		pulled = append(pulled, must(quack.Pull()))
	}
	check(3, reflect.DeepEqual(pulled, []int{1, 2, 3, 4, 5, 6, 7}) && quack.Size() == 0,
		fmt.Sprintf("pulling everything returns the oldest first (queue behaviour) | Got: %v", pulled))

	quack = NewQuack[int]()
	for value := 1; value <= 7; value++ {
		quack.Push(value)
	}
	var popped []int
	for i := 0; i < 7; i++ {
		popped = append(popped, must(quack.Pop()))
	}
	check(4, reflect.DeepEqual(popped, []int{7, 6, 5, 4, 3, 2, 1}),
		fmt.Sprintf("popping everything returns the newest first (stack behaviour) | Got: %v", popped))

	testNumber := 4
	configs := [][4]int{{167, 1, 1, 1}, {168, 3, 1, 1}, {169, 1, 3, 1}, {170, 1, 1, 3}}
	for _, config := range configs {
		testNumber++
		rng := rand.New(rand.NewSource(int64(config[0])))
		total := config[1] + config[2] + config[3]
		subject := NewQuack[int]()
		var oracle []int // index 0 is the left end (ArrayDeque first)
		bad := ""
		for step := 0; step < 5000; step++ {
			roll := rng.Intn(total)
			action := 2 // push, pop, pull
			if roll < config[1] {
				action = 0
			} else if roll < config[1]+config[2] {
				action = 1
			}
			if action == 0 {
				subject.Push(step)
				oracle = append([]int{step}, oracle...)
			} else if len(oracle) == 0 {
				continue
			} else if action == 1 {
				first := oracle[0]
				oracle = oracle[1:]
				if must(subject.Pop()) != first {
					bad = fmt.Sprintf("pop mismatch at step %d", step)
					break
				}
			} else {
				last := oracle[len(oracle)-1]
				oracle = oracle[:len(oracle)-1]
				if must(subject.Pull()) != last {
					bad = fmt.Sprintf("pull mismatch at step %d", step)
					break
				}
			}
			if !subject.HelperIsEmpty() || !slices.Equal(subject.ToList(), oracle) {
				bad = fmt.Sprintf("state mismatch or helper not empty at step %d", step)
				break
			}
		}
		check(testNumber, bad == "", fmt.Sprintf("5000 seeded random operations (weights push/pop/pull = %d, %d, %d) match a plain slice deque; the helper stack is empty after every operation | %s",
			config[1], config[2], config[3], bad))
	}

	testNumber++
	measured := NewQuack[int]()
	var operations int64
	for value := 0; value < 20_000; value++ {
		measured.Push(value)
		operations++
	}
	for i := 0; i < 10_000; i++ {
		measured.Pull()
		measured.Pop()
		operations += 2
	}
	check(testNumber, measured.Moves() <= 4*operations, fmt.Sprintf("alternating pull and pop after 20000 pushes: %d element moves over %d operations (amortised under 4 per operation)",
		measured.Moves(), operations))

	testNumber++
	measured = NewQuack[int]()
	operations = 0
	for value := 0; value < 1000; value++ {
		measured.Push(value)
		operations++
	}
	for i := 0; i < 200_000; i++ { // a pull then a push, over and over, from a full queue-like state
		measured.Pull()
		measured.Push(0)
		operations += 2
	}
	for i := 0; i < 200_000; i++ { // then a pop and a pull alternating on the same quack
		measured.Pop()
		measured.Pull()
		measured.Push(0)
		measured.Push(0)
		operations += 4
	}
	check(testNumber, measured.Moves() <= 4*operations, fmt.Sprintf("repeated worst-case patterns stay amortised O(1): %d moves over %d operations",
		measured.Moves(), operations))

	// Extra Java case: nil items are ordinary items (pointer type models Java null).
	testNumber++
	x := "x"
	withNulls := NewQuack[*string]()
	withNulls.Push(nil)
	withNulls.Push(&x)
	withNulls.Push(nil)
	ok = withNulls.Size() == 3 && must(withNulls.Pull()) == nil
	second := must(withNulls.Pull())
	ok = ok && second != nil && *second == "x" && must(withNulls.Pop()) == nil && withNulls.Size() == 0
	check(testNumber, ok, "nil items are stored and returned like any other item")

	if failures > 0 {
		os.Exit(1)
	}
}
