//go:build ignore

// This problem was asked by Microsoft.
//
// Given an array of numbers, find the length of the longest increasing
// subsequence in the array. The subsequence does not necessarily have to
// be contiguous.
//
// For example, given the array [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3,
// 11, 7, 15], the longest increasing subsequence has length 6: it is
// 0, 2, 6, 9, 11, 15.
//
// This problem was asked by Facebook.
//
// Describe an algorithm to compute the longest increasing subsequence of an array of numbers in O(n log n) time.

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// bisectLeft returns the first index in tails[0:size) whose value is >= num (Python's bisect_left), or size
// if there is none.
func bisectLeft(tails []int, size, num int) int {
	low := 0
	high := size
	for low < high {
		mid := int(uint(low+high) >> 1)
		if tails[mid] < num {
			low = mid + 1
		} else {
			high = mid
		}
	}
	return low
}

// LongestIncreasingSubsequence uses the patience-sorting approach: maintain tails, where tails[k] is the
// smallest possible tail value of any increasing subsequence of length k + 1 found so far. For each new
// number, binary search for the first tail >= num and overwrite it (extending that subsequence length's best
// tail downward, which keeps future extensions easier); if num is larger than every tail, it extends the
// longest subsequence found so far by one. The final length of tails is the answer.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func LongestIncreasingSubsequence(nums []int) int {
	tails := make([]int, len(nums))
	size := 0
	for _, num := range nums {
		index := bisectLeft(tails, size, num)
		tails[index] = num
		if index == size {
			size++
		}
	}
	return size
}

// LongestIncreasingSubsequenceItems is the O(n log n) algorithm above, extended to return an actual longest
// strictly increasing subsequence rather than only its length. Besides tails (the smallest tail value for each
// length) it keeps
//   - tailIndex[k]: the position in nums of the element currently ending the best subsequence of length k + 1;
//   - previous[i]: the position of the element just before nums[i] in the best subsequence ending at i
//     (-1 when there is none).
//
// Each number is placed by binary search (bisect-left, which makes the subsequence strictly increasing); its
// predecessor is the tail of the next shorter length. Following the previous links back from the last tail
// yields the subsequence.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func LongestIncreasingSubsequenceItems(nums []int) []int {
	n := len(nums)
	tails := make([]int, n)
	tailIndex := make([]int, n)
	previous := make([]int, n)
	size := 0
	for i := 0; i < n; i++ {
		k := bisectLeft(tails, size, nums[i])
		tails[k] = nums[i]
		tailIndex[k] = i
		if k == size {
			size++
		}
		if k > 0 {
			previous[i] = tailIndex[k-1]
		} else {
			previous[i] = -1
		}
	}
	result := make([]int, size)
	i := -1
	if size > 0 {
		i = tailIndex[size-1]
	}
	for pos := size - 1; pos >= 0; pos-- {
		result[pos] = nums[i]
		i = previous[i]
	}
	return result
}

// LongestIncreasingSubsequenceQuadratic is an independent oracle: the O(n^2) dynamic programme (length of the
// best subsequence ending at each position).
func LongestIncreasingSubsequenceQuadratic(nums []int) int {
	best := make([]int, len(nums))
	for i := range best {
		best[i] = 1
	}
	answer := 0
	for i := range nums {
		for j := 0; j < i; j++ {
			if nums[j] < nums[i] {
				best[i] = max(best[i], best[j]+1)
			}
		}
		answer = max(answer, best[i])
	}
	return answer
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

func strictlyIncreasing(items []int) bool {
	for i := 1; i < len(items); i++ {
		if items[i-1] >= items[i] {
			return false
		}
	}
	return true
}

func isSubsequence(items, nums []int) bool {
	pos := 0
	for _, num := range nums {
		if pos < len(items) && items[pos] == num {
			pos++
		}
	}
	return pos == len(items)
}

func main() {
	inputs := [][]int{
		{0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15},
		{},
		{5},
		{5, 4, 3, 2, 1},              // strictly decreasing
		{1, 2, 3, 4, 5},              // strictly increasing
		{10, 9, 2, 5, 3, 7, 101, 18}, // classic example -> [2,3,7,101] or [2,3,7,18]
	}
	expecteds := []int{6, 0, 1, 1, 5, 4}
	for i := range inputs {
		result := LongestIncreasingSubsequence(inputs[i])
		check(i+1, result == expecteds[i], fmt.Sprintf("nums=%v | Expected: %d, Got: %d", inputs[i], expecteds[i], result))
	}

	// --- second prompt: the O(n log n) algorithm, with the subsequence itself ---
	sequence := []int{0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15}
	items := LongestIncreasingSubsequenceItems(sequence)
	ok := len(items) == 6 && strictlyIncreasing(items) && isSubsequence(items, sequence)
	check(7, ok, fmt.Sprintf("second prompt: an actual longest increasing subsequence (length 6) is returned in O(n log n) | Got: %v", items))

	decreasing := LongestIncreasingSubsequenceItems([]int{3, 2, 1})
	ok = len(LongestIncreasingSubsequenceItems([]int{})) == 0 &&
		slices.Equal(LongestIncreasingSubsequenceItems([]int{7}), []int{7}) &&
		(slices.Equal(decreasing, []int{3}) || slices.Equal(decreasing, []int{2}) ||
			slices.Equal(decreasing, []int{1})) &&
		slices.Equal(LongestIncreasingSubsequenceItems([]int{2, 2, 2}), []int{2}) &&
		slices.Equal(LongestIncreasingSubsequenceItems([]int{1, 2, 3}), []int{1, 2, 3})
	check(8, ok, "empty, single, decreasing, equal and increasing inputs (strictly increasing, so equal values do not chain)")

	rng := rand.New(rand.NewSource(364))
	bad := 0
	firstBad := "[]"
	for round := 0; round < 2000; round++ {
		nums := make([]int, rng.Intn(15))
		for i := range nums {
			nums[i] = rng.Intn(17) - 8
		}
		found := LongestIncreasingSubsequenceItems(nums)
		expected := LongestIncreasingSubsequenceQuadratic(nums)
		if len(found) != expected || len(found) != LongestIncreasingSubsequence(nums) ||
			!strictlyIncreasing(found) || !isSubsequence(found, nums) {
			if bad == 0 {
				firstBad = fmt.Sprint(nums)
			}
			bad++
		}
	}
	check(9, bad == 0, "2000 seeded random arrays: the subsequence is strictly increasing, really occurs in the "+
		"array, and has the optimal length from the O(n^2) oracle | Bad: "+firstBad)

	big := make([]int, 200_000)
	for i := range big {
		big[i] = int((int64(i) * 7919) % 100_003)
	}
	items = LongestIncreasingSubsequenceItems(big)
	check(10, len(items) == LongestIncreasingSubsequence(big) && strictlyIncreasing(items) &&
		isSubsequence(items, big), fmt.Sprintf("200000 elements in O(n log n) | Length %d", len(items)))

	// Extreme values must order correctly (no subtraction-based comparison that could overflow).
	extremes := []int{math.MaxInt32, math.MinInt32, 0, math.MaxInt32, math.MinInt32}
	check(11, LongestIncreasingSubsequence(extremes) == 3 &&
		slices.Equal(LongestIncreasingSubsequenceItems(extremes), []int{math.MinInt32, 0, math.MaxInt32}),
		fmt.Sprintf("extreme int values compare correctly | Got: %v", LongestIncreasingSubsequenceItems(extremes)))

	if failures > 0 {
		os.Exit(1)
	}
}
