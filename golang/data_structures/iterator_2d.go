//go:build ignore

// This problem was asked by Uber.
//
// Implement a 2D iterator class. It will be initialized with an array of
// arrays, and should implement the following methods:
//
// Next(): returns the next element in the array of arrays. If there are no
// more elements, return an error.
// HasNext(): returns whether or not the iterator still has elements left.
// For example, given the input [[1, 2], [3], [], [4, 5, 6]], calling
// Next() repeatedly should output 1, 2, 3, 4, 5, 6.
//
// Do not use flatten or otherwise clone the arrays. Some of the arrays can
// be empty

package main

import (
	"errors"
	"fmt"
	"os"
	"reflect"
)

// ErrNoMoreElements is returned by Next when the iterator is exhausted (the
// Java NoSuchElementException / Python StopIteration).
var ErrNoMoreElements = errors.New("no more elements")

// Iterator is the generic iterator shape (Java's java.util.Iterator).
type Iterator[T any] interface {
	HasNext() bool
	Next() (T, error)
}

// Iterator2D holds a reference to the original slice of slices plus two
// cursors: which row we're in and which column inside it. Nothing is copied or
// flattened -- elements are read straight from the caller's slices when asked
// for -- so changes the caller makes before the cursor reaches a row are
// visible. (The constructor takes a pointer to the outer slice so rows the
// caller appends later are visible too, like the shared Java list.)
//
// advance moves the cursors forward past any exhausted or empty rows, leaving
// them on a real element (or past the last row). HasNext() and Next() both
// call it, so empty rows anywhere (leading, trailing, consecutive) are skipped.
//
// Next() returns ErrNoMoreElements when nothing is left.
//
// Time Complexity: O(1) amortized per call (each empty row is skipped once over the iterator's lifetime)
// Space Complexity: O(1)
type Iterator2D[T any] struct {
	arrays *[][]T
	row    int
	col    int
}

// NewIterator2D creates an iterator over *arrays.
func NewIterator2D[T any](arrays *[][]T) *Iterator2D[T] {
	return &Iterator2D[T]{arrays: arrays}
}

func (it *Iterator2D[T]) advance() {
	for it.row < len(*it.arrays) && it.col >= len((*it.arrays)[it.row]) {
		it.row++
		it.col = 0
	}
}

// HasNext reports whether any element is left.
func (it *Iterator2D[T]) HasNext() bool {
	it.advance()
	return it.row < len(*it.arrays)
}

// Next returns the next element or ErrNoMoreElements.
func (it *Iterator2D[T]) Next() (T, error) {
	if !it.HasNext() {
		var zero T
		return zero, ErrNoMoreElements
	}
	value := (*it.arrays)[it.row][it.col]
	it.col++
	return value, nil
}

// Drain collects everything the iterator still holds, in order.
func Drain[T any](iterator Iterator[T]) []T {
	var values []T
	for iterator.HasNext() {
		v, err := iterator.Next()
		if err != nil {
			break
		}
		values = append(values, v)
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

// rows builds a pointer to a slice of rows, as the constructor expects.
func rows[T any](r ...[]T) *[][]T {
	result := make([][]T, 0, len(r))
	result = append(result, r...)
	return &result
}

// mustNext returns the next value, panicking on error (tests only call it when an element exists).
func mustNext[T any](it Iterator[T]) T {
	v, err := it.Next()
	if err != nil {
		panic(err)
	}
	return v
}

func main() {
	result := Drain[int](NewIterator2D(rows([]int{1, 2}, []int{3}, []int{}, []int{4, 5, 6})))
	check(1, reflect.DeepEqual(result, []int{1, 2, 3, 4, 5, 6}), fmt.Sprintf("prompt example | Expected: [1 2 3 4 5 6], Got: %v", result))

	// Leading, trailing and consecutive empty rows.
	result = Drain[int](NewIterator2D(rows([]int{}, []int{1}, []int{}, []int{}, []int{2}, []int{})))
	check(2, reflect.DeepEqual(result, []int{1, 2}), fmt.Sprintf("leading/trailing/consecutive empty rows | Expected: [1 2], Got: %v", result))

	check(3, len(Drain[int](NewIterator2D(&[][]int{}))) == 0, "no rows at all")
	check(4, len(Drain[int](NewIterator2D(rows([]int{}, []int{}, []int{})))) == 0, "only empty rows")

	// Interleaving HasNext/Next, and calling HasNext repeatedly, must not skip elements.
	it := NewIterator2D(rows([]int{1}, []int{}, []int{2, 3}))
	var seen []any
	seen = append(seen, it.HasNext())
	seen = append(seen, it.HasNext())
	seen = append(seen, mustNext[int](it))
	seen = append(seen, it.HasNext())
	seen = append(seen, mustNext[int](it))
	seen = append(seen, mustNext[int](it))
	seen = append(seen, it.HasNext())
	check(5, reflect.DeepEqual(seen, []any{true, true, 1, true, 2, 3, false}), fmt.Sprintf("repeated HasNext is idempotent | Got: %v", seen))

	single := NewIterator2D(rows([]int{7}))
	single.Next()
	if _, err := single.Next(); errors.Is(err, ErrNoMoreElements) {
		check(6, true, "Next() when exhausted returns ErrNoMoreElements")
	} else {
		check(6, false, "Next() when exhausted | Expected: ErrNoMoreElements, Got: no error")
	}

	// Not flattened / cloned: rows appended to *after* construction, but before the cursor gets there, still
	// show up. A flattening implementation would have snapshotted the data in the constructor.
	arrays := [][]int{{1}, {2}}
	lazy := NewIterator2D(&arrays)
	arrays[1] = append(arrays[1], 3)
	arrays = append(arrays, []int{4})
	result = Drain[int](lazy)
	check(7, reflect.DeepEqual(result, []int{1, 2, 3, 4}),
		fmt.Sprintf("reads the caller's slices lazily (no flatten/clone) | Expected: [1 2 3 4], Got: %v", result))

	// Falsy-like elements (0, false, empty string and nil) are real elements.
	falsy := Drain[any](NewIterator2D(rows([]any{0, nil}, []any{false, ""})))
	check(8, reflect.DeepEqual(falsy, []any{0, nil, false, ""}), fmt.Sprintf("falsy values (0, nil, false, \"\") are returned | Got: %v", falsy))

	// Extra Java cases: use through the generic Iterator interface, and a very large input with many empty rows.
	var asIterator Iterator[int] = NewIterator2D(rows([]int{1, 2}, []int{}, []int{3}))
	sum := 0
	for asIterator.HasNext() {
		sum += mustNext(asIterator)
	}
	check(9, sum == 6, fmt.Sprintf("works through the generic Iterator interface | Sum: %d", sum))

	large := make([][]int, 0, 100_000)
	for i := 0; i < 100_000; i++ {
		if i%1000 == 999 {
			large = append(large, []int{i})
		} else {
			large = append(large, []int{})
		}
	}
	largeResult := Drain[int](NewIterator2D(&large))
	check(10, len(largeResult) == 100 && largeResult[0] == 999 && largeResult[99] == 99_999,
		fmt.Sprintf("100000 rows (mostly empty) are skipped iteratively | Got size: %d", len(largeResult)))

	if failures > 0 {
		os.Exit(1)
	}
}
