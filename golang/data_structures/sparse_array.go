//go:build ignore

// This problem was asked by Facebook.
//
// You have a large array with most of the elements as zero.
//
// Use a more space-efficient data structure, SparseArray, that implements
// the same interface:
//
// - NewSparseArray(arr, size): initialize with the original large array and size.
// - Set(i, val): updates index at i with val.
// - Get(i): gets the value at index i

package main

import (
	"errors"
	"fmt"
	"os"
)

// ErrIndexOutOfBounds is returned for indices outside [0, size) (the Java IndexOutOfBoundsException).
var ErrIndexOutOfBounds = errors.New("index out of bounds")

// ErrInvalidSize is returned for a negative size (the Java IllegalArgumentException).
var ErrInvalidSize = errors.New("size must be non-negative")

// SparseArray stores only the non-zero entries in a map {index: value}; every
// other index is implicitly 0. Setting a position to 0 removes its entry, so
// memory stays proportional to the number of non-zeros. The constructor plays
// the role of init(arr, size): it copies the first size elements of arr (fewer
// if arr is shorter).
//
// Indices outside [0, size) return ErrIndexOutOfBounds, like a real array
// would panic.
//
// Time Complexity: O(1) average for Get/Set; O(size) for init (one scan)
// Space Complexity: O(k), where k is the number of non-zero elements
type SparseArray struct {
	size   int
	values map[int]int64
}

// NewSparseArray returns ErrInvalidSize for a negative size.
func NewSparseArray(arr []int64, size int) (*SparseArray, error) {
	if size < 0 {
		return nil, ErrInvalidSize
	}
	s := &SparseArray{size: size, values: make(map[int]int64)}
	limit := min(len(arr), size)
	for i := 0; i < limit; i++ {
		if arr[i] != 0 {
			s.values[i] = arr[i]
		}
	}
	return s, nil
}

// Size returns the logical length.
func (s *SparseArray) Size() int {
	return s.size
}

// StoredCount returns the number of entries actually stored (the non-zero elements).
func (s *SparseArray) StoredCount() int {
	return len(s.values)
}

func (s *SparseArray) check(i int) error {
	if i < 0 || i >= s.size {
		return fmt.Errorf("%w: index %d out of range for size %d", ErrIndexOutOfBounds, i, s.size)
	}
	return nil
}

// Set updates index i with val.
func (s *SparseArray) Set(i int, val int64) error {
	if err := s.check(i); err != nil {
		return err
	}
	if val == 0 {
		delete(s.values, i)
	} else {
		s.values[i] = val
	}
	return nil
}

// Get returns the value at index i.
func (s *SparseArray) Get(i int) (int64, error) {
	if err := s.check(i); err != nil {
		return 0, err
	}
	return s.values[i], nil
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

// at reads index i and ignores the error (tests only call it with valid indices).
func at(s *SparseArray, i int) int64 {
	v, _ := s.Get(i)
	return v
}

func main() {
	arr := make([]int64, 1000)
	arr[3] = 7
	arr[500] = -2
	arr[999] = 9
	sparse, _ := NewSparseArray(arr, 1000)

	check(1, at(sparse, 3) == 7 && at(sparse, 500) == -2 && at(sparse, 999) == 9, "non-zero values read back")
	check(2, at(sparse, 0) == 0 && at(sparse, 998) == 0, "untouched indices are 0")
	check(3, sparse.StoredCount() == 3, fmt.Sprintf("only 3 entries stored for 1000 slots | Got: %d", sparse.StoredCount()))

	sparse.Set(10, 5)
	check(4, at(sparse, 10) == 5 && sparse.StoredCount() == 4, "set a new non-zero value")

	sparse.Set(3, 0)
	check(5, at(sparse, 3) == 0 && sparse.StoredCount() == 3, "setting 0 frees the entry")

	sparse.Set(500, 11)
	check(6, at(sparse, 500) == 11, "overwrite existing value")

	// The Python test numbers both out-of-range checks 7; here they are numbered consecutively.
	if _, err := sparse.Get(1000); errors.Is(err, ErrIndexOutOfBounds) {
		check(7, true, "Get(1000) returns ErrIndexOutOfBounds")
	} else {
		check(7, false, "Get(1000) | Expected: ErrIndexOutOfBounds, Got: no error")
	}
	if err := sparse.Set(-1, 1); errors.Is(err, ErrIndexOutOfBounds) {
		check(8, true, "Set(-1, 1) returns ErrIndexOutOfBounds")
	} else {
		check(8, false, "Set(-1, 1) | Expected: ErrIndexOutOfBounds, Got: no error")
	}

	shorter, _ := NewSparseArray([]int64{1, 0, 2, 3}, 2)
	check(9, shorter.Size() == 2 && at(shorter, 0) == 1 && at(shorter, 1) == 0 && shorter.StoredCount() == 1,
		"size smaller than arr truncates")

	longer, _ := NewSparseArray([]int64{4}, 3)
	ok := longer.Size() == 3 && at(longer, 0) == 4 && at(longer, 2) == 0
	if _, err := NewSparseArray([]int64{}, -1); !errors.Is(err, ErrInvalidSize) {
		ok = false
	}
	check(10, ok, "size larger than arr pads with zeros, and a negative size returns ErrInvalidSize")

	if failures > 0 {
		os.Exit(1)
	}
}
