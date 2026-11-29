//go:build ignore

// This problem was asked by Two Sigma.
//
// You are given an unsorted list of 999,000 unique integers, each from 1 and 1,000,000.
// Find the missing 1000 numbers. What is the computational and space complexity of your solution?

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
)

const defaultUpper = 1_000_000

// FindMissingBitmapDefault is the same as FindMissingBitmap with upper = 1,000,000.
func FindMissingBitmapDefault(numbers []int) ([]int, error) {
	return FindMissingBitmap(numbers, defaultUpper)
}

// FindMissingBitmap marks which values are present in a bitmap, then reports the unmarked ones, in increasing order.
//
//  1. Allocate one bit per possible value 1..upper (a byte slice of (upper + 1) / 8 rounded up bytes:
//     125 KB for a million).
//  2. Set the bit of every number in the slice.
//  3. Scan the values 1..upper in order and collect those whose bit is clear.
//
// The result comes out already sorted. Input checks: every number must be in 1..upper and appear only
// once (the prompt promises unique values), otherwise an error is returned. (The Python original
// also rejects non-integers; a []int makes that impossible. A negative upper is rejected too.)
//
// Complexity: one pass over the n inputs plus one pass over the range:
// Time Complexity: O(n + upper), here about 2 million steps
// Space Complexity: O(upper) bits, here 125 KB, plus the output of k missing numbers
// (O(1) extra beyond that bitmap; it does not grow with n)
func FindMissingBitmap(numbers []int, upper int) ([]int, error) {
	if upper < 0 {
		return nil, errors.New("upper must not be negative")
	}
	bitmap := make([]byte, (upper>>3)+1)
	for _, value := range numbers {
		if value < 1 || value > upper {
			return nil, fmt.Errorf("%d is not an integer from 1 to %d", value, upper)
		}
		index := value >> 3
		bit := byte(1) << (value & 7)
		if bitmap[index]&bit != 0 {
			return nil, fmt.Errorf("%d appears more than once", value)
		}
		bitmap[index] |= bit
	}
	var missing []int
	for value := 1; value <= upper; value++ {
		if bitmap[value>>3]&(1<<(value&7)) == 0 {
			missing = append(missing, value)
		}
	}
	return missing, nil
}

// FindMissingBySortingDefault is the same as FindMissingBySorting with upper = 1,000,000.
func FindMissingBySortingDefault(numbers []int) ([]int, error) {
	return FindMissingBySorting(numbers, defaultUpper)
}

// FindMissingBySorting is an alternative that needs no extra bitmap when the slice may be sorted in place: sort,
// then walk the sorted slice and the expected values 1..upper together and report the gaps. Validation is the same
// as for the bitmap version (an error is returned).
//
// Time Complexity: O(n log n)
// Space Complexity: O(1) extra if sorted in place (this version sorts a copy: O(n))
func FindMissingBySorting(numbers []int, upper int) ([]int, error) {
	ordered := slices.Clone(numbers)
	slices.Sort(ordered)
	var missing []int
	expected := 1
	for _, value := range ordered {
		if value < 1 || value > upper {
			return nil, fmt.Errorf("%d is not an integer from 1 to %d", value, upper)
		}
		if value < expected {
			return nil, fmt.Errorf("%d appears more than once", value)
		}
		for gap := expected; gap < value; gap++ {
			missing = append(missing, gap)
		}
		expected = value + 1
	}
	for gap := expected; gap <= upper; gap++ {
		missing = append(missing, gap)
	}
	return missing, nil
}

// FindMissingBySetDifferenceDefault is the same as FindMissingBySetDifference with upper = 1,000,000.
func FindMissingBySetDifferenceDefault(numbers []int) []int {
	return FindMissingBySetDifference(numbers, defaultUpper)
}

