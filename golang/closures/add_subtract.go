//go:build ignore

// This problem was asked by Squarespace.
//
// Write a function, AddSubtract, which alternately adds and subtracts curried arguments. Here are some sample operations:
//
// AddSubtract(7) -> 7
//
// AddSubtract(1)(2)(3) -> 1 + 2 - 3 -> 0
//
// AddSubtract(-5)(10)(3)(9) -> -5 + 10 - 3 + 9 -> 11
//
// (Go has no callable numbers, so the curried calls are written AddSubtract(1).Call(2).Call(3), and the
// running total is read with Value(). Call also returns an error, so the chained calls in the tests go
// through a small helper.)

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
)

// ErrOverflow is returned when a call would overflow an int64 (Java's ArithmeticException).
var ErrOverflow = errors.New("int64 overflow")

// Running is the running total together with the sign of the next operation. Python used a callable int
// subclass; Go cannot make a number callable, so this small immutable struct plays that role: Value() is the
// total and Call(n) returns a NEW Running with the number added or subtracted, so curried calls look like
// AddSubtract(1).Call(2).Call(3). Because each call returns a fresh value and nothing is mutated, a partial
// result can be reused: f := AddSubtract(1); f.Call(2) and f.Call(5) do not affect each other. The struct is
// comparable, so == compares by state.
//
// Arithmetic overflow returns ErrOverflow instead of silently wrapping around.
type Running struct {
	total    int64
	nextSign int
}

// Value is the running total after the arguments seen so far.
func (r Running) Value() int64 {
	return r.total
}

// String prints the result as a plain number.
func (r Running) String() string {
	return fmt.Sprintf("%d", r.total)
}

// Call adds or subtracts the number (alternating, starting with an addition) and returns the new state.
func (r Running) Call(number int64) (Running, error) {
	delta := number
	if r.nextSign < 0 {
		if number == math.MinInt64 {
			return Running{}, ErrOverflow
		}
		delta = -number
	}
	if (delta > 0 && r.total > math.MaxInt64-delta) || (delta < 0 && r.total < math.MinInt64-delta) {
		return Running{}, ErrOverflow
	}
	return Running{total: r.total + delta, nextSign: -r.nextSign}, nil
}

// AddSubtract: the first argument starts the total, then the following arguments are alternately added and
// subtracted, beginning with an addition: the second is added, the third subtracted, the fourth added, and so
// on (this is how the prompt's examples work out: 1 + 2 - 3 = 0, -5 + 10 - 3 + 9 = 11). A single argument just
// gives itself. Read the total with Value(); continue the chain with Call(next).
//
// Time Complexity: O(1) per call (O(k) for k arguments)
// Space Complexity: O(1) per call
func AddSubtract(first int64) Running {
	return Running{total: first, nextSign: 1}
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

// chain applies the calls in order (test helper: panics on overflow, which none of the non-overflow tests hit).
func chain(r Running, numbers ...int64) Running {
	for _, n := range numbers {
		next, err := r.Call(n)
		if err != nil {
			panic(err)
		}
		r = next
	}
	return r
}

func main() {
	result := AddSubtract(7)
	check(1, result.Value() == 7, fmt.Sprintf("AddSubtract(7) -> 7 | Got: %v", result))

	result = chain(AddSubtract(1), 2, 3)
	check(2, result.Value() == 0, fmt.Sprintf("AddSubtract(1).Call(2).Call(3) -> 1 + 2 - 3 -> 0 | Got: %v", result))

	result = chain(AddSubtract(-5), 10, 3, 9)
	check(3, result.Value() == 11, fmt.Sprintf("AddSubtract(-5).Call(10).Call(3).Call(9) -> 11 | Got: %v", result))

	base := AddSubtract(1)
	two := chain(base, 2)
	five := chain(base, 5)
	twoTen := chain(two, 10)
	check(4, base.Value() == 1 && two.Value() == 3 && five.Value() == 6 && twoTen.Value() == -7,
		fmt.Sprintf("partial results are not mutated by later calls (1 + 2 = 3, 1 + 5 = 6, 1 + 2 - 10 = -7) | Got: %v, %v, %v, %v",
			base, two, five, twoTen))

	rng := rand.New(rand.NewSource(166))
	bad := 0
	for round := 0; round < 500; round++ {
		numbers := make([]int64, rng.Intn(12)+1)
		for i := range numbers {
			numbers[i] = int64(rng.Intn(101) - 50)
		}
		expected := numbers[0]
		for i := 1; i < len(numbers); i++ {
			if i%2 == 1 {
				expected += numbers[i]
			} else {
				expected -= numbers[i]
			}
		}
		got := chain(AddSubtract(numbers[0]), numbers[1:]...)
		if got.Value() != expected {
			bad++
		}
	}
	check(5, bad == 0, fmt.Sprintf("500 seeded random chains (first, then + - + - ...) match a direct sum | Bad: %d", bad))

	long := AddSubtract(0)
	var expectedSum int64
	for i := int64(1); i <= 2000; i++ {
		long = chain(long, i)
		if i%2 == 1 { // 0, then +1 -2 +3 -4 ...
			expectedSum += i
		} else {
			expectedSum -= i
		}
	}
	check(6, long.Value() == expectedSum,
		fmt.Sprintf("a chain of 2000 calls (no recursion involved) | Expected: %d, Got: %v", expectedSum, long))

	check(7, chain(AddSubtract(1), 2, 3).String() == "0" && chain(AddSubtract(4), 1).Value()+1 == 6 &&
		chain(AddSubtract(1), 2) == chain(AddSubtract(1), 2),
		"the result prints as a plain number, supports arithmetic on Value(), and compares by state")

	// Python rejected floats, strings, None and bools with TypeError because its callable int subclass would
	// silently truncate them. Go's static types already rule those out, so the nearest meaningful check is
	// that overflow is detected rather than silently wrapping.
	rejected := 0
	if _, err := AddSubtract(math.MaxInt64).Call(1); errors.Is(err, ErrOverflow) {
		rejected++
	}
	if r, err := AddSubtract(0).Call(math.MinInt64); err == nil {
		if r, err = r.Call(1); err == nil {
			if _, err = r.Call(math.MinInt64); errors.Is(err, ErrOverflow) {
				rejected++
			}
		} else if errors.Is(err, ErrOverflow) {
			rejected++
		}
	}
	if r, err := AddSubtract(0).Call(1); err == nil {
		if _, err = r.Call(math.MinInt64); errors.Is(err, ErrOverflow) {
			rejected++
		}
	}
	check(8, rejected == 3, "overflow returns ErrOverflow instead of silently wrapping around")

	if failures > 0 {
		os.Exit(1)
	}
}
