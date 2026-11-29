//go:build ignore

// This problem was asked by Google.
//
// A regular number in mathematics is defined as one which evenly divides some
// power of 60. Equivalently, we can say that a regular number is one whose
// only prime divisors are 2, 3, and 5.
//
// These numbers have had many applications, from helping ancient Babylonians
// keep time to tuning instruments according to the diatonic scale.
//
// Given an integer N, write a program that returns, in order, the first N
// regular numbers

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"os"
	"slices"
)

var errOverflow = errors.New("int64 overflow")

// mulExact multiplies and reports an error if the product would overflow int64 (all operands here are
// positive).
func mulExact(a, b int64) (int64, error) {
	if a > math.MaxInt64/b {
		return 0, errOverflow
	}
	return a * b, nil
}

// FirstRegularNumbers builds the numbers in order with three pointers instead of testing every
// integer. Every regular number after 1 is a smaller regular number times 2, 3 or 5, so keep, for each
// factor, a pointer to the smallest regular number whose multiple by that factor has not been used
// yet. The next regular number is the smallest of the three candidates; every pointer that produced it
// advances (so a value like 6 = 2 * 3 = 3 * 2 is appended only once).
//
// 1 counts (it divides 60^0 and has no prime divisors). N <= 0 gives an empty list. Values are int64
// (fine for several hundred thousand numbers); an error is returned if one would overflow.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func FirstRegularNumbers(n int) ([]int64, error) {
	regular := []int64{}
	if n <= 0 {
		return regular, nil
	}
	regular = append(regular, 1)
	i2, i3, i5 := 0, 0, 0
	for len(regular) < n {
		next2, err := mulExact(regular[i2], 2)
		if err != nil {
			return nil, err
		}
		next3, err := mulExact(regular[i3], 3)
		if err != nil {
			return nil, err
		}
		next5, err := mulExact(regular[i5], 5)
		if err != nil {
			return nil, err
		}
		smallest := min(next2, next3, next5)
		regular = append(regular, smallest)
		if smallest == next2 {
			i2++
		}
		if smallest == next3 {
			i3++
		}
		if smallest == next5 {
			i5++
		}
	}
	return regular, nil
}

// FirstRegularNumbersByTrial is an independent oracle: test each integer in turn by stripping factors
// of 2, 3 and 5.
func FirstRegularNumbersByTrial(n int) []int64 {
	found := []int64{}
	var candidate int64 = 1
	for len(found) < n {
		rest := candidate
		for _, prime := range []int64{2, 3, 5} {
			for rest%prime == 0 {
				rest /= prime
			}
		}
		if rest == 1 {
			found = append(found, candidate)
		}
		candidate++
	}
	return found
}

// DividesAPowerOf60Within is a second independent check, straight from the prompt's first definition.
func DividesAPowerOf60Within(number int64, maxPower int) bool {
	divisor := big.NewInt(number)
	power := big.NewInt(1)
	remainder := new(big.Int)
	for i := 0; i < maxPower; i++ {
		if remainder.Mod(power, divisor).Sign() == 0 {
			return true
		}
		power.Mul(power, big.NewInt(60))
	}
	return false
}

// DividesAPowerOf60 checks the first 64 powers of 60.
func DividesAPowerOf60(number int64) bool {
	return DividesAPowerOf60Within(number, 64)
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

// regular is for inputs known not to overflow.
func regular(n int) []int64 {
	result, err := FirstRegularNumbers(n)
	if err != nil {
		panic(err)
	}
	return result
}

func main() {
	expected := []int64{1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 27, 30, 32, 36, 40, 45, 48,
		50, 54, 60}
	result := regular(26)
	check(1, slices.Equal(result, expected), fmt.Sprintf("the first 26 regular numbers, up to 60 | Got: %v", result))

	check(2, len(regular(0)) == 0 && len(regular(-5)) == 0, "N <= 0 gives an empty list")
	check(3, slices.Equal(regular(1), []int64{1}), "N = 1")

	result = regular(10)
	check(4, slices.Equal(result, []int64{1, 2, 3, 4, 5, 6, 8, 9, 10, 12}),
		fmt.Sprintf("the first 10 (7 and 11 are skipped) | Got: %v", result))

	result = regular(1000)
	check(5, slices.Equal(result, FirstRegularNumbersByTrial(1000)), "the first 1000 match trial division")

	distinct := map[int64]bool{}
	for _, v := range result {
		distinct[v] = true
	}
	ok := len(distinct) == len(result)
	for i := 0; i+1 < len(result); i++ {
		ok = ok && result[i] < result[i+1]
	}
	check(6, ok, "strictly increasing, no duplicates")

	ok = true
	for _, number := range regular(200) {
		ok = ok && DividesAPowerOf60(number)
	}
	check(7, ok, "each of the first 200 divides some power of 60 (the prompt's own definition)")

	var below100 []int64
	for _, number := range regular(40) {
		if number <= 100 {
			below100 = append(below100, number)
		}
	}
	var expectedBelow100 []int64
	for number := int64(1); number <= 100; number++ {
		if DividesAPowerOf60(number) {
			expectedBelow100 = append(expectedBelow100, number)
		}
	}
	check(8, slices.Equal(below100, expectedBelow100),
		fmt.Sprintf("the numbers up to 100 that divide a power of 60 are exactly the regular ones, none missed | Got: %v", below100))

	result = regular(5000)
	sortedDistinct := slices.IsSorted(result)
	for i := 0; i+1 < len(result); i++ {
		sortedDistinct = sortedDistinct && result[i] != result[i+1]
	}
	check(9, len(result) == 5000 && slices.Equal(result[:50], FirstRegularNumbersByTrial(50)) && sortedDistinct,
		"5000 numbers are generated in order")

	var bad []int
	for n := 0; n < 80; n++ {
		if !slices.Equal(regular(n), FirstRegularNumbersByTrial(n)) {
			bad = append(bad, n)
		}
	}
	check(10, len(bad) == 0, fmt.Sprintf("every N from 0 to 79 matches trial division | Bad: %v", bad[:min(3, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