// FindMissingBySetDifference is an independent oracle: the set of all values 1..upper minus the set of values
// present, in increasing order.
func FindMissingBySetDifference(numbers []int, upper int) []int {
	present := make(map[int]struct{}, len(numbers))
	for _, value := range numbers {
		present[value] = struct{}{}
	}
	var missing []int
	for value := 1; value <= upper; value++ {
		if _, ok := present[value]; !ok {
			missing = append(missing, value)
		}
	}
	return missing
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
func must(list []int, err error) []int {
	if err != nil {
		panic(err)
	}
	return list
}

func main() {
	rng := rand.New(rand.NewSource(190))
	everything := make([]int, 0, 1_000_000)
	for value := 1; value <= 1_000_000; value++ {
		everything = append(everything, value)
	}
	rng.Shuffle(len(everything), func(i, j int) { everything[i], everything[j] = everything[j], everything[i] })
	missing := slices.Clone(everything[:1000])
	slices.Sort(missing)
	present := slices.Clone(everything[1000:]) // the remaining values, already in shuffled order

	result := must(FindMissingBitmapDefault(present))
	check(1, slices.Equal(result, missing) && len(result) == 1000,
		fmt.Sprintf("the prompt's scale: 999000 unique numbers from 1..1000000, the 1000 missing ones found (bitmap, O(n + N) time, 125 KB) | Found %d", len(result)))

	result = must(FindMissingBySortingDefault(present))
	check(2, slices.Equal(result, missing), "the sorting method finds the same 1000 numbers (O(n log n))")

	check(3, slices.Equal(FindMissingBySetDifferenceDefault(present), missing), "the set-difference oracle agrees")

	numbersCases := [][]int{{}, {1, 2, 3}, {3, 1}, {5}, {1}, {}}
	uppers := []int{5, 3, 4, 5, 1, 0}
	expectedCases := [][]int{{1, 2, 3, 4, 5}, {}, {2, 4}, {1, 2, 3, 4}, {}, {}}
	testNumber := 3
	for i := range numbersCases {
		testNumber++
		bitmap := must(FindMissingBitmap(numbersCases[i], uppers[i]))
		sorting := must(FindMissingBySorting(numbersCases[i], uppers[i]))
		oracle := FindMissingBySetDifference(numbersCases[i], uppers[i])
		ok := slices.Equal(bitmap, expectedCases[i]) && slices.Equal(sorting, expectedCases[i]) &&
			slices.Equal(oracle, expectedCases[i])
		check(testNumber, ok, fmt.Sprintf("%v within 1..%d | Expected: %v, Got: %v",
			numbersCases[i], uppers[i], expectedCases[i], bitmap))
	}

	testNumber++
	// The Python test also feeds 1.5, "2" and True; a []int cannot hold those, so only the int cases remain.
	badInputs := [][]int{{0, 1}, {1, 6}, {1, 1}, {-3}}
	var accepted []string
	for _, numbers := range badInputs {
		if _, err := FindMissingBitmap(numbers, 5); err == nil {
			accepted = append(accepted, fmt.Sprintf("FindMissingBitmap %v", numbers))
		}
		if _, err := FindMissingBySorting(numbers, 5); err == nil {
			accepted = append(accepted, fmt.Sprintf("FindMissingBySorting %v", numbers))
		}
	}
	check(testNumber, len(accepted) == 0, fmt.Sprintf("out-of-range and repeated values are rejected | Accepted: %v", accepted))

	testNumber++
	bad := 0
	firstBad := "[]"
	for round := 0; round < 500; round++ {
		upper := 1 + rng.Intn(60)
		values := make([]int, 0, upper)
		for v := 1; v <= upper; v++ {
			values = append(values, v)
		}
		rng.Shuffle(len(values), func(i, j int) { values[i], values[j] = values[j], values[i] })
		numbers := slices.Clone(values[:rng.Intn(upper+1)])
		expected := FindMissingBySetDifference(numbers, upper)
		if !slices.Equal(must(FindMissingBitmap(numbers, upper)), expected) ||
			!slices.Equal(must(FindMissingBySorting(numbers, upper)), expected) {
			if bad == 0 {
				firstBad = fmt.Sprintf("(%d, %v)", upper, numbers)
			}
			bad++
		}
	}
	check(testNumber, bad == 0, fmt.Sprintf("500 seeded random small cases match the oracle | Bad: %s", firstBad))

	if failures > 0 {
		os.Exit(1)
	}
}
