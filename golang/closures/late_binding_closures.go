//go:build ignore

// This problem was asked by Dropbox.
//
// What does the below code snippet print out? How can we fix the anonymous
// functions to behave as we'd expect?
//
// functions = []
// for i in range(10):
//
//	functions.append(lambda: i)
//
// for f in functions:
//
//	print(f())
//
// This problem was asked by Google.
//
// What will this code print out?
//
// def make_functions():
//
//	flist = []
//
//	for i in [1, 2, 3]:
//	    def print_i():
//	        print(i)
//	    flist.append(print_i)
//
//	return flist
//
// functions = make_functions()
// for f in functions:
//
//	f()
//
// How can we make it print out what we apparently want?
//
// (The snippets above are Python. Since Go 1.22 a loop variable is a fresh variable on every iteration, so
// the Python behaviour is reproduced below with a shared mutable variable declared outside the loop:
// buggyFunctions() and makeFunctionsBuggy(). The fixes use a per-iteration copy, a factory function, or a
// partial application.)
package main

import (
	"bytes"
	"fmt"
	"io"
	"os"
	"slices"
	"strings"
)

// stdout is where the printing closures write, so tests can capture what they print.
var stdout io.Writer = os.Stdout

// buggyFunctions prints 9 ten times, not 0 through 9. Each closure doesn't capture the *value* of i at the
// time it was created -- it captures the *variable* (here one shared variable standing in for Python's loop
// variable). Python closures are late-binding: the variable is looked up at call time, not definition time.
// By the time any closure is actually called, the loop has finished and the variable is stuck at its final
// value, 9.
func buggyFunctions() []func() int {
	var functions []func() int
	i := 0 // the single shared variable every closure sees
	for n := 0; n < 10; n++ {
		i = n
		functions = append(functions, func() int { return i })
	}
	return functions
}

// fixedFunctions fixes it by forcing early binding: capture the current value of i in a fresh per-iteration
// copy (the equivalent of Python's default-argument trick lambda i=i: i). The copy is a new variable on every
// iteration, so each closure keeps its own value.
//
// Time Complexity: O(1) per call
// Space Complexity: O(1) per closure
func fixedFunctions() []func() int {
	var functions []func() int
	for i := 0; i < 10; i++ {
		cp := i
		functions = append(functions, func() int { return cp })
	}
	return functions
}

// makeFunctionsBuggy is the second prompt. Prints 3, 3, 3 rather than 1, 2, 3: a closure created inside the
// loop is the same trap as the one above. Each printer closes over the shared *variable* i, and by the time
// the functions are called the loop has ended with i == 3.
func makeFunctionsBuggy() []func() {
	var flist []func()
	i := 0 // shared variable, as in Python's make_functions scope
	for _, value := range []int{1, 2, 3} {
		i = value
		flist = append(flist, func() { fmt.Fprintln(stdout, i) })
	}
	return flist
}

// makeFunctionsFixedDefaultArg is fix 1: bind the current value at definition time with a per-iteration copy
// (Python: a default argument).
func makeFunctionsFixedDefaultArg() []func() {
	var flist []func()
	for _, i := range []int{1, 2, 3} {
		cp := i
		flist = append(flist, func() { fmt.Fprintln(stdout, cp) })
	}
	return flist
}

// makeFunctionsFixedFactory is fix 2: build each closure in its own function call, so every one gets its own
// value variable.
func makeFunctionsFixedFactory() []func() {
	var result []func()
	for _, i := range []int{1, 2, 3} {
		result = append(result, makePrinter(i))
	}
	return result
}

func makePrinter(value int) func() {
	return func() { fmt.Fprintln(stdout, value) }
}

// makeFunctionsFixedPartial is fix 3: partial application stores the argument value immediately (Python:
// functools.partial).
func makeFunctionsFixedPartial() []func() {
	var result []func()
	for _, i := range []int{1, 2, 3} {
		// a closure over stdout, not a method value of os.Stdout, so capturing stays swappable
		result = append(result, partial(func(x int) { fmt.Fprintln(stdout, x) }, i))
	}
	return result
}

func partial[T any](function func(T), argument T) func() {
	return func() { function(argument) }
}

// printed returns what calling every function in turn writes to stdout, as a list of tokens.
func printed(functions []func()) []string {
	original := stdout
	var buffer bytes.Buffer
	stdout = &buffer
	func() {
		defer func() { stdout = original }()
		for _, f := range functions {
			f()
		}
	}()
	return strings.Fields(buffer.String())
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

func main() {
	var buggyResults []int
	for _, f := range buggyFunctions() {
		buggyResults = append(buggyResults, f())
	}
	expectedBuggy := slices.Repeat([]int{9}, 10)
	check(1, slices.Equal(buggyResults, expectedBuggy),
		fmt.Sprintf("Buggy version prints all 9s | Expected: %v, Got: %v", expectedBuggy, buggyResults))

	var fixedResults []int
	for _, f := range fixedFunctions() {
		fixedResults = append(fixedResults, f())
	}
	expectedFixed := []int{0, 1, 2, 3, 4, 5, 6, 7, 8, 9}
	check(2, slices.Equal(fixedResults, expectedFixed),
		fmt.Sprintf("Fixed version prints 0-9 | Expected: %v, Got: %v", expectedFixed, fixedResults))

	printedBuggy := printed(makeFunctionsBuggy())
	check(3, slices.Equal(printedBuggy, []string{"3", "3", "3"}),
		fmt.Sprintf("p188 snippet prints 3 3 3, not 1 2 3 | Got: %v", printedBuggy))

	// insertion-ordered (name, functions) pairs, like Java's LinkedHashMap
	fixes := []struct {
		name      string
		functions []func()
	}{
		{"default argument (per-iteration copy)", makeFunctionsFixedDefaultArg()},
		{"factory function", makeFunctionsFixedFactory()},
		{"partial application", makeFunctionsFixedPartial()},
	}
	var results []string
	ok := true
	for _, fix := range fixes {
		output := printed(fix.functions)
		results = append(results, fmt.Sprintf("%s=%v", fix.name, output))
		ok = ok && slices.Equal(output, []string{"1", "2", "3"})
	}
	check(4, ok, fmt.Sprintf("all three fixes print 1 2 3 | Got: {%s}", strings.Join(results, ", ")))

	if failures > 0 {
		os.Exit(1)
	}
}
