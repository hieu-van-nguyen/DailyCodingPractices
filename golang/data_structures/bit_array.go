//go:build ignore

// This problem was asked by Amazon.
//
// Implement a bit array.
//
// A bit array is a space efficient array that holds a value of 1 or 0 at
// each index.
//
// init(size): initialize the array with size
// set(i, val): updates index at i with val where val is either 1 or 0.
// get(i): gets the value at index i
package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
)

// Sentinel errors, standing in for Java's exception types.
var (
	ErrIndexOutOfRange = errors.New("index out of range")
	ErrInvalidArgument = errors.New("invalid argument")
)

// BitArray packs 8 bits per byte into a []byte, so size bits take ceil(size / 8) bytes instead of one object
// (or even one byte) per bit. Bit i lives in byte i / 8 at position i % 8. NewBitArray is init(size).
//
// All bits start at 0. Out-of-range indices return ErrIndexOutOfRange and values other than 0 or 1 return
// ErrInvalidArgument; a negative size returns ErrInvalidArgument.
//
// Time Complexity: O(1) per Get/Set
// Space Complexity: O(size / 8)
type BitArray struct {
	size  int
	bytes []byte
}

// NewBitArray initializes the array with size bits, all 0.
func NewBitArray(size int) (*BitArray, error) {
	if size < 0 {
		return nil, fmt.Errorf("%w: size must be non-negative", ErrInvalidArgument)
	}
	return &BitArray{size: size, bytes: make([]byte, (size+7)/8)}, nil
}

// Size returns the number of bits.
func (b *BitArray) Size() int {
	return b.size
}

// ByteCount returns the number of bytes backing the array (for tests).
func (b *BitArray) ByteCount() int {
	return len(b.bytes)
}

func (b *BitArray) checkIndex(i int) error {
	if i < 0 || i >= b.size {
		return fmt.Errorf("%w: index %d out of range for size %d", ErrIndexOutOfRange, i, b.size)
	}
	return nil
}

// Set sets the bit at index i to val (0 or 1). The index is validated before the value, as in the Python.
func (b *BitArray) Set(i int, val int) error {
	if err := b.checkIndex(i); err != nil {
		return err
	}
	if val != 0 && val != 1 {
		return fmt.Errorf("%w: val must be 0 or 1", ErrInvalidArgument)
	}
	if val == 1 {
		b.bytes[i/8] |= byte(1 << (i % 8))
	} else {
		b.bytes[i/8] &^= byte(1 << (i % 8))
	}
	return nil
}

// Get returns the bit (0 or 1) at index i.
func (b *BitArray) Get(i int) (int, error) {
	if err := b.checkIndex(i); err != nil {
		return 0, err
	}
	return int(b.bytes[i/8]>>(i%8)) & 1, nil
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

// bit reads a bit that is known to be in range.
func bit(b *BitArray, i int) int {
	v, _ := b.Get(i)
	return v
}

// mustSet sets a bit that is known to be in range with a valid value.
func mustSet(b *BitArray, i, val int) {
	if err := b.Set(i, val); err != nil {
		panic(err)
	}
}

func render(bits *BitArray) string {
	s := "["
	for i := 0; i < bits.Size(); i++ {
		if i > 0 {
			s += ", "
		}
		s += fmt.Sprint(bit(bits, i))
	}
	return s + "]"
}

// expectError returns "" if err matches the expected sentinel, otherwise a description of what happened.
func expectError(err error, target error) string {
	if err == nil {
		return "no error"
	}
	if errors.Is(err, target) {
		return ""
	}
	return err.Error()
}

func suffix(problem string) string {
	if problem == "" {
		return ""
	}
	return " | Got: " + problem
}

func main() {
	bits, _ := NewBitArray(20)
	allZero := true
	for i := 0; i < 20; i++ {
		allZero = allZero && bit(bits, i) == 0
	}
	check(1, allZero, "all bits start at 0")

	for _, i := range []int{0, 7, 8, 19} {
		mustSet(bits, i, 1)
	}
	matches := true
	for i := 0; i < 20; i++ {
		expected := 0
		if i == 0 || i == 7 || i == 8 || i == 19 {
			expected = 1
		}
		matches = matches && bit(bits, i) == expected
	}
	check(2, matches, "bits at byte boundaries (0, 7, 8, 19) | Got: "+render(bits))

	mustSet(bits, 7, 0)
	check(3, bit(bits, 7) == 0 && bit(bits, 0) == 1 && bit(bits, 8) == 1, "clearing one bit leaves its neighbours alone")

	mustSet(bits, 8, 1)
	mustSet(bits, 8, 1)
	check(4, bit(bits, 8) == 1, "setting an already-set bit is idempotent")

	mustSet(bits, 3, 0)
	check(5, bit(bits, 3) == 0, "clearing an already-clear bit is idempotent")

	check(6, bits.ByteCount() == 3, fmt.Sprintf("20 bits use 3 bytes | Got: %d", bits.ByteCount()))

	_, err := bits.Get(20)
	problem := expectError(err, ErrIndexOutOfRange)
	check(7, problem == "", "get(20) returns ErrIndexOutOfRange"+suffix(problem))
	problem = expectError(bits.Set(-1, 1), ErrIndexOutOfRange)
	check(8, problem == "", "set(-1, 1) returns ErrIndexOutOfRange"+suffix(problem))
	problem = expectError(bits.Set(0, 2), ErrInvalidArgument)
	check(9, problem == "", "set(0, 2) returns ErrInvalidArgument"+suffix(problem))

	empty, _ := NewBitArray(0)
	check(10, empty.Size() == 0 && empty.ByteCount() == 0, "size 0")

	// Extra Java cases: the sign bit of a byte (bit 7), a negative size, and a randomized comparison.
	signBits, _ := NewBitArray(16)
	mustSet(signBits, 7, 1)
	mustSet(signBits, 15, 1)
	signOk := bit(signBits, 7) == 1 && bit(signBits, 15) == 1 && bit(signBits, 6) == 0 && bit(signBits, 14) == 0
	mustSet(signBits, 7, 0)
	signOk = signOk && bit(signBits, 7) == 0 && bit(signBits, 15) == 1
	check(11, signOk, "bit 7 of a byte (the sign bit of a Java byte) sets, reads and clears correctly")

	_, err = NewBitArray(-1)
	problem = expectError(err, ErrInvalidArgument)
	check(12, problem == "", "a negative size returns ErrInvalidArgument"+suffix(problem))

	rng := rand.New(rand.NewSource(88))
	size := 1003
	subject, _ := NewBitArray(size)
	oracle := make([]bool, size)
	toInt := func(b bool) int {
		if b {
			return 1
		}
		return 0
	}
	bad := 0
	for step := 0; step < 20_000; step++ {
		i := rng.Intn(size)
		if rng.Intn(2) == 1 {
			val := rng.Intn(2)
			mustSet(subject, i, val)
			oracle[i] = val == 1
		} else if bit(subject, i) != toInt(oracle[i]) {
			bad++
		}
	}
	for i := 0; i < size; i++ {
		if bit(subject, i) != toInt(oracle[i]) {
			bad++
		}
	}
	check(13, bad == 0 && subject.ByteCount() == 126, fmt.Sprintf("20000 seeded random set/get operations match a []bool | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
