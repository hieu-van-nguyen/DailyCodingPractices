//go:build ignore

// This problem was asked by Palantir.
//
// Given a number represented by a list of digits, find the next greater
// permutation of a number, in terms of lexicographic ordering. If there is
// not a greater permutation possible, return the permutation with the
// lowest value/ordering.
//
// For example, the list [1,2,3] should return [1,3,2]. The list [1,3,2]
// should return [2,1,3]. The list [3,2,1] should return [1,2,3].
//
// Can you perform the operation without allocating extra memory
// (disregarding the input memory)?
//
// This problem was asked by IBM.
//
// Given an integer, find the next permutation of it in absolute order. For
// example, given 48975, the next permutation would be 49578.
//
// (Same algorithm on the integer's digits: `NextPermutationOfInteger`.)

package main

import (
	"errors"
	"fmt"
	"os"
	"slices"
	"strconv"
)

var (
	errNegative = errors.New("n must be non-negative")
	errOverflow = errors.New("integer overflow")
)

// NextPermutation works in place, O(1) extra space:
//
//  1. Scan from the right to find the first index i where digits[i] < digits[i+1] (the first place the
//     sequence stops being non-increasing from the right). Everything right of i is currently the highest
//     possible arrangement for those digits, so if no such i exists, the whole slice is the highest
//     permutation -- reverse it entirely to wrap around to the lowest.
//  2. Otherwise, scan from the right again to find the smallest digit right of i that's still greater than
//     digits[i], swap them in (this is the smallest valid increase at position i).
//  3. Reverse everything right of i, turning that suffix (which was non-increasing) into its lowest
//     arrangement (non-decreasing), giving the smallest possible permutation greater than the input.
//
// Mutates digits in place and also returns the same slice for convenience.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func NextPermutation(digits []int) []int {
	n := len(digits)
	i := n - 2
	for i >= 0 && digits[i] >= digits[i+1] {
		i--
	}

	if i >= 0 {
		j := n - 1
		for digits[j] <= digits[i] {
			j--
		}
		digits[i], digits[j] = digits[j], digits[i]
	}

	for lo, hi := i+1, n-1; lo < hi; lo, hi = lo+1, hi-1 {
		digits[lo], digits[hi] = digits[hi], digits[lo]
	}
	return digits
}

// NextPermutationOfInteger returns the smallest integer greater than n that uses exactly the same digits,
// or ok=false if n is already the largest arrangement (for example 321, or a single digit). Unlike the
// slice version this does not wrap around: the lowest arrangement can start with 0 and so isn't a
// sensible integer. Negative input returns an error. (Python ints are unbounded; here a result that does
// not fit in an int64 returns an overflow error.)
//
// Time Complexity: O(d), d = number of digits
// Space Complexity: O(d)
func NextPermutationOfInteger(n int64) (result int64, ok bool, err error) {
	if n < 0 {
		return 0, false, errNegative
	}
	text := strconv.FormatInt(n, 10)
	digits := make([]int, len(text))
	for k := range digits {
		digits[k] = int(text[k] - '0')
	}
	i := len(digits) - 2
	for i >= 0 && digits[i] >= digits[i+1] {
		i--
	}
	if i < 0 {
		return 0, false, nil
	}
	NextPermutation(digits)
	for _, d := range digits {
		// result*10 + d must stay within int64 (Java's Math.multiplyExact / addExact).
		if result > (1<<63-1-int64(d))/10 {
			return 0, false, errOverflow
		}
		result = result*10 + int64(d)
	}
	return result, true, nil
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

// permute is an oracle helper: collects every permutation of the characters that is a valid integer (no
// leading zero).
func permute(chars []byte, k int, out map[int64]struct{}) {
	if k == len(chars) {
		if chars[0] != '0' || len(chars) == 1 {
			v, _ := strconv.ParseInt(string(chars), 10, 64)
			out[v] = struct{}{}
		}
		return
	}
	for i := k; i < len(chars); i++ {
		chars[k], chars[i] = chars[i], chars[k]
		permute(chars, k+1, out)
		chars[k], chars[i] = chars[i], chars[k]
	}
}

// optString renders a result the way Java prints a Long (null when absent).
func optString(v int64, ok bool) string {
	if !ok {
		return "null"
	}
	return strconv.FormatInt(v, 10)
}

func main() {
	inputs := [][]int{{1, 2, 3}, {1, 3, 2}, {3, 2, 1}, {1, 1, 5}, {1}, {2, 3, 1}}
	expected := [][]int{{1, 3, 2}, {2, 1, 3}, {1, 2, 3}, {1, 5, 1}, {1}, {3, 1, 2}}
	for i := range inputs {
		original := inputs[i]
		result := NextPermutation(original)
		mutatedInPlace := &result[0] == &original[0]
		check(i+1, slices.Equal(result, expected[i]) && mutatedInPlace,
			fmt.Sprintf("Expected: %v, Got: %v | In-place: %t", expected[i], result, mutatedInPlace))
	}

	number := len(inputs)
	type optional struct {
		value int64
		ok    bool
	}
	integerInputs := []int64{48975, 123, 132, 321, 7, 1000, 115, 120, 99}
	integerExpected := []optional{{49578, true}, {132, true}, {213, true}, {}, {}, {}, {151, true}, {201, true}, {}}
	for i := range integerInputs {
		number++
		value, ok, err := NextPermutationOfInteger(integerInputs[i])
		check(number, err == nil && value == integerExpected[i].value && ok == integerExpected[i].ok,
			fmt.Sprintf("integer %d | Expected: %s, Got: %s", integerInputs[i],
				optString(integerExpected[i].value, integerExpected[i].ok), optString(value, ok)))
	}

	number++
	var bad []int
	for n := 0; n < 2000; n++ {
		perms := map[int64]struct{}{}
		permute([]byte(strconv.Itoa(n)), 0, perms)
		var oracle int64
		oracleOk := false
		for m := range perms {
			if m > int64(n) && (!oracleOk || m < oracle) {
				oracle = m
				oracleOk = true
			}
		}
		value, ok, err := NextPermutationOfInteger(int64(n))
		if err != nil || ok != oracleOk || value != oracle {
			bad = append(bad, n)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("every integer 0..1999 matches a brute-force permutation oracle | Bad: %v",
		bad[:min(5, len(bad))]))

	number++
	_, _, err := NextPermutationOfInteger(-5)
	check(number, err != nil, "negative input returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
