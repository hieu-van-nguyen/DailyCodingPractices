//go:build ignore

// This problem was asked by Two Sigma.
//
// Given two sorted iterators, merge it into one iterator.
//
// For example, given these two iterators:
//
// foo := NewSliceIterator([]int{5, 10, 15})
// bar := NewSliceIterator([]int{3, 8, 9})
//
// You should be able to do:
//
// merged, _ := MergeIterators(foo, bar)
// for merged.HasNext() {
//     v, _ := merged.Next()
//     fmt.Println(v)
// }
//
// // 3
// // 5
// // 8
// // 9
// // 10
// // 15
//
// Bonus: Make it work without pulling in the contents of the iterators in memory.

package main

import (
	"cmp"
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// Iterator mirrors Java's Iterator: HasNext reports whether another element exists, Next returns it
// (or an error when exhausted).
type Iterator[T any] interface {
	HasNext() bool
	Next() (T, error)
}

// ErrNoSuchElement is returned by Next on an exhausted iterator (Java: NoSuchElementException).
var ErrNoSuchElement = errors.New("no such element")

// MergeIterators returns a lazy iterator holding just ONE look-ahead value from each source (the two-pointer
// merge, with the "pointers" being the iterators themselves). Each Next() returns the smaller of the two heads
// (per compare) and advances only that iterator (on the following call), so the inputs are consumed lazily,
// one element at a time: the bonus is satisfied (O(1) memory, and it works on infinite sorted streams). On
// equal heads the first iterator's element comes first (stable). When one iterator ends, the rest of the other
// is passed through. Nothing is read from either source until the result is first queried.
// A nil source returns an error (Java: NullPointerException).
//
// Time Complexity: O(n + m) total, O(1) per element produced
// Space Complexity: O(1)
func MergeIterators[T any](first, second Iterator[T], compare func(a, b T) int) (Iterator[T], error) {
	if first == nil {
		return nil, errors.New("first")
	}
	if second == nil {
		return nil, errors.New("second")
	}
	return &mergedIterator[T]{first: first, second: second, compare: compare}, nil
}

// MergeOrdered is MergeIterators for cmp.Ordered element types (the Java Comparable bound).
func MergeOrdered[T cmp.Ordered](first, second Iterator[T]) (Iterator[T], error) {
	return MergeIterators(first, second, cmp.Compare[T])
}

type mergedIterator[T any] struct {
	first, second Iterator[T]
	compare       func(a, b T) int
	a, b          T
	aLoaded       bool
	bLoaded       bool
	aDone         bool
	bDone         bool
}

// fill makes sure each head slot holds its next element, unless that source is exhausted.
func (m *mergedIterator[T]) fill() {
	if !m.aLoaded && !m.aDone {
		if m.first.HasNext() {
			m.a, _ = m.first.Next()
			m.aLoaded = true
		} else {
			m.aDone = true
		}
	}
	if !m.bLoaded && !m.bDone {
		if m.second.HasNext() {
			m.b, _ = m.second.Next()
			m.bLoaded = true
		} else {
			m.bDone = true
		}
	}
}

func (m *mergedIterator[T]) HasNext() bool {
	m.fill()
	return m.aLoaded || m.bLoaded
}

func (m *mergedIterator[T]) Next() (T, error) {
	m.fill()
	var zero, result T
	switch {
	case m.aLoaded && m.bLoaded:
		if m.compare(m.b, m.a) < 0 {
			result = m.b
			m.b = zero
			m.bLoaded = false
		} else {
			result = m.a
			m.a = zero
			m.aLoaded = false
		}
	case m.aLoaded:
		result = m.a
		m.a = zero
		m.aLoaded = false
	case m.bLoaded:
		result = m.b
		m.b = zero
		m.bLoaded = false
	default:
		return zero, ErrNoSuchElement
	}
	return result, nil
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

// sliceIterator iterates over a slice.
type sliceIterator[T any] struct {
	items []T
	pos   int
}

// NewSliceIterator returns an Iterator over items.
func NewSliceIterator[T any](items []T) Iterator[T] {
	return &sliceIterator[T]{items: items}
}

func (s *sliceIterator[T]) HasNext() bool { return s.pos < len(s.items) }

func (s *sliceIterator[T]) Next() (T, error) {
	if !s.HasNext() {
		var zero T
		return zero, ErrNoSuchElement
	}
	v := s.items[s.pos]
	s.pos++
	return v, nil
}

// Tagged: equal when the numbers are equal; the tag only shows which source an element came from.
type Tagged struct {
	n   int
	tag string
}

func compareTagged(a, b Tagged) int { return cmp.Compare(a.n, b.n) }

// Range is a lazy arithmetic progression start, start + step, ... below stop (stop = math.MaxInt32 for "infinite").
type Range struct {
	step    int
	stop    int
	pulled  *int
	current int
}

func NewRange(start, stop, step int, pulled *int) *Range {
	return &Range{current: start, stop: stop, step: step, pulled: pulled}
}

func (r *Range) HasNext() bool { return r.current < r.stop }

func (r *Range) Next() (int, error) {
	if !r.HasNext() {
		return 0, ErrNoSuchElement
	}
	if r.pulled != nil {
		*r.pulled++
	}
	value := r.current
	r.current += r.step
	return value, nil
}

func drain[T any](iterator Iterator[T]) []T {
	out := []T{}
	for iterator.HasNext() {
		v, _ := iterator.Next()
		out = append(out, v)
	}
	return out
}

func it(values ...int) Iterator[int] {
	return NewSliceIterator(values)
}

func mergeInts(a, b Iterator[int]) Iterator[int] {
	m, _ := MergeOrdered(a, b)
	return m
}

func randomSorted(rng *rand.Rand) []int {
	length := rng.Intn(16)
	values := []int{}
	for i := 0; i < length; i++ {
		values = append(values, rng.Intn(41)-20)
	}
	slices.Sort(values)
	return values
}

func main() {
	promptResult := drain(mergeInts(it(5, 10, 15), it(3, 8, 9)))
	check(1, slices.Equal(promptResult, []int{3, 5, 8, 9, 10, 15}), fmt.Sprintf("prompt example | Got: %v", promptResult))

	cases := [][3][]int{
		{{}, {}, {}},
		{{1}, {}, {1}},
		{{}, {2}, {2}},
		{{1, 2}, {3, 4}, {1, 2, 3, 4}},
		{{3, 4}, {1, 2}, {1, 2, 3, 4}},
		{{1, 1}, {1}, {1, 1, 1}},
		{{1, 3, 5, 7}, {2}, {1, 2, 3, 5, 7}},
		{{0, 0}, {-1, 0}, {-1, 0, 0, 0}},
	}
	number := 1
	for _, c := range cases {
		number++
		result := drain(mergeInts(NewSliceIterator(c[0]), NewSliceIterator(c[1])))
		check(number, slices.Equal(result, c[2]), fmt.Sprintf("%v + %v | Expected: %v, Got: %v", c[0], c[1], c[2], result))
	}

	number++
	infinite := mergeInts(NewRange(0, math.MaxInt32, 2, nil), NewRange(1, math.MaxInt32, 2, nil))
	firstTen := []int{}
	for i := 0; i < 10; i++ {
		v, _ := infinite.Next()
		firstTen = append(firstTen, v)
	}
	check(number, slices.Equal(firstTen, []int{0, 1, 2, 3, 4, 5, 6, 7, 8, 9}),
		fmt.Sprintf("two infinite sorted streams merge lazily (first 10 of evens and odds) | Got: %v", firstTen))

	number++
	pulledA, pulledB := 0, 0
	merged := mergeInts(NewRange(0, 1000, 2, &pulledA), NewRange(1, 1000, 2, &pulledB))
	taken := []int{}
	for i := 0; i < 5; i++ {
		v, _ := merged.Next()
		taken = append(taken, v)
	}
	totalPulled := pulledA + pulledB
	check(number, slices.Equal(taken, []int{0, 1, 2, 3, 4}) && totalPulled <= 7,
		fmt.Sprintf("after taking 5 items only %d source elements were read (nothing is loaded up front)", totalPulled))

	number++
	tm, _ := MergeIterators(
		NewSliceIterator([]Tagged{{1, "a"}, {2, "a"}}),
		NewSliceIterator([]Tagged{{1, "b"}, {2, "b"}}), compareTagged)
	ties := drain(tm)
	keyed := drain(mergeInts(it(1, 2), it(1, 2)))
	check(number, slices.Equal(keyed, []int{1, 1, 2, 2}) && len(ties) == 4 && ties[0].tag == "a" &&
		ties[1].tag == "b" && ties[2].tag == "a" && ties[3].tag == "b",
		fmt.Sprintf("equal values keep the first iterator's element first (stable) | Got: %v", ties))

	number++
	rng := rand.New(rand.NewSource(172))
	bad := 0
	for round := 0; round < 1000; round++ {
		a := randomSorted(rng)
		b := randomSorted(rng)
		expected := append(slices.Clone(a), b...)
		slices.Sort(expected)
		if !slices.Equal(drain(mergeInts(NewSliceIterator(a), NewSliceIterator(b))), expected) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("1000 seeded random sorted inputs equal sorted(a + b) | Bad: %d", bad))

	number++
	wm, _ := MergeOrdered(NewSliceIterator([]string{"apple", "melon"}),
		NewSliceIterator([]string{"banana", "cherry", "zebra"}))
	words := drain(wm)
	check(number, slices.Equal(words, []string{"apple", "banana", "cherry", "melon", "zebra"}),
		fmt.Sprintf("works for any comparable items, e.g. strings | Got: %v", words))

	number++
	n := 300000
	streamed := mergeInts(NewRange(0, n, 2, nil), NewRange(1, n, 2, nil))
	total := 0
	previous := -1
	sortedStream := true
	for streamed.HasNext() {
		value, _ := streamed.Next()
		sortedStream = sortedStream && value > previous
		previous = value
		total++
	}
	check(number, total == n && sortedStream, fmt.Sprintf("%d elements streamed through without building a list", n))

	// Extra (Java): an exhausted merge returns an error and nil sources are rejected.
	number++
	small := mergeInts(it(1), it())
	small.Next()
	_, err := small.Next()
	exhaustedThrows := errors.Is(err, ErrNoSuchElement)
	_, nilErr := MergeOrdered(nil, it())
	nullRejected := nilErr != nil
	check(number, exhaustedThrows && nullRejected && !small.HasNext(),
		"Next() on an exhausted merge returns ErrNoSuchElement; nil sources return an error")

	if failures > 0 {
		os.Exit(1)
	}
}
