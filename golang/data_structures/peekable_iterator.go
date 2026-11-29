//go:build ignore

// This problem was asked by Google.
//
// Given an iterator with methods Next() and HasNext(), create a wrapper
// iterator, PeekableIterator (named PeekableInterface in the original prompt),
// which also implements Peek(). Peek shows the next element that would be
// returned on Next().
//
// Here is the interface:
//
// type PeekableIterator[T any] struct { ... }
// func NewPeekableIterator[T any](iterator Iterator[T]) *PeekableIterator[T]
// func (p *PeekableIterator[T]) Peek() (T, error)
// func (p *PeekableIterator[T]) Next() (T, error)
// func (p *PeekableIterator[T]) HasNext() bool

package main

import (
	"errors"
	"fmt"
	"os"
	"reflect"
	"strings"
)

// ErrNoSuchElement is returned when the iterator is exhausted (the Java
// NoSuchElementException / Python StopIteration).
var ErrNoSuchElement = errors.New("no such element")

// Iterator is the underlying iterator the prompt assumes: Next() and HasNext().
type Iterator[T any] interface {
	HasNext() bool
	Next() (T, error)
}

// PeekableIterator wraps an iterator and buffers at most one element. Peek()
// pulls the next element out of the underlying iterator into the buffer (only
// if the buffer is empty) and returns it without consuming it; Next() returns
// the buffered element if there is one, otherwise reads straight from the
// underlying iterator. Repeated Peek() calls therefore return the same value
// and never advance the iteration.
//
// Peek() and Next() return ErrNoSuchElement when the iterator is exhausted. A
// separate "buffered" flag marks "buffer empty", so zero/nil elements are
// handled correctly.
//
// Time Complexity: O(1) per operation
// Space Complexity: O(1)
type PeekableIterator[T any] struct {
	iterator Iterator[T]
	buffer   T
	buffered bool
}

// NewPeekableIterator wraps iterator.
func NewPeekableIterator[T any](iterator Iterator[T]) *PeekableIterator[T] {
	return &PeekableIterator[T]{iterator: iterator}
}

// Peek returns the element Next() would return, without consuming it.
func (p *PeekableIterator[T]) Peek() (T, error) {
	if !p.buffered {
		value, err := p.iterator.Next()
		if err != nil {
			var zero T
			return zero, err
		}
		p.buffer = value
		p.buffered = true
	}
	return p.buffer, nil
}

// Next returns and consumes the next element.
func (p *PeekableIterator[T]) Next() (T, error) {
	if p.buffered {
		value := p.buffer
		var zero T
		p.buffer = zero
		p.buffered = false
		return value, nil
	}
	return p.iterator.Next()
}

// HasNext reports whether any element is left.
func (p *PeekableIterator[T]) HasNext() bool {
	return p.buffered || p.iterator.HasNext()
}

// --- Test Suite ---

// ListIterator is the underlying iterator the prompt assumes: Next() and HasNext().
type ListIterator[E any] struct {
	items    []E
	position int
}

func NewListIterator[E any](items []E) *ListIterator[E] {
	return &ListIterator[E]{items: append([]E(nil), items...)}
}

func (l *ListIterator[E]) HasNext() bool {
	return l.position < len(l.items)
}

func (l *ListIterator[E]) Next() (E, error) {
	if !l.HasNext() {
		var zero E
		return zero, ErrNoSuchElement
	}
	value := l.items[l.position]
	l.position++
	return value, nil
}

var failures int

func check(number int, ok bool, description string) {
	status := "PASS"
	if !ok {
		status = "FAIL"
		failures++
	}
	fmt.Printf("Test %d: %s | %s\n", number, status, description)
}

// must returns v, panicking on error (tests only call it when an element exists).
func must[T any](v T, err error) T {
	if err != nil {
		panic(err)
	}
	return v
}

// show renders an optional int: "null" for nil.
func show(p *int) string {
	if p == nil {
		return "null"
	}
	return fmt.Sprint(*p)
}

func intPtr(v int) *int { return &v }

func main() {
	p := NewPeekableIterator[int](NewListIterator([]int{1, 2, 3}))

	// peek, peek, next, peek, next -- the double peek is the discriminator for an implementation that
	// advances on Peek().
	var sequence []int
	sequence = append(sequence, must(p.Peek()))
	sequence = append(sequence, must(p.Peek()))
	sequence = append(sequence, must(p.Next()))
	sequence = append(sequence, must(p.Peek()))
	sequence = append(sequence, must(p.Next()))
	check(1, reflect.DeepEqual(sequence, []int{1, 1, 1, 2, 2}),
		fmt.Sprintf("peek,peek,next,peek,next | Expected: [1 1 1 2 2], Got: %v", sequence))

	check(2, p.HasNext() && must(p.Next()) == 3, "last element still available")
	check(3, !p.HasNext(), "HasNext false once exhausted")

	if _, err := p.Peek(); errors.Is(err, ErrNoSuchElement) {
		check(4, true, "Peek() when exhausted returns ErrNoSuchElement")
	} else {
		check(4, false, "Peek() when exhausted | Expected: ErrNoSuchElement, Got: no error")
	}
	if _, err := p.Next(); errors.Is(err, ErrNoSuchElement) {
		check(5, true, "Next() when exhausted returns ErrNoSuchElement")
	} else {
		check(5, false, "Next() when exhausted | Expected: ErrNoSuchElement, Got: no error")
	}

	q := NewPeekableIterator[int](NewListIterator([]int{10, 20}))
	ok := q.HasNext() && must(q.Peek()) == 10 && q.HasNext() && must(q.Next()) == 10
	check(6, ok, "HasNext is true with a peeked element buffered")

	// peek of the final element, then HasNext must still be true until consumed.
	q.Peek()
	ok = q.HasNext() && must(q.Next()) == 20 && !q.HasNext()
	check(7, ok, "final element peeked, then consumed")

	r := NewPeekableIterator[int](NewListIterator([]int{}))
	check(8, !r.HasNext(), "empty iterator")

	// nil (Java null) and 0 elements: pointers model "null".
	s := NewPeekableIterator[*int](NewListIterator([]*int{nil, intPtr(0)}))
	var seen []string
	seen = append(seen, show(must(s.Peek())))
	seen = append(seen, show(must(s.Next())))
	seen = append(seen, show(must(s.Peek())))
	seen = append(seen, show(must(s.Next())))
	check(9, reflect.DeepEqual(seen, []string{"null", "null", "0", "0"}) && !s.HasNext(),
		fmt.Sprintf("nil and 0 elements are not mistaken for 'empty' | Got: %v", seen))

	// Extra Java case: a peeked element is not lost when the wrapper is drained through HasNext/Next.
	words := NewPeekableIterator[string](NewListIterator([]string{"a", "b", "c"}))
	words.Peek()
	var joined strings.Builder
	for words.HasNext() {
		joined.WriteString(must(words.Next()))
	}
	check(10, joined.String() == "abc", fmt.Sprintf("wrapping an iterator after a peek still yields every element | Got: %s", joined.String()))

	if failures > 0 {
		os.Exit(1)
	}
}
