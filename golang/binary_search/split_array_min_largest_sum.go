//go:build ignore

// This problem was asked by Etsy.
//
// Given an array of numbers N and an integer k, your task is to split N into
// k partitions such that the maximum sum of any partition is minimized.
// Return this sum.
//
// For example, given N = [5, 1, 2, 7, 3, 4] and k = 3, you should return 8,
// since the optimal partition is [5, 1, 2], [7], [3, 4]

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"strings"
)

// errBadK is returned when k is outside 1..len(nums).
var errBadK = errors.New("k must be between 1 and the length of the array")

// errNegative is returned when a number is negative.
var errNegative = errors.New("numbers must be non-negative")

// MinLargestPartitionSum does a binary search on the answer. The partitions are contiguous pieces of the array
// in order (as in the prompt's example) and every piece is non-empty. For a candidate limit L, a greedy scan can
// tell whether the array fits into at most k pieces each summing to at most L: start a new piece only when the
// next number would push the current one past L. Feasibility only improves as L grows, so binary search the
// smallest feasible L between max(nums) (a piece must hold the biggest number) and sum(nums) (one piece holds
// everything). Using exactly k pieces is always possible whenever at most k are needed and k <= len(nums),
// because a piece can be split without raising the maximum.
//
// Numbers must be non-negative integers; k must satisfy 1 <= k <= len(nums). Otherwise an error is returned.
// Sums are computed as int64.
//
// Time Complexity: O(n log(sum))
// Space Complexity: O(1)
func MinLargestPartitionSum(nums []int, k int) (int64, error) {
	if k < 1 || k > len(nums) {
		return 0, errBadK
	}
	for _, x := range nums {
		if x < 0 {
			return 0, errNegative
		}
	}

	var low int64
	var high int64
	for _, x := range nums {
		low = max(low, int64(x))
		high += int64(x)
	}
	for low < high {
		mid := low + (high-low)/2
		if piecesNeeded(nums, mid) <= k {
			high = mid
		} else {
			low = mid + 1
		}
	}
	return low, nil
}

func piecesNeeded(nums []int, limit int64) int {
	pieces := 1
	var current int64
	for _, x := range nums {
		if current+int64(x) > limit {
			pieces++
			current = int64(x)
		} else {
			current += int64(x)
		}
	}
	return pieces
}

// MinLargestPartitionSumDp is an independent oracle: best[j][i] = smallest possible maximum when the first i
// numbers form j pieces.
func MinLargestPartitionSumDp(nums []int, k int) int64 {
	n := len(nums)
	prefix := make([]int64, n+1)
	for i := 0; i < n; i++ {
		prefix[i+1] = prefix[i] + int64(nums[i])
	}

	infinity := int64(math.MaxInt64)
	best := make([][]int64, k+1)
	for j := range best {
		best[j] = make([]int64, n+1)
		for i := range best[j] {
			best[j][i] = infinity
		}
	}
	best[0][0] = 0
	for j := 1; j <= k; j++ {
		for i := j; i <= n; i++ {
			for cut := j - 1; cut < i; cut++ {
				if best[j-1][cut] == infinity {
					continue
				}
				best[j][i] = min(best[j][i], max(best[j-1][cut], prefix[i]-prefix[cut]))
			}
		}
	}
	return best[k][n]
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

// listString formats a slice like Java's Arrays.toString ("[1, 2]").
func listString(values []int) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	inputs := [][]int{
		{5, 1, 2, 7, 3, 4},
		{7, 2, 5, 10, 8},
		{1, 2, 3, 4, 5}, // k = 1: one piece, the total
		{1, 2, 3, 4, 5}, // k = 5: one number per piece, the maximum
		{1},
		{0, 0, 0},
		{10, 10, 10, 10},
		{1, 4, 4},
		{2, 3, 1, 2, 4, 3},
	}
	ks := []int{3, 2, 1, 5, 1, 2, 2, 3, 3}
	expecteds := []int64{8, 18, 15, 5, 1, 0, 20, 4, 6}

	number := 0
	for i := range inputs {
		number++
		result, _ := MinLargestPartitionSum(inputs[i], ks[i])
		check(number, result == expecteds[i], fmt.Sprintf("N=%s, k=%d | Expected: %d, Got: %d",
			listString(inputs[i]), ks[i], expecteds[i], result))
	}

	number++
	rng := rand.New(rand.NewSource(63))
	bad := []string{}
	for round := 0; round < 400; round++ {
		nums := make([]int, 1+rng.Intn(9))
		for i := range nums {
			nums[i] = rng.Intn(16)
		}
		k := 1 + rng.Intn(len(nums))
		got, _ := MinLargestPartitionSum(nums, k)
		if got != MinLargestPartitionSumDp(nums, k) {
			bad = append(bad, fmt.Sprintf("%s, k=%d", listString(nums), k))
		}
	}
	check(number, len(bad) == 0, "400 seeded random cases match the O(n^2 k) DP | Bad: ["+strings.Join(bad, ", ")+"]")

	badNums := [][]int{{1, 2}, {1, 2}, {1, -2, 3}}
	badKs := []int{0, 3, 2}
	for i := range badNums {
		number++
		_, err := MinLargestPartitionSum(badNums[i], badKs[i])
		check(number, err != nil, fmt.Sprintf("N=%s, k=%d returns an error", listString(badNums[i]), badKs[i]))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
