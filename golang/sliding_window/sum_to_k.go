//go:build ignore

// This problem was asked by Lyft.
//
// Given a list of integers and a number K, return which contiguous elements of
// the list sum to K.
//
// For example, if the list is [1, 2, 3, 4, 5] and K is 9, then it should return
// [2, 3, 4], since 2 + 3 + 4 = 9

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// FindContiguousSum uses prefix sums with a hash map. Let prefix[i] be the sum of the first i elements. The
// slice arr[a:b] sums to k exactly when prefix[b] - prefix[a] = k, i.e. when the prefix sum k smaller than the
// current one was seen earlier. Scan once, remembering the FIRST position where each prefix sum occurred,
// and at each element look up (current prefix - k). Unlike a shrinking sliding window, this stays correct
// when the list contains negative numbers or zeros, where "the sum is too big, so move the left edge" is
// not a valid argument.
//
// Returns the slice (a new slice) that ends earliest, and among slices ending at the same place the longest
// one; nil if no non-empty contiguous run sums to k. Prefix sums are kept in an int64, so they cannot
// overflow for slices of up to about 2^31 int32 values.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func FindContiguousSum(arr []int, k int64) []int {
	firstSeen := map[int64]int{0: 0}
	var total int64
	for end := 1; end <= len(arr); end++ {
		total += int64(arr[end-1])
		if start, ok := firstSeen[total-k]; ok {
			return slices.Clone(arr[start:end])
		}
		if _, ok := firstSeen[total]; !ok {
			firstSeen[total] = end
		}
	}
	return nil
}

// FindContiguousSumByBruteForce is an independent oracle: whether any non-empty slice sums to k.
func FindContiguousSumByBruteForce(arr []int, k int64) bool {
	for a := 0; a < len(arr); a++ {
		var sum int64
		for b := a; b < len(arr); b++ {
			sum += int64(arr[b])
			if sum == k {
				return true
			}
		}
	}
	return false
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

func sum(values []int) int64 {
	var total int64
	for _, v := range values {
		total += int64(v)
	}
	return total
}

// javaInts formats like Java's Arrays.toString: [1, 2, 3], or null for a nil slice.
func javaInts(values []int) string {
	if values == nil {
		return "null"
	}
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	lists := [][]int{
		{1, 2, 3, 4, 5},      // prompt example
		{10, 2, -2, -20, 10}, // negatives: this slice ends before [-20, 10] does
		{1, 4, 20, 3, 10, 5},
		{1, 2, 3},
		{5},
		{},
		{0, 0},     // zeros: earliest-ending slice
		{3, -3, 4}, // the longest slice ending at the same place
		{-1, -2, -3},
		{1, -1, 1, -1},
	}
	ks := []int64{9, -10, 33, 10, 5, 0, 0, 4, -5, 0}
	expecteds := [][]int{
		{2, 3, 4}, {10, 2, -2, -20}, {20, 3, 10}, nil, {5}, nil, {0}, {3, -3, 4}, {-2, -3}, {1, -1},
	}
	number := 0
	for i := range lists {
		number++
		result := FindContiguousSum(lists[i], ks[i])
		valid := result == nil || (sum(result) == ks[i] && len(result) > 0)
		check(number, (result == nil) == (expecteds[i] == nil) && slices.Equal(result, expecteds[i]) && valid,
			fmt.Sprintf("list=%s, K=%d | Expected: %s, Got: %s", javaInts(lists[i]), ks[i], javaInts(expecteds[i]),
				javaInts(result)))
	}

	number++
	rng := rand.New(rand.NewSource(513))
	var bad []string
	found := 0
	for round := 0; round < 3000; round++ {
		arr := make([]int, rng.Intn(13))
		for i := range arr {
			arr[i] = rng.Intn(13) - 6
		}
		k := int64(rng.Intn(25) - 12)
		result := FindContiguousSum(arr, k)
		exists := FindContiguousSumByBruteForce(arr, k)
		if result != nil {
			found++
		}
		contiguous := result == nil
		if result != nil {
			for a := 0; a+len(result) <= len(arr) && !contiguous; a++ {
				contiguous = slices.Equal(arr[a:a+len(result)], result)
			}
		}
		if (result != nil) != exists ||
			(result != nil && (sum(result) != k || len(result) == 0 || !contiguous)) {
			bad = append(bad, fmt.Sprintf("%s K=%d", javaInts(arr), k))
		}
	}
	check(number, len(bad) == 0 && found > 300, fmt.Sprintf("3000 seeded random lists with negatives (%d"+
		" with an answer): found exactly when a slice sums to K, and the slice is real, contiguous and sums "+
		"to K | Bad: %v", found, bad[:min(2, len(bad))]))

	number++
	n := 200_000
	ascending := make([]int, n)
	for i := range ascending {
		ascending[i] = i + 1
	}
	result := FindContiguousSum(ascending, int64(n)*int64(n+1)/2)
	check(number, result != nil && len(result) == n, fmt.Sprintf("%d elements in one pass", n))

	if failures > 0 {
		os.Exit(1)
	}
}
