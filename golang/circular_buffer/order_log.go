//go:build ignore

// This problem was asked by Twitter.
//
// You run an e-commerce website and want to record the last N order ids in a
// log. Implement a data structure to accomplish this, with the following API:
//
// Record(orderId): adds the orderId to the log
// GetLast(i): gets the ith last element from the log. i is guaranteed to be
// smaller than or equal to N.
//
// You should be as efficient with time and space as possible.
//
// Design note: GetLast uses 1-based indexing, matching "the 1st last / most
// recent element" as i=1, up through i=N for the oldest element still
// retained in the last-N window.

package main

import (
	"errors"
	"fmt"
	"os"
)

// ErrInvalidCapacity is returned for a capacity of zero or less (Java's IllegalArgumentException).
var ErrInvalidCapacity = errors.New("capacity must be positive")

// ErrIndexOutOfRange is returned by GetLast for an invalid i (Java's IndexOutOfBoundsException).
var ErrIndexOutOfRange = errors.New("index out of range")

// OrderLog keeps the last N order ids.
//
// Fixed-size circular buffer of capacity N. Only the most recent N order ids are ever kept; older ones are
// overwritten in place. A capacity of zero or less makes NewOrderLog return ErrInvalidCapacity.
//
// Time Complexity: O(1) for both Record and GetLast
// Space Complexity: O(N)
type OrderLog[T any] struct {
	capacity      int
	buffer        []T
	totalRecorded int64
}

// NewOrderLog creates a log that retains the last capacity order ids.
func NewOrderLog[T any](capacity int) (*OrderLog[T], error) {
	if capacity <= 0 {
		return nil, ErrInvalidCapacity
	}
	return &OrderLog[T]{capacity: capacity, buffer: make([]T, capacity)}, nil
}

// Record adds the order id to the log, overwriting the oldest one once N have been recorded.
func (l *OrderLog[T]) Record(orderID T) {
	idx := int(l.totalRecorded % int64(l.capacity))
	l.buffer[idx] = orderID
	l.totalRecorded++
}

// GetLast returns the ith last order id (1 = most recent). It returns an error wrapping ErrIndexOutOfRange
// unless 1 <= i <= min(recorded so far, N).
func (l *OrderLog[T]) GetLast(i int) (T, error) {
	available := min(l.totalRecorded, int64(l.capacity))
	if i < 1 || int64(i) > available {
		var zero T
		return zero, fmt.Errorf("i must be between 1 and %d, got %d: %w", available, i, ErrIndexOutOfRange)
	}

	idx := int((l.totalRecorded - int64(i)) % int64(l.capacity))
	return l.buffer[idx], nil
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

// last returns GetLast's value, treating an error as "no value" (-1 never matches a recorded id).
func last(l *OrderLog[int], i int) int {
	v, err := l.GetLast(i)
	if err != nil {
		return -1
	}
	return v
}

func main() {
	// Test 1: basic most-recent lookup (i=1).
	log, _ := NewOrderLog[int](3)
	for _, orderID := range []int{10, 20, 30, 40, 50} {
		log.Record(orderID)
	}
	check(1, last(log, 1) == 50, "most recent lookup (i=1)")

	// Test 2: i=N returns the oldest order still retained (wraparound past capacity has already overwritten
	// 10 and 20).
	check(2, last(log, 3) == 30, "i=N returns the oldest retained order")

	// Test 3: middle index.
	check(3, last(log, 2) == 40, "middle index")

	// Test 4: log with fewer records than capacity.
	smallLog, _ := NewOrderLog[int](5)
	smallLog.Record(1)
	smallLog.Record(2)
	check(4, last(smallLog, 1) == 2 && last(smallLog, 2) == 1, "log with fewer records than capacity")

	// Test 5: out-of-range i raises.
	_, err := smallLog.GetLast(3)
	check(5, errors.Is(err, ErrIndexOutOfRange), "out-of-range i returns an index-out-of-range error")

	// Test 6: i=0 raises.
	_, err = log.GetLast(0)
	check(6, errors.Is(err, ErrIndexOutOfRange), "i=0 returns an index-out-of-range error")

	if failures > 0 {
		os.Exit(1)
	}
}
