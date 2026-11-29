//go:build ignore

// This problem was asked by Amazon.
//
// Given an array and a number k that's smaller than the length of the
// array, rotate the array to the right k elements in-place

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// floorMod returns a mod n with the sign of n (Java Math.floorMod), n > 0.
func floorMod(a, n int) int {
	return ((a % n) + n) % n
}

// RotateRight uses three reversals, entirely in place: reverse the whole array, then reverse the first k
// elements and the remaining n - k. For [1, 2, 3, 4, 5] and k = 2:
// [5, 4, 3, 2, 1] -> [4, 5, 3, 2, 1] -> [4, 5, 1, 2, 3].
//
// The same backing array is modified and returned. Though the prompt promises k < n, k is reduced
// modulo n (floor modulo, so a negative k rotates left); an empty slice is returned unchanged.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func RotateRight(nums []int, k int) []int {
	return RotateRightGeneric(nums, k)
}

// RotateRightGeneric is the same three-reversal rotation for a slice of any element type (the Python
// version accepts any list, e.g. of strings). The same backing array is modified and returned.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func RotateRightGeneric[T any](nums []T, k int) []T {
	n := len(nums)
	if n == 0 {
		return nums
	}
	shift := floorMod(k, n)

	reverse(nums, 0, n-1)
	reverse(nums, 0, shift-1)
	reverse(nums, shift, n-1)
	return nums
}

func reverse[T any](nums []T, left, right int) {
	l, r := left, right
	for l < r {
		nums[l], nums[r] = nums[r], nums[l]
		l++
		r--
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

// sameArray reports whether a and b share the same backing array start (Java reference equality).
func sameArray[T any](a, b []T) bool {
	if len(a) != len(b) {
		return false
	}
	return len(a) == 0 || &a[0] == &b[0]
}

func main() {
	inputs := [][]int{
		{1, 2, 3, 4, 5},
		{1, 2, 3, 4, 5, 6},
		{1, 2, 3, 4, 5},
		{1, 2, 3, 4, 5},
		{1, 2, 3, 4, 5}, // a full turn
		{1, 2, 3, 4, 5}, // wraps past the length
		{1, 2, 3, 4, 5}, // negative rotates left
		{1},
		{},
	}
	ks := []int{2, 1, 0, 4, 5, 7, -1, 3, 2}
	expecteds := [][]int{
		{4, 5, 1, 2, 3},
		{6, 1, 2, 3, 4, 5},
		{1, 2, 3, 4, 5},
		{2, 3, 4, 5, 1},
		{1, 2, 3, 4, 5},
		{4, 5, 1, 2, 3},
		{2, 3, 4, 5, 1},
		{1},
		{},
	}

	number := 0
	for i := range inputs {
		number++
		nums := inputs[i]
		result := RotateRight(nums, ks[i])
		ok := slices.Equal(result, expecteds[i]) && sameArray(result, nums)
		check(number, ok, fmt.Sprintf("k=%d, expected %v in place | Got: %v", ks[i], expecteds[i], result))
	}

	// The Python test rotates a list of strings; the generic overload covers the same case.
	number++
	letters := []string{"a", "b", "c"}
	rotated := RotateRightGeneric(letters, 1)
	check(number, slices.Equal(rotated, []string{"c", "a", "b"}) && sameArray(rotated, letters),
		fmt.Sprintf("k=1, expected [c a b] in place (list of strings) | Got: %v", rotated))

	number++
	rng := rand.New(rand.NewSource(23))
	bad := 0
	for round := 0; round < 300; round++ {
		nums := make([]int, 1+rng.Intn(10))
		for i := range nums {
			nums[i] = rng.Intn(10)
		}
		n := len(nums)
		k := rng.Intn(n)
		expected := make([]int, n) // slicing oracle: nums[n-k:] + nums[:n-k]
		copy(expected, nums[n-k:])
		copy(expected[k:], nums[:n-k])
		working := slices.Clone(nums)
		if !slices.Equal(RotateRight(working, k), expected) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("300 seeded random arrays match the slicing oracle | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
