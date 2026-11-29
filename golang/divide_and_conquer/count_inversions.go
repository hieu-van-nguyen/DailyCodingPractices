//go:build ignore

// This problem was asked by Google.
//
// We can determine how "out of order" an array A is by counting the number
// of inversions it has. Two elements A[i] and A[j] form an inversion if
// A[i] > A[j] but i < j. That is, a smaller element appears after a larger
// element.
//
// Given an array, count the number of inversions it has. Do this faster
// than O(N^2) time.
//
// You may assume each element in the array is distinct.
//
// For example, a sorted list has zero inversions. The array
// [2, 4, 1, 3, 5] has three inversions: (2, 1), (4, 1), and (4, 3). The
// array [5, 4, 3, 2, 1] has ten inversions: every distinct pair forms an
// inversion.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strconv"
	"strings"
)

// CountInversions counts inversions with a modified merge sort: sorting the
// array is unavoidable and already takes O(n log n), and every inversion is a
// pair that gets "fixed" by some merge step. Whenever the merge takes an
// element from the right half before the left half is exhausted, that
// right-half element is smaller than every remaining left-half element, so it
// contributes one inversion per remaining left-half element. The input slice
// is not modified. The count is an int64 (up to n(n-1)/2 pairs). Equal
// elements are not counted as inversions.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func CountInversions(arr []int) int64 {
	work := slices.Clone(arr)
	buffer := make([]int, len(arr))
	return sortAndCount(work, buffer, 0, len(work))
}

func sortAndCount(a, buffer []int, lo, hi int) int64 {
	if hi-lo <= 1 {
		return 0
	}
	mid := int(uint(lo+hi) >> 1)
	total := sortAndCount(a, buffer, lo, mid) + sortAndCount(a, buffer, mid, hi)
	i, j, k := lo, mid, lo
	for i < mid && j < hi {
		if a[i] <= a[j] {
			buffer[k] = a[i]
			k++
			i++
		} else {
			buffer[k] = a[j]
			k++
			j++
			total += int64(mid - i)
		}
	}
	for i < mid {
		buffer[k] = a[i]
		k++
		i++
	}
	for j < hi {
		buffer[k] = a[j]
		k++
		j++
	}
	copy(a[lo:hi], buffer[lo:hi])
	return total
}

// CountInversionsByBruteForce is an independent O(n^2) oracle used only to
// cross-check small inputs.
func CountInversionsByBruteForce(arr []int) int64 {
	var count int64
	for i := 0; i < len(arr); i++ {
		for j := i + 1; j < len(arr); j++ {
			if arr[i] > arr[j] {
				count++
			}
		}
	}
	return count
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

func showInts(a []int) string {
	parts := make([]string, len(a))
	for i, v := range a {
		parts[i] = strconv.Itoa(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	inputs := [][]int{{2, 4, 1, 3, 5}, {5, 4, 3, 2, 1}, {1, 2, 3, 4, 5}, {}, {1}, {2, 1}}
	expecteds := []int64{3, 10, 0, 0, 0, 1}
	number := 0
	for i := range inputs {
		number++
		result := CountInversions(inputs[i])
		check(number, result == expecteds[i], fmt.Sprintf("Input: %s | Expected: %d, Got: %d",
			showInts(inputs[i]), expecteds[i], result))
	}

	number++
	original := []int{9, 3, 7, 1}
	snapshot := slices.Clone(original)
	CountInversions(original)
	check(number, slices.Equal(original, snapshot), "the input array is not reordered")

	number++
	rng := rand.New(rand.NewSource(77))
	bad := 0
	for round := 0; round < 500; round++ {
		arr := make([]int, rng.Intn(30))
		for i := range arr {
			arr[i] = rng.Intn(41) - 20
		}
		if CountInversions(arr) != CountInversionsByBruteForce(arr) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("500 seeded random arrays match the O(n^2) oracle | Mismatches: %d", bad))

	number++
	n := 200_000
	reversed := make([]int, n)
	for i := 0; i < n; i++ {
		reversed[i] = n - i
	}
	pairs := int64(n) * int64(n-1) / 2
	check(number, CountInversions(reversed) == pairs, fmt.Sprintf(
		"200000 reversed elements have n(n-1)/2 = %d inversions (needs a 64-bit count)", pairs))

	if failures > 0 {
		os.Exit(1)
	}
}
