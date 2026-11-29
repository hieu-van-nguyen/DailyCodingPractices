//go:build ignore

// This problem was asked by Uber.
//
// Given an array of integers, return a new array such that each element at
// index i of the new array is the product of all the numbers in the original
// array except the one at i.
//
// For example, if our input was [1, 2, 3, 4, 5], the expected output would be
// [120, 60, 40, 30, 24]. If our input was [3, 2, 1], the expected output
// would be [2, 3, 6].
//
// Follow-up: what if you can't use division?

package main

import (
	"errors"
	"fmt"
	"math/big"
	"os"
	"slices"
)

// ErrOverflow is returned when an answer does not fit in an int64 (Java's
// ArithmeticException from longValueExact).
var ErrOverflow = errors.New("answer does not fit in an int64")

// ProductExceptSelf is the no-division solution (the follow-up): for each
// index, the answer is the product of everything to its left times the product
// of everything to its right. Build a prefix-product pass and a suffix-product
// pass and combine them.
//
// Values are int64. Python integers never overflow, so the products are
// computed exactly with big.Int and each answer is converted back checking
// IsInt64: an answer that does not fit in an int64 returns ErrOverflow instead
// of silently wrapping (an intermediate product that is too big does not
// matter when the final answer, for example one multiplied by a zero, fits).
//
// Time Complexity: O(n)
// Space Complexity: O(1) extra (output array not counted)
func ProductExceptSelf(nums []int64) ([]int64, error) {
	n := len(nums)
	result := make([]*big.Int, n)

	prefix := big.NewInt(1)
	for i := 0; i < n; i++ {
		result[i] = new(big.Int).Set(prefix)
		prefix.Mul(prefix, big.NewInt(nums[i]))
	}

	suffix := big.NewInt(1)
	for i := n - 1; i >= 0; i-- {
		result[i].Mul(result[i], suffix)
		suffix.Mul(suffix, big.NewInt(nums[i]))
	}

	answer := make([]int64, n)
	for i := 0; i < n; i++ {
		if !result[i].IsInt64() {
			return nil, ErrOverflow
		}
		answer[i] = result[i].Int64()
	}
	return answer, nil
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
	inputs := [][]int64{
		{1, 2, 3, 4, 5},
		{3, 2, 1},
		{1, 1},
		{0, 4, 3},   // single zero
		{0, 4, 0},   // two zeros
		{-1, 2, -3}, // negative numbers
	}
	expected := [][]int64{
		{120, 60, 40, 30, 24},
		{2, 3, 6},
		{1, 1},
		{12, 0, 0},
		{0, 0, 0},
		{-6, 3, -2},
	}

	for i := range inputs {
		result, _ := ProductExceptSelf(inputs[i])
		check(i+1, slices.Equal(result, expected[i]), fmt.Sprintf("Input: %v | Expected: %v, Got: %v",
			inputs[i], expected[i], result))
	}

	number := len(inputs) + 1
	big40 := int64(1) << 40
	_, err := ProductExceptSelf([]int64{big40, big40, 3})
	check(number, errors.Is(err, ErrOverflow), "an answer beyond the int64 range returns an overflow error instead of wrapping around")
	number++

	zeros, _ := ProductExceptSelf([]int64{big40, big40, 5, 0, 0})
	check(number, slices.Equal(zeros, []int64{0, 0, 0, 0, 0}),
		"two zeros make every answer 0 even though intermediate products exceed the int64 range (exact big.Int arithmetic)")
	number++

	large := []int64{1 << 20, 1 << 20, 1 << 20}
	got, _ := ProductExceptSelf(large)
	check(number, slices.Equal(got, []int64{1 << 40, 1 << 40, 1 << 40}), "large but representable answers are exact")

	if failures > 0 {
		os.Exit(1)
	}
}
