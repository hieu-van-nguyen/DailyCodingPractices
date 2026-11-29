//go:build ignore

// This problem was asked by Stripe.
//
// reduce (also known as fold) is a function that takes in an array, a
// combining function, and an initial value and builds up a result by calling
// the combining function on each element of the array, left to right. For
// example, we can write sum() in terms of reduce:
//
//	func add(a, b int) int {
//	    return a + b
//	}
//
//	func total(lst []int) int {
//	    return Reduce(slices.Values(lst), add, 0)
//	}
//
// This should call add on the initial value with the first element of the
// array, and then the result of that with the second element of the array,
// and so on until we reach the end, when we return the sum of the array.
//
// Implement your own version of reduce
package main

import (
	"errors"
	"fmt"
	"iter"
	"math/rand"
	"os"
	"slices"
	"sort"
)

// ErrEmptyNoInitial is returned by ReduceNoInitial for an empty input (Python raised TypeError, as
// functools.reduce does).
var ErrEmptyNoInitial = errors.New("reduce() of empty iterable with no initial value")

// Reduce folds items from left to right: result = combine(result, item) for each item, starting from
// initial. The argument order is the prompt's: (array, combining function, initial value). The initial value
// may be the zero value / nil (it is a perfectly good starting value), because "no initial value" is the
// separate ReduceNoInitial function.
//
// items may be any iter.Seq, including a one-shot one; it is read exactly once.
//
// Time Complexity: O(n) calls to combine
// Space Complexity: O(1) besides the result
func Reduce[T, R any](items iter.Seq[T], combine func(R, T) R, initial R) R {
	result := initial
	for item := range items {
		result = combine(result, item)
	}
	return result
}

// ReduceNoInitial is the version without an initial value: the first item is the starting value and the fold
// begins with the second (so a single-item input returns that item, untouched, and combine is never called).
// An empty input has nothing to return and yields ErrEmptyNoInitial.
//
// Time Complexity: O(n) calls to combine
// Space Complexity: O(1) besides the result
func ReduceNoInitial[T any](items iter.Seq[T], combine func(T, T) T) (T, error) {
	var result T
	first := true
	for item := range items {
		if first {
			result = item
			first = false
			continue
		}
		result = combine(result, item)
	}
	if first {
		var zero T
		return zero, ErrEmptyNoInitial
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

func add(a, b int) int {
	return a + b
}

func total(lst []int) int {
	return Reduce(slices.Values(lst), add, 0)
}

// oneShotOf returns a sequence that can be traversed only once, like a Python generator.
func oneShotOf(values ...int) iter.Seq[int] {
	index := 0
	return func(yield func(int) bool) {
		for index < len(values) {
			v := values[index]
			index++
			if !yield(v) {
				return
			}
		}
	}
}

// intRange yields 0..n-1.
func intRange(n int) iter.Seq[int] {
	return func(yield func(int) bool) {
		for i := 0; i < n; i++ {
			if !yield(i) {
				return
			}
		}
	}
}

func mustReduce(items iter.Seq[int], combine func(int, int) int) int {
	v, err := ReduceNoInitial(items, combine)
	if err != nil {
		return -1 << 62
	}
	return v
}

func main() {
	check(1, total([]int{1, 2, 3, 4}) == 10 && total([]int{}) == 0,
		"the prompt's sum() in terms of reduce, including the empty list")

	var calls []string
	Reduce(slices.Values([]int{1, 2, 3}), func(a, b int) int {
		calls = append(calls, fmt.Sprintf("(%d, %d)", a, b))
		return a + b
	}, 100)
	check(2, slices.Equal(calls, []string{"(100, 1)", "(101, 2)", "(103, 3)"}),
		fmt.Sprintf("combine is called on the running result and each element, left to right | Got: %v", calls))

	product := mustReduce(slices.Values([]int{1, 2, 3, 4}), func(a, b int) int { return a * b })
	single := mustReduce(slices.Values([]int{7}), add)
	check(3, product == 24 && single == 7,
		"no initial value: the first element starts the fold, and a single element is returned as is")

	if _, err := ReduceNoInitial(slices.Values([]int{}), add); err != nil {
		check(4, errors.Is(err, ErrEmptyNoInitial), "an empty input with no initial value returns ErrEmptyNoInitial")
	} else {
		check(4, false, "empty with no initial | Expected: ErrEmptyNoInitial")
	}

	check(5, Reduce(slices.Values([]string{}), func(a, b string) string { return a + b }, "start") == "start",
		"an empty input returns the initial value")

	concatenated := Reduce(slices.Values([][]int{{1}, {2}, {3}}), func(acc []int, x []int) []int {
		joined := slices.Clone(acc)
		return append(joined, x...)
	}, []int{})
	check(6, Reduce(slices.Values([]string{"a", "b", "c"}), func(a, b string) string { return a + b }, "") == "abc" &&
		slices.Equal(concatenated, []int{1, 2, 3}),
		"works for strings and lists, in order (concatenation is not commutative)")

	squares := Reduce(slices.Values([]int{1, 2, 3}), func(acc []int, x int) []int {
		next := slices.Clone(acc)
		return append(next, x*x)
	}, []int{})
	check(7, slices.Equal(squares, []int{1, 4, 9}) &&
		Reduce(slices.Values([]int{3, 1, 2}), func(a, b int) int { return max(a, b) }, 0) == 3,
		"an accumulator of a different type than the elements (build a list of squares)")

	var noneStart *int
	sumFromNone := Reduce(slices.Values([]int{1, 2}), func(acc *int, x int) *int {
		if acc == nil {
			v := x
			return &v
		}
		v := *acc + x
		return &v
	}, noneStart)
	check(8, sumFromNone != nil && *sumFromNone == 3,
		"nil is a valid initial value (it is not confused with 'no initial value')")

	set := map[int]struct{}{5: {}, 6: {}}
	setSeq := func(yield func(int) bool) {
		keys := make([]int, 0, len(set))
		for k := range set {
			keys = append(keys, k)
		}
		sort.Ints(keys)
		for _, k := range keys {
			if !yield(k) {
				return
			}
		}
	}
	check(9, Reduce(oneShotOf(1, 2, 3, 4), add, 0) == 10 &&
		mustReduce(intRange(5), add) == 10 &&
		Reduce(iter.Seq[int](setSeq), add, 0) == 11,
		"one-shot iterables, ranges and sets work (read once)")

	rng := rand.New(rand.NewSource(149))
	bad := 0
	for round := 0; round < 1000; round++ {
		var values []int
		size := rng.Intn(13)
		for i := 0; i < size; i++ {
			values = append(values, rng.Intn(101)-50)
		}
		initial := rng.Intn(11) - 5
		// not associative: order matters; the oracle is a plain left-to-right loop
		oracleWithInitial := initial
		for _, v := range values {
			oracleWithInitial = oracleWithInitial - v
		}
		sub := func(a, b int) int { return a - b }
		mismatch := Reduce(slices.Values(values), sub, initial) != oracleWithInitial
		if len(values) > 0 {
			oracleNoInitial := values[0]
			for i := 1; i < len(values); i++ {
				oracleNoInitial = oracleNoInitial - values[i]
			}
			mismatch = mismatch || mustReduce(slices.Values(values), sub) != oracleNoInitial
		}
		if mismatch {
			bad++
		}
	}
	check(10, bad == 0, fmt.Sprintf("1000 seeded random lists agree with a plain loop using subtraction "+
		"(which exposes any ordering mistake) | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
