//go:build ignore

// This problem was asked by Microsoft.
//
// Write a program to determine how many distinct ways there are to create a
// max heap from a list of N given integers.
//
// For example, if N = 3, and our integers are [1, 2, 3], there are two ways,
// shown below.
//
//   3      3
//  / \    / \
// 1   2  2   1

package main

import (
	"errors"
	"fmt"
	"math/big"
	"math/bits"
	"os"
	"slices"
)

// CountMaxHeaps: a heap is a COMPLETE binary tree (all levels full except
// possibly the last, which fills from the left) in which every parent exceeds
// its children. Its shape is therefore fixed by n, and the number of ways to
// fill it with n distinct values depends only on n:
//   - the largest value must be the root;
//   - the other n - 1 values are split between the left subtree (which has L
//     nodes, determined by the shape) and the right subtree (R = n - 1 - L
//     nodes): choose WHICH L values go left in C(n - 1, L) ways;
//   - each side is then a heap of its own: H(L) and H(R) ways.
//
// So H(n) = C(n - 1, L) * H(L) * H(R), with H(0) = H(1) = 1. L comes from the
// heap height h = floor(log2 n): the last level holds n - (2^h - 1) nodes, of
// which at most 2^(h-1) are in the left subtree.
//
// The N integers must be distinct for "distinct ways" to mean distinct trees;
// with repeated values the count would differ, so use CountMaxHeapsFor, which
// rejects duplicates. N = 0 has one (empty) heap. Results are exact big
// integers. An error is returned if n is negative.
//
// Time Complexity: O(n) (two sub-heaps per level are computed once each, with
// memoisation over the O(log n) distinct sizes)
// Space Complexity: O(log n)
func CountMaxHeaps(n int) (*big.Int, error) {
	if n < 0 {
		return nil, errors.New("n must not be negative")
	}
	memo := map[int]*big.Int{0: big.NewInt(1), 1: big.NewInt(1)}
	return heaps(n, memo), nil
}

func leftSize(size int) int {
	height := bits.Len(uint(size)) - 1 // size.bit_length() - 1
	lastLevel := size - ((1 << height) - 1)
	return (1 << (height - 1)) - 1 + min(lastLevel, 1<<(height-1))
}

func heaps(size int, memo map[int]*big.Int) *big.Int {
	if cached, ok := memo[size]; ok {
		return cached
	}
	left := leftSize(size)
	right := size - 1 - left
	result := comb(size-1, left)
	result.Mul(result, heaps(left, memo))
	result.Mul(result, heaps(right, memo))
	memo[size] = result
	return result
}

// comb is the exact binomial coefficient C(n, k) for 0 <= k <= n.
func comb(n, k int) *big.Int {
	kk := min(k, n-k)
	result := big.NewInt(1)
	for i := 1; i <= kk; i++ {
		result.Mul(result, big.NewInt(int64(n-kk+i)))
		result.Quo(result, big.NewInt(int64(i)))
	}
	return result
}

// CountMaxHeapsFor is the prompt's form: the number of distinct max heaps
// built from the given integers (which must be distinct). It returns an error
// if the values contain a duplicate.
func CountMaxHeapsFor[T comparable](values []T) (*big.Int, error) {
	seen := make(map[T]struct{}, len(values))
	for _, v := range values {
		seen[v] = struct{}{}
	}
	if len(seen) != len(values) {
		return nil, errors.New("the integers must be distinct")
	}
	return CountMaxHeaps(len(values))
}

// CountMaxHeapsByPermutations is an independent oracle: try every arrangement
// of the values in the array layout of a complete binary tree (children of
// index i at 2i+1 and 2i+2) and count those satisfying the max-heap property.
// Distinct arrangements are distinct trees (positions are counted, so the
// values are expected to be distinct).
func CountMaxHeapsByPermutations(values []int) int64 {
	return permute(slices.Clone(values), 0)
}

func permute(arrangement []int, index int) int64 {
	if index == len(arrangement) {
		for i := 1; i < len(arrangement); i++ {
			if arrangement[(i-1)/2] <= arrangement[i] {
				return 0
			}
		}
		return 1
	}
	var total int64
	for i := index; i < len(arrangement); i++ {
		arrangement[index], arrangement[i] = arrangement[i], arrangement[index]
		total += permute(arrangement, index+1)
		arrangement[index], arrangement[i] = arrangement[i], arrangement[index]
	}
	return total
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
	h3, err := CountMaxHeapsFor([]int{1, 2, 3})
	check(1, err == nil && h3.Cmp(big.NewInt(2)) == 0, "prompt example [1, 2, 3]: two heaps")

	var sequence []*big.Int
	for n := 0; n <= 12; n++ {
		h, _ := CountMaxHeaps(n)
		sequence = append(sequence, h)
	}
	expected := []int64{1, 1, 1, 2, 3, 8, 20, 80, 210, 896, 3360, 19200, 79200} // N = 0..8 confirmed by the enumeration below
	same := len(sequence) == len(expected)
	for i := 0; same && i < len(expected); i++ {
		same = sequence[i].Cmp(big.NewInt(expected[i])) == 0
	}
	check(2, same, fmt.Sprintf("the sequence 1, 1, 1, 2, 3, 8, 20, 80, 210, 896, ... | Got: %v", sequence))

	var bad []int
	for n := 0; n <= 8; n++ {
		values := make([]int, n)
		for i := 0; i < n; i++ {
			values[i] = i
		}
		h, _ := CountMaxHeaps(n)
		if h.Cmp(big.NewInt(CountMaxHeapsByPermutations(values))) != 0 {
			bad = append(bad, n)
		}
	}
	check(3, len(bad) == 0, fmt.Sprintf("N = 0..8 equals counting every valid arrangement of the array | Bad: %v", bad))

	h4, err := CountMaxHeapsFor([]int{7, -3, 100, 5})
	check(4, err == nil && h4.Cmp(big.NewInt(3)) == 0,
		"the count depends only on how many (distinct) values there are")

	var errs []string
	if _, err := CountMaxHeapsFor([]int{1, 2, 2}); err == nil {
		errs = append(errs, "accepted")
	}
	if _, err := CountMaxHeaps(-1); err == nil {
		errs = append(errs, "accepted")
	}
	check(5, len(errs) == 0, "duplicate values and negative N return an error")

	value, _ := CountMaxHeaps(1000)
	limit := new(big.Int).Exp(big.NewInt(10), big.NewInt(1000), nil)
	check(6, value.Cmp(limit) > 0,
		fmt.Sprintf("N = 1000 is an exact %d-digit integer", len(value.String())))

	if failures > 0 {
		os.Exit(1)
	}
}
