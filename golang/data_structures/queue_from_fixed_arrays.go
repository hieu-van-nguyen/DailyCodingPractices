//go:build ignore

// This problem was asked by Netflix.
//
// Implement a queue using a set of fixed-length arrays.
//
// The queue should support Enqueue, Dequeue, and GetSize operations.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"reflect"
)

// ErrEmpty is returned by Dequeue on an empty queue (the Java NoSuchElementException).
var ErrEmpty = errors.New("dequeue from an empty queue")

// ErrInvalidBlockSize is returned when the block size is less than 1 (the Java IllegalArgumentException).
var ErrInvalidBlockSize = errors.New("block_size must be a positive integer")

type block[T any] struct {
	slots []T
	next  *block[T]
}

func newBlock[T any](size int) *block[T] {
	return &block[T]{slots: make([]T, size)}
}

// QueueFromFixedArrays is a linked chain of fixed-length arrays ("blocks") --
// the Go port of the Python FixedArrayQueue. Every block is an array of
// exactly blockSize slots, created once and never resized, plus a link to the
// next block.
//   - Enqueue writes at the tail position of the last block; when that block is
//     full a new fixed-length block is linked on.
//   - Dequeue reads from the head position of the first block, clears the slot,
//     and drops the block once all of its slots are consumed (it is then garbage
//     collected, so memory follows the queue size).
//   - when the queue becomes empty both positions are reset so the remaining
//     block is reused.
//
// At most ceil(size / blockSize) + 1 blocks exist at any time. The size is
// tracked explicitly, so a zero/nil value is a perfectly valid item.
//
// Time Complexity: O(1) per operation (amortised over the cheap block allocation)
// Space Complexity: O(n) for n queued items
type QueueFromFixedArrays[T any] struct {
	blockSize int
	head      *block[T]
	tail      *block[T]
	headIndex int // next slot to read in the head block
	tailIndex int // next slot to write in the tail block
	size      int
}

// NewDefaultQueueFromFixedArrays creates a queue with the default block size of 4.
func NewDefaultQueueFromFixedArrays[T any]() *QueueFromFixedArrays[T] {
	q, _ := NewQueueFromFixedArrays[T](4)
	return q
}

// NewQueueFromFixedArrays returns ErrInvalidBlockSize unless blockSize is at least 1.
func NewQueueFromFixedArrays[T any](blockSize int) (*QueueFromFixedArrays[T], error) {
	if blockSize < 1 {
		return nil, ErrInvalidBlockSize
	}
	first := newBlock[T](blockSize)
	return &QueueFromFixedArrays[T]{blockSize: blockSize, head: first, tail: first}, nil
}

// Enqueue adds an item at the tail.
func (q *QueueFromFixedArrays[T]) Enqueue(item T) {
	if q.tailIndex == q.blockSize {
		b := newBlock[T](q.blockSize)
		q.tail.next = b
		q.tail = b
		q.tailIndex = 0
	}
	q.tail.slots[q.tailIndex] = item
	q.tailIndex++
	q.size++
}

// Dequeue removes and returns the oldest item; returns ErrEmpty when the queue is empty.
func (q *QueueFromFixedArrays[T]) Dequeue() (T, error) {
	var zero T
	if q.size == 0 {
		return zero, ErrEmpty
	}
	array := q.head.slots
	item := array[q.headIndex]
	array[q.headIndex] = zero // do not keep the item alive
	q.headIndex++
	q.size--
	if q.size == 0 {
		q.head = q.tail // reuse the last block from the start
		q.headIndex = 0
		q.tailIndex = 0
	} else if q.headIndex == q.blockSize {
		q.head = q.head.next
		q.headIndex = 0
	}
	return item, nil
}

// GetSize returns the number of queued items.
func (q *QueueFromFixedArrays[T]) GetSize() int {
	return q.size
}

