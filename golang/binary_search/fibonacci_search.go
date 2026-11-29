//go:build ignore

// This problem was asked by Netflix.
//
// Given a sorted list of integers of length N, determine if an element x is
// in the list without performing any multiplication, division, or bit-shift
// operations.
//
// Do this in O(log N) time

package main

import (
	"fmt"
	"math"
	"math/bits"
	"math/rand"
	"os"
	"slices"
)

// FibonacciSearch: like binary search, but the probe positions come from Fibonacci numbers, so the interval
// is split in a golden-ratio proportion using ONLY addition and subtraction (a binary search needs a division
// or a shift to find the middle).
//
// Let F(k) be the smallest Fibonacci number >= N. Keep three consecutive ones (fibM = F(k), fib1 = F(k-1),
// fib2 = F(k-2)) and offset, the last index known to be smaller than x. Probe index offset + fib2:
//   - value < x: the target lies in the part after the probe, which has F(k-1) slots: step the Fibonacci
//     window down by one, offset = probe;
//   - value > x: the target lies before the probe, in F(k-2) slots: step the window down by two;
//   - equal: found.
//
// The window shrinks by a Fibonacci step every probe, so there are at most about log_phi(N) = 1.44 log2(N)
// probes. Probes past the end are clamped to the last index. One element may remain unchecked at the end
// (offset + 1), so it is tested separately.
//
// Returns an index holding x, or -1 if x is absent (with duplicates it may be any of them). Uses only +
// and - on integers.
//
// Time Complexity: O(log N)
// Space Complexity: O(1)
func FibonacciSearch(sortedList []int, x int) int {
	return FibonacciSearchView(len(sortedList), func(i int) int { return sortedList[i] }, x)
}

// FibonacciSearchView is the same search over a read-only view: at returns the element at an index in
// [0, length). It lets the tests count how many elements are read.
func FibonacciSearchView(length int, at func(int) int, x int) int {
	n := int64(length)
	if n == 0 {
		return -1
	}

	var fib2 int64 = 0
	var fib1 int64 = 1
	fibM := fib2 + fib1
	for fibM < n {
		fib2 = fib1
		fib1 = fibM
		fibM = fib2 + fib1
	}

	var offset int64 = -1
	for fibM > 1 {
		probe := min(offset+fib2, n-1)
		value := at(int(probe))
		if value < x {
			fibM = fib1
			fib1 = fib2
			fib2 = fibM - fib1
			offset = probe
		} else if value > x {
			fibM = fib2
			fib1 = fib1 - fib2
			fib2 = fibM - fib1
		} else {
			return int(probe)
		}
	}

	if fib1 != 0 && offset+1 < n && at(int(offset+1)) == x {
		return int(offset + 1)
	}
	return -1
}

// Contains is the yes/no answer the prompt asks for.
func Contains(sortedList []int, x int) bool {
	return FibonacciSearch(sortedList, x) != -1
}

// ContainsView is the yes/no answer over a read-only view (see FibonacciSearchView).
func ContainsView(length int, at func(int) int, x int) bool {
	return FibonacciSearchView(length, at, x) != -1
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

func linearContains(values []int, x int) bool {
	return slices.Contains(values, x)
}

func main() {
	data := []int{2, 3, 5, 8, 13, 21, 34, 55, 89}
	check(1, Contains(data, 21), "present element | Expected: true")
	check(2, !Contains(data, 22), "absent element | Expected: false")
	check(3, !Contains([]int{}, 5), "empty list")
	check(4, Contains([]int{7}, 7) && !Contains([]int{7}, 8), "single element")
	check(5, Contains(data, 2) && Contains(data, 89) && !Contains(data, 1) && !Contains(data, 90),
		"both ends and values outside the range")

	ok := true
	for _, v := range data {
		index := FibonacciSearch(data, v)
		ok = ok && index >= 0 && data[index] == v
	}
	check(6, ok, "the returned index really holds the value")

	rng := rand.New(rand.NewSource(98))
	badCount := 0
	firstBad := "none"
	for n := 0; n < 60; n++ {
		for rep := 0; rep < 8; rep++ {
			values := make([]int, n)
			for i := 0; i < n; i++ {
				values[i] = rng.Intn(2*n + 1) // duplicates allowed
			}
			slices.Sort(values)
			for x := -2; x < 2*n+3; x++ {
				index := FibonacciSearch(values, x)
				if (index != -1) != linearContains(values, x) || (index != -1 && values[index] != x) {
					if badCount == 0 {
						firstBad = fmt.Sprintf("%v x=%d index=%d", values, x, index)
					}
					badCount++
				}
			}
		}
	}
	check(7, badCount == 0, fmt.Sprintf("every size 0..59, random lists with duplicates, every query value: agrees with a "+
		"linear scan | Bad: %d (first: %s)", badCount, firstBad))

	n := 100_000
	big := make([]int, n)
	for i := 0; i < n; i++ {
		big[i] = 3 * i
	}
	bitLength := bits.Len(uint(n))
	limit := 2*bitLength + 4
	worst := 0
	wrong := 0
	queries := make([]int, 310)
	fixedQueries := []int{0, 3, 3 * (n - 1), 1, 3 * n, -5, 3 * (n / 2), 99_999, 150_000, 149_997}
	copy(queries, fixedQueries)
	for i := len(fixedQueries); i < len(queries); i++ {
		queries[i] = -5 + rng.Intn(3*n+10)
	}
	for _, x := range queries {
		reads := 0
		found := ContainsView(n, func(index int) int {
			if index < 0 || index >= n {
				panic(fmt.Sprintf("probe %d outside the list", index))
			}
			reads++
			return big[index]
		}, x)
		worst = max(worst, reads)
		if found != (x%3 == 0 && 0 <= x && x < 3*n) {
			wrong++
		}
	}
	check(8, wrong == 0 && worst <= limit, fmt.Sprintf("N = %d: correct answers and at most %d reads (limit %d, log2 N = %d) | Wrong: %d",
		n, worst, limit, bitLength, wrong))

	// The Python test 9 inspects the function's AST for forbidden operators; Go has no equivalent in a
	// single-file program, so the nearest meaningful checks follow: the search stays correct for extreme
	// int32 values (the Fibonacci window is tracked in int64s, so nothing overflows) and for duplicate runs.
	extreme := []int{math.MinInt32, -5, 0, 7, math.MaxInt32 - 1, math.MaxInt32}
	extremeOk := true
	for _, v := range extreme {
		index := FibonacciSearch(extreme, v)
		extremeOk = extremeOk && index >= 0 && extreme[index] == v
	}
	extremeOk = extremeOk && !Contains(extreme, 1) && !Contains(extreme, math.MinInt32+1) &&
		!Contains(extreme, math.MaxInt32-2)
	check(9, extremeOk, "extreme int values (MIN_VALUE / MAX_VALUE) are found and near misses are not")

	runs := []int{1, 1, 1, 4, 4, 4, 4, 9, 9}
	runsOk := true
	for _, v := range []int{1, 4, 9} {
		index := FibonacciSearch(runs, v)
		runsOk = runsOk && index >= 0 && runs[index] == v
	}
	runsOk = runsOk && !Contains(runs, 0) && !Contains(runs, 5) && !Contains(runs, 10)
	check(10, runsOk, "duplicate runs: any index holding the value is returned, absent values are rejected")

	if failures > 0 {
		os.Exit(1)
	}
}
