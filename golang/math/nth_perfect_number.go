//go:build ignore

// This problem was asked by Microsoft.
//
// A number is considered perfect if its digits sum up to exactly 10.
//
// Given a positive integer n, return the n-th perfect number.
//
// For example, given 1, you should return 19. Given 2, you should return
// 28.

package main

import (
	"fmt"
	"os"
)

// DigitSum returns the sum of the decimal digits of a non-negative number (0 for 0 or any non-positive input).
func DigitSum(num int64) int64 {
	var total int64
	for num > 0 {
		total += num % 10
		num /= 10
	}
	return total
}

// NthPerfectNumber is brute force: walk positive integers in order, keep a running count of how many have had a
// digit sum of exactly 10, and stop on the n-th one. Perfect numbers (by this digit-sum-10 definition) are dense
// enough among the integers that this converges quickly for any reasonably sized n. (For n below 1 the loop never
// runs and 0 is returned, as in the Python version.)
//
// Time Complexity: O(k), where k is the value of the n-th perfect number found (each candidate costs
// O(log k) to sum its digits)
// Space Complexity: O(1)
func NthPerfectNumber(n int64) int64 {
	var count, candidate int64
	for count < n {
		candidate++
		if DigitSum(candidate) == 10 {
			count++
		}
	}
	return candidate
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
	testCases := [][2]int64{
		{1, 19},
		{2, 28},
		{3, 37},
		{10, 109},
	}

	for i, testCase := range testCases {
		result := NthPerfectNumber(testCase[0])
		check(i+1, result == testCase[1], fmt.Sprintf("NthPerfectNumber(%d) | Expected: %d, Got: %d", testCase[0], testCase[1], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
