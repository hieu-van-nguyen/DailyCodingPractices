//go:build ignore

// This problem was asked by Twitter.
//
// Given a list of numbers, create an algorithm that arranges them in order
// to form the largest possible integer. For example, given
// [10, 7, 76, 415], you should return 77641510.

package main

import (
	"errors"
	"fmt"
	"math/big"
	"math/rand"
	"os"
	"slices"
	"strconv"
	"strings"
)

// LargestNumber orders the numbers by a pairwise rule: a goes before b when the text a + b is greater than b + a
// ("7" before "76" because 776 > 767; "9" before "91" because 991 > 919). This comparison is a consistent total
// order, so sorting with it and joining the result gives the largest concatenation. Comparing plain numbers or
// plain strings would be wrong, because a prefix like "7" has to be treated as if it repeated itself ("76" vs "7":
// the 7 wins at 776).
//
// Returns a *big.Int (the concatenation can exceed any primitive type, mirroring Python's
// arbitrary-precision int); a slice of zeros gives 0 (not 000), and an empty slice gives 0. Negative numbers
// return an error because they have no digits to concatenate in the intended sense.
//
// Time Complexity: O(n log n * d) for d digits per number
// Space Complexity: O(n * d)
func LargestNumber(nums []int) (*big.Int, error) {
	for _, x := range nums {
		if x < 0 {
			return nil, errors.New("numbers must be non-negative")
		}
	}

	texts := make([]string, 0, len(nums))
	for _, x := range nums {
		texts = append(texts, strconv.Itoa(x))
	}
	slices.SortStableFunc(texts, func(a, b string) int {
		return strings.Compare(b+a, a+b)
	})
	if len(texts) == 0 {
		return big.NewInt(0), nil
	}
	value, ok := new(big.Int).SetString(strings.Join(texts, ""), 10)
	if !ok {
		return nil, errors.New("concatenation is not a number")
	}
	return value, nil
}

// LargestNumberBruteForce is an independent oracle: try every ordering.
func LargestNumberBruteForce(nums []int) *big.Int {
	if len(nums) == 0 {
		return big.NewInt(0)
	}
	var best *big.Int
	permute(nums, make([]bool, len(nums)), "", &best)
	return best
}

func permute(nums []int, used []bool, prefix string, best **big.Int) {
	complete := true
	for i := range nums {
		if used[i] {
			continue
		}
		complete = false
		used[i] = true
		permute(nums, used, prefix+strconv.Itoa(nums[i]), best)
		used[i] = false
	}
	if complete {
		value, _ := new(big.Int).SetString(prefix, 10)
		if *best == nil || value.Cmp(*best) > 0 {
			*best = value
		}
	}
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

// must unwraps a result that is expected to succeed.
func must(value *big.Int, err error) *big.Int {
	if err != nil {
		panic(err)
	}
	return value
}

func main() {
	inputs := [][]int{
		{10, 7, 76, 415},
		{},
		{5},
		{0, 0, 0},
		{3, 30, 34, 5, 9},
		{1, 11, 111},
		{9, 91, 919}, // order 9, 919, 91
		{121, 12},
		{0, 10},
		{20, 1},
	}
	expected := []int64{77641510, 0, 5, 0, 9534330, 111111, 991991, 12121, 100, 201}

	testNumber := 0
	for i := range inputs {
		testNumber++
		result := must(LargestNumber(inputs[i]))
		check(testNumber, result.Cmp(big.NewInt(expected[i])) == 0,
			fmt.Sprintf("nums=%v | Expected: %d, Got: %s", inputs[i], expected[i], result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(47))
	pool := []int{0, 1, 2, 9, 10, 11, 12, 19, 21, 90, 91, 100, 121, 919}
	var bad []string
	for round := 0; round < 300; round++ {
		nums := make([]int, rng.Intn(7))
		for i := range nums {
			nums[i] = pool[rng.Intn(len(pool))]
		}
		if must(LargestNumber(nums)).Cmp(LargestNumberBruteForce(nums)) != 0 {
			bad = append(bad, fmt.Sprint(nums))
		}
	}
	check(testNumber, len(bad) == 0,
		fmt.Sprintf("300 seeded random lists (heavy on shared prefixes) match all-permutations | Bad: %v",
			bad[:min(2, len(bad))]))

	testNumber++
	if _, err := LargestNumber([]int{3, -1}); err != nil {
		check(testNumber, true, "negative number returns an error")
	} else {
		check(testNumber, false, "negative | Expected: error")
	}

	if failures > 0 {
		os.Exit(1)
	}
}
