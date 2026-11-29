//go:build ignore

// This problem was asked by Bloomberg.
//
// There are N prisoners standing in a circle, waiting to be executed. The
// executions are carried out starting with the kth person, and removing
// every successive kth person going clockwise until there is no one left.
//
// Given N and k, write an algorithm to determine where a prisoner should
// stand in order to be the last survivor.
//
// For example, if N = 5 and k = 2, the order of executions would be
// [2, 4, 1, 5, 3], so you should return 3.
//
// Bonus: Find an O(log N) solution if k = 2

package main

import (
	"errors"
	"fmt"
	"math/bits"
	"os"
	"slices"
	"strings"
)

// LastSurvivor implements the Josephus recurrence. With one prisoner the
// survivor is position 0 (counting from 0). After the first execution of a
// circle of m, the count restarts k places further round with m - 1 people, so
// the survivor of m, in the numbering of the larger circle, is
// (survivor of m - 1 + k) mod m. Build up from m = 1 to n, then add 1 for the
// prompt's 1-based positions. (k is reduced mod m first so the sum cannot
// overflow an int64.)
//
// Returns an error if n or k is below 1.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func LastSurvivor(n, k int64) (int64, error) {
	if n < 1 || k < 1 {
		return 0, errors.New("n and k must be at least 1")
	}

	var survivor int64
	for people := int64(2); people <= n; people++ {
		survivor = (survivor + k%people) % people
	}
	return survivor + 1, nil
}

// LastSurvivorK2 is the bonus: for k = 2 the answer has a closed form. Write
// n = 2^m + L with 2^m the highest power of two not above n and 0 <= L < 2^m;
// the survivor is 2L + 1. Equivalently, rotate the binary digits of n left by
// one place, moving the leading 1 to the end. (After the first L executions
// only 2^m people remain, and in such a circle the person who started the
// counting always survives; that person is at position 2L + 1.)
//
// Returns an error if n is below 1.
//
// Time Complexity: O(log n)
// Space Complexity: O(1)
func LastSurvivorK2(n int64) (int64, error) {
	if n < 1 {
		return 0, errors.New("n must be at least 1")
	}
	highestPower := int64(1) << (bits.Len64(uint64(n)) - 1)
	return 2*(n-highestPower) + 1, nil
}

// ExecutionOrder is an independent oracle: literally simulate the circle and
// record who is executed, in order.
func ExecutionOrder(n, k int) []int {
	people := make([]int, 0, n)
	for i := 1; i <= n; i++ {
		people = append(people, i)
	}
	order := []int{}
	index := 0
	for len(people) > 0 {
		index = (index + k - 1) % len(people)
		order = append(order, people[index])
		people = slices.Delete(people, index, index+1)
	}
	return order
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

// intsStr formats like Java's List.toString: [2, 4, 1].
func intsStr(values []int) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	order := ExecutionOrder(5, 2)
	check(1, slices.Equal(order, []int{2, 4, 1, 5, 3}),
		"simulated order for N=5, k=2 matches the prompt | Got: "+intsStr(order))

	result, _ := LastSurvivor(5, 2)
	check(2, result == 3, fmt.Sprintf("prompt example | Expected: 3, Got: %d", result))

	testCases := [][]int64{{1, 1, 1}, {1, 7, 1}, {2, 2, 1}, {3, 2, 3}, {7, 3, 4}, {10, 2, 5}, {41, 3, 31}, {6, 1, 6}}
	number := 2
	for _, testCase := range testCases {
		number++
		got, _ := LastSurvivor(testCase[0], testCase[1])
		check(number, got == testCase[2], fmt.Sprintf("N=%d, k=%d | Expected: %d, Got: %d",
			testCase[0], testCase[1], testCase[2], got))
	}

	number++
	bad := []string{}
	for n := 1; n < 40; n++ {
		for k := 1; k < 12; k++ {
			simulated := ExecutionOrder(n, k)
			survivor, _ := LastSurvivor(int64(n), int64(k))
			if survivor != int64(simulated[len(simulated)-1]) {
				bad = append(bad, fmt.Sprintf("(%d, %d)", n, k))
			}
		}
	}
	check(number, len(bad) == 0, "every N in 1..39, k in 1..11 matches the last name in the simulation | Bad: ["+
		strings.Join(bad[:min(3, len(bad))], ", ")+"]")

	number++
	badK2 := []int{}
	for n := 1; n < 2000; n++ {
		closed, _ := LastSurvivorK2(int64(n))
		linear, _ := LastSurvivor(int64(n), 2)
		if closed != linear {
			badK2 = append(badK2, n)
		}
	}
	check(number, len(badK2) == 0, "O(log N) formula for k=2 equals the linear recurrence for N in 1..1999 | Bad: "+
		intsStr(badK2[:min(3, len(badK2))]))

	number++
	var big int64 = 1_000_000_000_000_000_000
	bigResult, _ := LastSurvivorK2(big)
	highest := int64(1) << (63 - bits.LeadingZeros64(uint64(big)))
	check(number, bigResult == 2*(big-highest)+1 && 1 <= bigResult && bigResult <= big,
		fmt.Sprintf("N = 10^18 is instant with the closed form | Got: %d", bigResult))

	invalid := [][]int64{{0, 2}, {5, 0}}
	for _, args2 := range invalid {
		number++
		_, err := LastSurvivor(args2[0], args2[1])
		check(number, err != nil, fmt.Sprintf("N=%d, k=%d returns an error", args2[0], args2[1]))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
