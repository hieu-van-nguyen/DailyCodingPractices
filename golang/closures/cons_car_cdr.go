//go:build ignore

// This problem was asked by Jane Street.
//
// cons(a, b) constructs a pair, and car(pair) and cdr(pair) returns the first
// and last element of that pair. For example, car(cons(3, 4)) returns 3, and
// cdr(cons(3, 4)) returns 4.
//
// Given this implementation of cons (in Go, a pair is a function that takes a selector function f
// and calls f(a, b)):
//
//	func Cons[A, B any](a A, b B) Pair[A, B] {
//	    return func(f func(A, B)) {
//	        f(a, b)
//	    }
//	}
//
// Implement car and cdr.
package main

import (
	"fmt"
	"os"
)

// Pair is a Church-style pair: it holds no fields of its own, it only knows how to hand its two elements to a
// selector function. (Go methods cannot have their own type parameters, so the selector reports its result
// through a captured variable instead of returning a generic result type.)
type Pair[A, B any] func(selector func(A, B))

// Cons builds a pair that remembers a and b only inside the closure.
func Cons[A, B any](a A, b B) Pair[A, B] {
	return func(f func(A, B)) {
		f(a, b)
	}
}

// Car: a pair is a function that, when called with a selector f, applies f to (a, b). Passing a selector that
// keeps the first argument recovers a.
//
// Time Complexity: O(1)
// Space Complexity: O(1)
func Car[A, B any](pair Pair[A, B]) A {
	var result A
	pair(func(a A, b B) { result = a })
	return result
}

// Cdr: same idea as Car, but the selector keeps the second argument.
//
// Time Complexity: O(1)
// Space Complexity: O(1)
func Cdr[A, B any](pair Pair[A, B]) B {
	var result B
	pair(func(a A, b B) { result = b })
	return result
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

func checkPair[A, B comparable](number int, p Pair[A, B], expectedCar A, expectedCdr B) {
	gotCar := Car(p)
	gotCdr := Cdr(p)
	check(number, gotCar == expectedCar && gotCdr == expectedCdr,
		fmt.Sprintf("Expected: car=%v, cdr=%v | Got: car=%v, cdr=%v", expectedCar, expectedCdr, gotCar, gotCdr))
}

func main() {
	checkPair(1, Cons(3, 4), 3, 4)
	checkPair(2, Cons("left", "right"), "left", "right")
	checkPair(3, Cons(0, -1), 0, -1)
	checkPair[any, int](4, Cons[any, int](nil, 42), nil, 42)

	if failures > 0 {
		os.Exit(1)
	}
}
