//go:build ignore

// This problem was asked by Amazon.
//
// Given an array of a million integers between zero and a billion, out of
// order, how can you efficiently sort it? Assume that you cannot store an
// array of a billion elements in memory.

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"time"
)

// RadixSort sorts with the default digit size of 15 bits; see RadixSortBits.
func RadixSort(nums []int) ([]int, error) {
	return RadixSortBits(nums, 15)
}

// RadixSortBits is an LSD (least significant digit) radix sort. A direct
// counting sort would need a table with one slot per possible value, a billion
// of them, which is exactly what the prompt rules out. Instead, split every
// number into digits of bitsPerPass bits and sort by one digit at a time,
// least significant first, each pass with a small bucket table (2^15 = 32768
// buckets) and keeping the previous order among equal digits (stability is
// what makes the passes combine into a full sort). Numbers below a billion
// need 30 bits, so two passes of 15 bits suffice; the number of passes adapts
// to the largest value present. Each pass is a stable counting sort (bucket
// counts, prefix offsets, then a stable scatter into a second array).
//
// Cost for n numbers below 2^b: about ceil(b / bitsPerPass) passes of
// O(n + 2^bitsPerPass), i.e. O(n) for a fixed range, versus O(n log n) for a
// comparison sort. Memory is O(n + 2^bitsPerPass), nowhere near a billion.
// (A comparison sort such as slices.Sort is also fine at a million elements;
// radix sort shows how to exploit the bounded range. For data too big for
// memory one would sort chunks and merge them.)
//
// Returns a new sorted slice; the input is not modified. Negative numbers
// return an error, as does bitsPerPass < 1. Because the table has
// 2^bitsPerPass slots, bitsPerPass above 30 is also rejected with an error (in
// Python the value is unbounded; here it is capped to keep a sane table size).
//
// Time Complexity: O(passes * (n + 2^bitsPerPass))
// Space Complexity: O(n + 2^bitsPerPass)
func RadixSortBits(nums []int, bitsPerPass int) ([]int, error) {
	for _, x := range nums {
		if x < 0 {
			return nil, errors.New("numbers must be non-negative")
		}
	}
	if bitsPerPass < 1 {
		return nil, errors.New("bitsPerPass must be at least 1")
	}
	if bitsPerPass > 30 {
		return nil, errors.New("bitsPerPass must be at most 30")
	}

	result := slices.Clone(nums)
	if len(result) < 2 {
		return result, nil
	}

	mask := (1 << bitsPerPass) - 1
	largest := 0
	for _, x := range result {
		largest = max(largest, x)
	}
	scratch := make([]int, len(result))
	shift := 0
	for (largest >> shift) != 0 {
		offsets := make([]int, mask+2)
		for _, x := range result {
			offsets[((x>>shift)&mask)+1]++
		}
		for b := 0; b <= mask; b++ {
			offsets[b+1] += offsets[b]
		}
		for _, x := range result {
			d := (x >> shift) & mask
			scratch[offsets[d]] = x
			offsets[d]++
		}
		result, scratch = scratch, result
		shift += bitsPerPass
	}
	return result, nil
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
		{},
		{5},
		{3, 1, 2},
		{0, 0, 0},
		{1000000000, 0, 999999999, 1},
		{2, 2, 1, 1, 3, 3},
		{32768, 1, 32767, 65536, 32769}, // digit boundaries at 2^15
	}
	expected := [][]int{
		{},
		{5},
		{1, 2, 3},
		{0, 0, 0},
		{0, 1, 999999999, 1000000000},
		{1, 1, 2, 2, 3, 3},
		{1, 32767, 32768, 32769, 65536},
	}

	number := 0
	for c := range inputs {
		number++
		snapshot := slices.Clone(inputs[c])
		result, _ := RadixSort(inputs[c])
		check(number, slices.Equal(result, expected[c]) && slices.Equal(inputs[c], snapshot),
			fmt.Sprintf("nums=%v | Expected: %v, Got: %v", inputs[c], expected[c], result))
	}

	rng := rand.New(rand.NewSource(71))

	number++
	var bad []int
	for _, bits := range []int{1, 3, 8, 15, 16} {
		data := make([]int, 3000)
		for i := range data {
			data[i] = rng.Intn(1_000_000_001)
		}
		sorted := slices.Clone(data)
		slices.Sort(sorted)
		got, _ := RadixSortBits(data, bits)
		if !slices.Equal(got, sorted) {
			bad = append(bad, bits)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("the result does not depend on the digit size (1, 3, 8, 15 and 16 bits) | Bad: %v", bad))

	number++
	data := make([]int, 1_000_000)
	for i := range data {
		data[i] = rng.Intn(1_000_000_001)
	}
	started := time.Now()
	result, _ := RadixSort(data)
	elapsed := time.Since(started).Seconds()
	sorted := slices.Clone(data)
	slices.Sort(sorted)
	ok := slices.Equal(result, sorted) && elapsed < 10
	check(number, ok, fmt.Sprintf("one million integers up to a billion, equal to the built-in sort | Radix took %.2fs", elapsed))

	number++
	_, err := RadixSort([]int{3, -1})
	check(number, err != nil, "negative number returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
