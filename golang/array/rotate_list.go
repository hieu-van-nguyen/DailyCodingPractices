//go:build ignore

// This problem was asked by Facebook.
//
// Write a function that rotates a list by k elements. For example,
// [1, 2, 3, 4, 5, 6] rotated by two becomes [3, 4, 5, 6, 1, 2].
//
// Try solving this without creating a copy of the list. How many swap or
// move operations do you need?

package main

import (
	"fmt"
	"os"
	"slices"
)

// RotateLeftCountSwaps does a three-reversal rotation, entirely in place. To rotate left by k: reverse the
// first k elements, reverse the remaining n - k, then reverse the whole array. Each reversal is done with
// pairwise swaps.
//
// Answer to "how many swaps": floor(k/2) + floor((n-k)/2) + floor(n/2), which never exceeds n. (The
// juggling/cycle-leader method needs exactly n element moves, the theoretical minimum since every element
// must move, but is trickier to get right.)
//
// k is reduced modulo n (floor modulo), so k > n wraps around and a negative k rotates right.
// Returns the number of swaps performed.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func RotateLeftCountSwaps(nums []int, k int) int {
	n := len(nums)
	if n == 0 {
		return 0
	}
	shift := ((k % n) + n) % n // floor modulo
	if shift == 0 {
		return 0
	}

	swaps := 0
	ranges := [][2]int{{0, shift - 1}, {shift, n - 1}, {0, n - 1}}
	for _, rg := range ranges {
		lo, hi := rg[0], rg[1]
		for lo < hi {
			nums[lo], nums[hi] = nums[hi], nums[lo]
			lo++
			hi--
			swaps++
		}
	}
	return swaps
}

// RotateLeft rotates nums left by k in place and returns the same slice.
func RotateLeft(nums []int, k int) []int {
	RotateLeftCountSwaps(nums, k)
	return nums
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

// sameArray reports whether a and b share the same backing array start (Java reference equality).
func sameArray(a, b []int) bool {
	if len(a) != len(b) {
		return false
	}
	return len(a) == 0 || &a[0] == &b[0]
}

func main() {
	inputs := [][]int{
		{1, 2, 3, 4, 5, 6},
		{1, 2, 3, 4, 5, 6},
		{1, 2, 3, 4, 5, 6}, // full turn
		{1, 2, 3, 4, 5, 6}, // k > n wraps
		{},
		{7},
		{1, 2, 3}, // negative k rotates right
	}
	ks := []int{2, 0, 6, 8, 3, 5, -1}
	expecteds := [][]int{
		{3, 4, 5, 6, 1, 2},
		{1, 2, 3, 4, 5, 6},
		{1, 2, 3, 4, 5, 6},
		{3, 4, 5, 6, 1, 2},
		{},
		{7},
		{3, 1, 2},
	}

	number := 0
	for i := range inputs {
		number++
		nums := inputs[i]
		result := RotateLeft(nums, ks[i])
		same := sameArray(result, nums)
		ok := slices.Equal(result, expecteds[i]) && same
		check(number, ok, fmt.Sprintf("rotate_left(k=%d) | Expected: %v, Got: %v, same array object: %t",
			ks[i], expecteds[i], result, same))
	}

	// Swap counts: n=6,k=2 -> 1 + 2 + 3 = 6;  n=7,k=3 -> 1 + 2 + 3 = 6.
	swapInputs := [][]int{{1, 2, 3, 4, 5, 6}, {1, 2, 3, 4, 5, 6, 7}}
	swapKs := []int{2, 3}
	expectedSwaps := []int{6, 6}
	for i := range swapInputs {
		number++
		n := len(swapInputs[i])
		swaps := RotateLeftCountSwaps(swapInputs[i], swapKs[i])
		check(number, swaps == expectedSwaps[i], fmt.Sprintf("swaps for n=%d, k=%d | Expected: %d, Got: %d",
			n, swapKs[i], expectedSwaps[i], swaps))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
