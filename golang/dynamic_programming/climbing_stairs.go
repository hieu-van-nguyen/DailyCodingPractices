//go:build ignore

// This problem was asked by Amazon.
//
// There exists a staircase with N steps, and you can climb up either 1 or 2
// steps at a time. Given N, write a function that returns the number of
// unique ways you can climb the staircase. The order of the steps matters.
//
// For example, if N is 4, then there are 5 unique ways:
//
// 1, 1, 1, 1
// 2, 1, 1
// 1, 2, 1
// 1, 1, 2
// 2, 2
//
// What if, instead of being able to climb 1 or 2 steps at a time, you could
// climb any number from a set of positive integers X? For example, if
// X = {1, 3, 5}, you could climb 1, 3, or 5 steps at a time.

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
	"sort"
)

// errOverflow is returned instead of silently wrapping (Java's ArithmeticException from Math.addExact).
var errOverflow = errors.New("integer overflow")

// addExact adds two int64 values, returning errOverflow if the sum does not fit.
func addExact(a, b int64) (int64, error) {
	if (b > 0 && a > math.MaxInt64-b) || (b < 0 && a < math.MinInt64-b) {
		return 0, errOverflow
	}
	return a + b, nil
}

// ClimbStairs counts the ways to climb n steps taking 1 or 2 at a time.
//
// Base case: ways(n) = ways(n-1) + ways(n-2), i.e. Fibonacci-shaped. Kept to two rolling variables since only
// the last two values matter.
//
// Results are int64: the answer is Fibonacci(n + 1), which fits for n up to 91; larger n returns
// errOverflow (via addExact) instead of silently overflowing. A negative n returns 0.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func ClimbStairs(n int) (int64, error) {
	if n < 0 {
		return 0, nil
	}

	var prev int64 = 1 // ways(0) = 1 (one way: take no steps)
	var curr int64 = 0 // ways(-1) = 0
	for i := 0; i < n; i++ {
		next, err := addExact(curr, prev)
		if err != nil {
			return 0, err
		}
		curr = prev
		prev = next
	}

	return prev, nil
}

// ClimbStairsWithSteps is the generalized follow-up: at each point you may climb any amount in steps (a
// set of positive integers). dp[i] = sum(dp[i - s] for s in steps if i - s >= 0), with dp[0] = 1.
// Duplicates cannot occur because steps is a set. Counts use int64 with addExact, so an overflowing
// count returns errOverflow. A negative n returns 0.
//
// Time Complexity: O(n * len(steps))
// Space Complexity: O(n)
func ClimbStairsWithSteps(n int, steps map[int]struct{}) (int64, error) {
	if n < 0 {
		return 0, nil
	}

	dp := make([]int64, n+1)
	dp[0] = 1

	for i := 1; i <= n; i++ {
		var sum int64
		for s := range steps {
			if i-s >= 0 {
				var err error
				sum, err = addExact(sum, dp[i-s])
				if err != nil {
					return 0, err
				}
			}
		}
		dp[i] = sum
	}

	return dp[n], nil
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

func stepSet(values ...int) map[int]struct{} {
	set := make(map[int]struct{}, len(values))
	for _, v := range values {
		set[v] = struct{}{}
	}
	return set
}

// sortedKeys gives a deterministic view of a set for printing.
func sortedKeys(set map[int]struct{}) []int {
	keys := make([]int, 0, len(set))
	for k := range set {
		keys = append(keys, k)
	}
	sort.Ints(keys)
	return keys
}

func main() {
	testCases := [][2]int{
		{4, 5},
		{1, 1},
		{2, 2},
		{0, 1},
		{5, 8},
	}
	number := 0
	for _, testCase := range testCases {
		number++
		result, err := ClimbStairs(testCase[0])
		check(number, err == nil && result == int64(testCase[1]),
			fmt.Sprintf("N: %d | Expected: %d, Got: %d", testCase[0], testCase[1], result))
	}

	// Follow-up: arbitrary step set X
	followUpN := []int{4, 4, 0, 2, 6}
	followUpSteps := []map[int]struct{}{stepSet(1, 2), stepSet(1, 3, 5), stepSet(1, 3, 5), stepSet(3, 5), stepSet(1, 3, 5)}
	followUpExpected := []int64{
		5, // same as the base problem
		3, // 1+1+1+1, 1+3, 3+1
		1,
		0, // can't reach 2 with only 3s and 5s
		8, // f(6)=f(5)+f(3)+f(1)=5+2+1=8
	}
	for i := range followUpN {
		number++
		steps := followUpSteps[i]
		result, err := ClimbStairsWithSteps(followUpN[i], steps)
		check(number, err == nil && result == followUpExpected[i],
			fmt.Sprintf("Follow-up %d | N: %d, X: %v | Expected: %d, Got: %d",
				i+1, followUpN[i], sortedKeys(steps), followUpExpected[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
