//go:build ignore

// This problem was asked by Facebook.
//
// Given a list of integers, return the largest product that can be made
// by multiplying any three integers.
//
// For example, if the list is [-10, -10, 5, 2], we should return 500,
// since that's -10 * -10 * 5.
//
// You can assume the list has at least three integers.

package main

import (
	"fmt"
	"math"
	"math/big"
	"os"
	"slices"
)

// MaxProductOfThree returns the maximum product of any three numbers.
//
// The maximum product of three numbers is either the product of the three largest values, or the product of
// the two smallest (most negative, so their product is a large positive) values times the single largest
// value. Sorting makes both candidates O(1) to read off the ends of the slice.
//
// The input is not modified (a sorted copy is used). The result is a *big.Int because the product of three
// ints can exceed 64 bits (Python's int is arbitrary precision). Fewer than three numbers violates the
// precondition and returns an error (the Python version fails with an IndexError).
//
// Time Complexity: O(n log n), dominated by the sort
// Space Complexity: O(n) for the sorted copy (O(log n) if sorting in place)
func MaxProductOfThree(nums []int) (*big.Int, error) {
	if len(nums) < 3 {
		return nil, fmt.Errorf("need at least three numbers, got %d", len(nums))
	}
	sorted := slices.Clone(nums)
	slices.Sort(sorted)
	n := len(sorted)
	threeLargest := product(sorted[n-1], sorted[n-2], sorted[n-3])
	twoSmallestAndLargest := product(sorted[0], sorted[1], sorted[n-1])
	if threeLargest.Cmp(twoSmallestAndLargest) >= 0 {
		return threeLargest, nil
	}
	return twoSmallestAndLargest, nil
}

func product(a, b, c int) *big.Int {
	result := big.NewInt(int64(a))
	result.Mul(result, big.NewInt(int64(b)))
	result.Mul(result, big.NewInt(int64(c)))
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

func main() {
	inputs := [][]int{
		{-10, -10, 5, 2},
		{1, 2, 3},
		{1, 2, 3, 4},
		{-1, -2, -3},      // all negative -- forced to take the least-negative product
		{-5, -6, 1, 2, 3}, // -5 * -6 * 3
		{0, 0, 2, 3},
	}
	expected := []int64{500, 6, 24, -6, 90, 0}

	testNumber := 0
	for i := range inputs {
		testNumber++
		result, err := MaxProductOfThree(inputs[i])
		check(testNumber, err == nil && result.Cmp(big.NewInt(expected[i])) == 0,
			fmt.Sprintf("nums=%v | Expected: %d, Got: %v", inputs[i], expected[i], result))
	}

	// Extra Java-specific checks (not in the Python suite): product larger than a long, and the precondition.
	testNumber++
	huge, err := MaxProductOfThree([]int{math.MaxInt32, math.MaxInt32, math.MaxInt32})
	hugeExpected := new(big.Int).Exp(big.NewInt(math.MaxInt32), big.NewInt(3), nil)
	check(testNumber, err == nil && huge.Cmp(hugeExpected) == 0 && huge.BitLen() > 63,
		fmt.Sprintf("products beyond the range of a long are computed exactly | Got: %v", huge))

	testNumber++
	original := []int{3, -1, 2, -4}
	_, _ = MaxProductOfThree(original)
	check(testNumber, slices.Equal(original, []int{3, -1, 2, -4}), "the input is not reordered")

	testNumber++
	if _, err := MaxProductOfThree([]int{1, 2}); err != nil {
		check(testNumber, true, "fewer than three numbers return an error")
	} else {
		check(testNumber, false, "fewer than three numbers | Expected: error")
	}

	if failures > 0 {
		os.Exit(1)
	}
}