// BlockLengths returns the lengths of the arrays currently in use (all equal to blockSize).
func (q *QueueFromFixedArrays[T]) BlockLengths() []int {
	var lengths []int
	for b := q.head; b != nil; b = b.next {
		lengths = append(lengths, len(b.slots))
	}
	return lengths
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
	queue, _ := NewQueueFromFixedArrays[int](3)
	for value := 1; value <= 8; value++ {
		queue.Enqueue(value)
	}
	var first []int
	for i := 0; i < 3; i++ {
		first = append(first, must(queue.Dequeue()))
	}
	check(1, reflect.DeepEqual(first, []int{1, 2, 3}) && queue.GetSize() == 5,
		fmt.Sprintf("enqueue 1..8 then dequeue 3 (FIFO order, size 5) | Got: %v, size %d", first, queue.GetSize()))

	fresh := NewDefaultQueueFromFixedArrays[int]()
	ok := fresh.GetSize() == 0
	if _, err := fresh.Dequeue(); !errors.Is(err, ErrEmpty) {
		ok = false
	}
	check(2, ok, "a new queue has size 0 and Dequeue on it returns ErrEmpty")

	mixed, _ := NewQueueFromFixedArrays[any](2)
	items := []any{nil, 0, false, "", nil}
	for _, item := range items {
		mixed.Enqueue(item)
	}
	got := make([]any, len(items))
	for i := range got {
		got[i] = must(mixed.Dequeue())
	}
	same := true
	for i := range items {
		same = same && reflect.DeepEqual(items[i], got[i]) &&
			(items[i] == nil || reflect.TypeOf(items[i]) == reflect.TypeOf(got[i]))
	}
	check(3, same, fmt.Sprintf("nil, 0, false and \"\" are real items, returned with their types (size is tracked, not inferred from slots) | Got: %v", got))

	var accepted []int
	for _, bad := range []int{0, -1, math.MinInt32} {
		if _, err := NewQueueFromFixedArrays[int](bad); err == nil {
			accepted = append(accepted, bad)
		}
	}
	// The Python test also feeds 2.5, "3", True and None; those wrong types cannot be expressed with an int parameter.
	check(4, len(accepted) == 0, fmt.Sprintf("invalid block sizes return ErrInvalidBlockSize | Accepted: %v", accepted))

	testNumber := 4
	for _, blockSize := range []int{1, 2, 3, 7, 64} {
		testNumber++
		rng := rand.New(rand.NewSource(int64(160 + blockSize)))
		qq, _ := NewQueueFromFixedArrays[int](blockSize)
		var oracle []int
		bad := ""
		for step := 0; step < 6000; step++ {
			if len(oracle) > 0 && rng.Float64() < 0.48 {
				want := oracle[0]
				oracle = oracle[1:]
				if must(qq.Dequeue()) != want {
					bad = fmt.Sprintf("dequeue differs at step %d", step)
					break
				}
			} else {
				value := rng.Intn(100)
				qq.Enqueue(value)
				oracle = append(oracle, value)
			}
			lengths := qq.BlockLengths()
			allFixed := true
			for _, length := range lengths {
				allFixed = allFixed && length == blockSize
			}
			if qq.GetSize() != len(oracle) || len(lengths) > (len(oracle)+blockSize-1)/blockSize+1 || !allFixed {
				bad = fmt.Sprintf("size or block invariant broken at step %d", step)
				break
			}
		}
		check(testNumber, bad == "", fmt.Sprintf("block size %d: 6000 seeded random operations match a plain slice queue; every block stays a fixed-length array and the block count stays within ceil(size/%d) + 1 | %s",
			blockSize, blockSize, bad))
	}

	testNumber++
	big, _ := NewQueueFromFixedArrays[int](4)
	for value := 0; value < 10_000; value++ {
		big.Enqueue(value)
	}
	peak := len(big.BlockLengths())
	drainedInOrder := true
	for value := 0; value < 10_000; value++ {
		drainedInOrder = drainedInOrder && must(big.Dequeue()) == value
	}
	check(testNumber, drainedInOrder && peak == 2500 && len(big.BlockLengths()) == 1 && big.GetSize() == 0,
		fmt.Sprintf("10000 items use 2500 blocks and drain back to one reusable block | Peak %d, now %d",
			peak, len(big.BlockLengths())))

	testNumber++
	steady, _ := NewQueueFromFixedArrays[int](4)
	most := 0
	for value := 0; value < 100_000; value++ {
		steady.Enqueue(value)
		if value >= 2 {
			steady.Dequeue()
		}
		most = max(most, len(steady.BlockLengths()))
	}
	check(testNumber, most <= 2 && steady.GetSize() == 2,
		fmt.Sprintf("100000 enqueue/dequeue pairs on a queue of about 2 items never use more than 2 blocks (memory does not grow with traffic) | Max blocks: %d", most))

	if failures > 0 {
		os.Exit(1)
	}
}
