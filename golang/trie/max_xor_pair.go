//go:build ignore

// This problem was asked by Salesforce.
//
// Given an array of integers, find the maximum XOR of any two elements

package main

import (
	"errors"
	"fmt"
	"math/bits"
	"math/rand"
	"os"
)

type xorNode struct {
	child [2]*xorNode
}

// MaxXorPair uses a binary trie. Insert every number as a fixed-width string of bits, most significant bit
// first. To find the best partner for x, walk down the trie and at each level prefer the child holding the
// OPPOSITE bit (it makes that bit of the XOR a 1, and a high bit outweighs all lower ones); fall back to the
// same bit only when the opposite one doesn't exist. The best XOR over all x is the answer.
//
// The two elements must be different positions of the slice (equal values at two positions XOR to 0).
// Fewer than two elements (or a nil slice), or a negative number, return an error.
// Values are int64 (non-negative, so at most 63 bits and the answer always fits in an int64).
//
// Time Complexity: O(n * b) for b bits per number
// Space Complexity: O(n * b)
func MaxXorPair(nums []int64) (int64, error) {
	if len(nums) < 2 {
		return 0, errors.New("need at least two elements")
	}
	var largest int64
	for _, x := range nums {
		if x < 0 {
			return 0, errors.New("numbers must be non-negative")
		}
		largest = max(largest, x)
	}

	nbits := max(64-bits.LeadingZeros64(uint64(largest)), 1)
	root := &xorNode{}
	var best int64

	insertXor(root, nums[0], nbits)
	for i := 1; i < len(nums); i++ { // compare against earlier elements only: distinct positions
		best = max(best, bestPartnerXor(root, nums[i], nbits))
		insertXor(root, nums[i], nbits)
	}
	return best, nil
}

func insertXor(root *xorNode, x int64, nbits int) {
	node := root
	for shift := nbits - 1; shift >= 0; shift-- {
		bit := (x >> shift) & 1
		if node.child[bit] == nil {
			node.child[bit] = &xorNode{}
		}
		node = node.child[bit]
	}
}

func bestPartnerXor(root *xorNode, x int64, nbits int) int64 {
	node := root
	var result int64
	for shift := nbits - 1; shift >= 0; shift-- {
		bit := (x >> shift) & 1
		if node.child[1-bit] != nil {
			result |= int64(1) << shift
			node = node.child[1-bit]
		} else {
			node = node.child[bit]
		}
	}
	return result
}

// MaxXorPairBruteForce is an independent oracle: every pair of positions. Requires at least two elements.
func MaxXorPairBruteForce(nums []int64) (int64, error) {
	if len(nums) < 2 {
		return 0, errors.New("need at least two elements")
	}
	best := int64(-1 << 63)
	for i := 0; i < len(nums); i++ {
		for j := i + 1; j < len(nums); j++ {
			best = max(best, nums[i]^nums[j])
		}
	}
	return best, nil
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
		{3, 10, 5, 25, 2, 8}, // 5 ^ 25
		{1, 2},
		{5, 5},
		{0, 0},
		{7, 7, 7},
		{8, 1},
		{14, 70, 53, 83, 49, 91, 36, 80, 92, 51, 66, 70},
		{1, 2, 4, 8, 16}, // 8 ^ 16
		{1 << 40, 1},
	}
	expecteds := []int64{28, 3, 0, 0, 0, 9, 127, 24, (1 << 40) + 1}

	number := 0
	for i := range inputs {
		number++
		result, _ := MaxXorPair(inputs[i])
		check(number, result == expecteds[i],
			fmt.Sprintf("nums=%v | Expected: %d, Got: %d", inputs[i], expecteds[i], result))
	}

	number++
	rng := rand.New(rand.NewSource(68))
	bad := 0
	for round := 0; round < 500; round++ {
		nums := make([]int64, 2+rng.Intn(14))
		exponent := 1 + rng.Intn(12)
		for i := range nums {
			nums[i] = int64(rng.Intn((1 << exponent) + 1))
		}
		got, _ := MaxXorPair(nums)
		want, _ := MaxXorPairBruteForce(nums)
		if got != want {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("500 seeded random arrays match the all-pairs scan | Bad: %d", bad))

	number++
	big := make([]int64, 20000)
	for i := range big {
		big[i] = int64(rng.Intn(1 << 30))
	}
	result, _ := MaxXorPair(big)
	var bestWithFirst int64
	for i := 1; i < len(big); i++ {
		bestWithFirst = max(bestWithFirst, big[0]^big[i])
	}
	ok := result >= bestWithFirst && result < (1<<30)
	check(number, ok, fmt.Sprintf("20000 thirty-bit numbers handled quickly and the answer is at least the best pair "+
		"involving the first element | Got: %d", result))

	badInputs := [][]int64{{5}, {}, {1, -2}}
	for _, badInput := range badInputs {
		number++
		_, err := MaxXorPair(badInput)
		check(number, err != nil, fmt.Sprintf("%v returns an error (IllegalArgumentException in Java)", badInput))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
