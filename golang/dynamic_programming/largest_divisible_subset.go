//go:build ignore

// This problem was asked by Google.
//
// Given a set of distinct positive integers, find the largest subset such
// that every pair of elements in the subset (i, j) satisfies either
// i % j = 0 or j % i = 0.
//
// For example, given the set [3, 5, 10, 20, 21], you should return
// [5, 10, 20]. Given [1, 3, 6, 24], return [1, 3, 6, 24]

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// LargestDivisibleSubset sorts ascending. If a < b < c with a | b and b | c then a | c, so divisibility is
// transitive along a sorted chain, and it is enough to check each new element only against the last one
// chosen. That makes this a longest-chain DP: size[i] = longest valid subset ending with ordered[i] =
// 1 + max(size[j]) over j < i with ordered[i] % ordered[j] == 0, with parent links to rebuild the subset.
//
// Returns the subset in ascending order; if several subsets are tied for largest, one of them is
// returned. An empty input gives an empty slice. Elements must be distinct positive integers
// (an error is returned if any element is not positive). The input slice is not modified.
//
// Time Complexity: O(n^2)
// Space Complexity: O(n)
func LargestDivisibleSubset(nums []int) ([]int, error) {
	for _, x := range nums {
		if x <= 0 {
			return nil, errors.New("all elements must be positive integers")
		}
	}

	ordered := slices.Clone(nums)
	slices.Sort(ordered)
	n := len(ordered)
	if n == 0 {
		return []int{}, nil
	}

	size := make([]int, n)
	parent := make([]int, n)
	for i := range size {
		size[i] = 1
		parent[i] = -1
	}
	for i := 0; i < n; i++ {
		for j := 0; j < i; j++ {
			if ordered[i]%ordered[j] == 0 && size[j]+1 > size[i] {
				size[i] = size[j] + 1
				parent[i] = j
			}
		}
	}

	end := 0
	for i := 1; i < n; i++ {
		if size[i] > size[end] {
			end = i
		}
	}
	subset := []int{}
	for end != -1 {
		subset = append(subset, ordered[end])
		end = parent[end]
	}
	slices.Reverse(subset)
	return subset, nil
}

// LargestDivisibleSubsetSizeBruteForce is an independent oracle: size of the largest subset (by bitmask) whose
// pairs all divide one another.
func LargestDivisibleSubsetSizeBruteForce(nums []int) int {
	n := len(nums)
	best := 0
	for mask := 0; mask < (1 << n); mask++ {
		chosen := []int{}
		for i := 0; i < n; i++ {
			if mask>>i&1 == 1 {
				chosen = append(chosen, nums[i])
			}
		}
		if pairwiseDivisible(chosen) {
			best = max(best, len(chosen))
		}
	}
	return best
}

func pairwiseDivisible(values []int) bool {
	for i := 0; i < len(values); i++ {
		for j := i + 1; j < len(values); j++ {
			a := values[i]
			b := values[j]
			if a%b != 0 && b%a != 0 {
				return false
			}
		}
	}
	return true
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

func valid(subset, nums []int) bool {
	source := map[int]struct{}{}
	for _, x := range nums {
		source[x] = struct{}{}
	}
	distinct := map[int]struct{}{}
	for _, x := range subset {
		if _, ok := source[x]; !ok {
			return false
		}
		distinct[x] = struct{}{}
	}
	return len(distinct) == len(subset) && pairwiseDivisible(subset)
}

func main() {
	result, _ := LargestDivisibleSubset([]int{3, 5, 10, 20, 21})
	check(1, slices.Equal(result, []int{5, 10, 20}), fmt.Sprintf("prompt example | Expected: [5, 10, 20], Got: %v", result))

	result, _ = LargestDivisibleSubset([]int{1, 3, 6, 24})
	check(2, slices.Equal(result, []int{1, 3, 6, 24}), fmt.Sprintf("prompt example, every element | Expected: [1, 3, 6, 24], Got: %v", result))

	result, _ = LargestDivisibleSubset([]int{})
	check(3, len(result) == 0, "empty input")
	result, _ = LargestDivisibleSubset([]int{7})
	check(4, slices.Equal(result, []int{7}), "single element")

	result, _ = LargestDivisibleSubset([]int{24, 6, 1, 3})
	check(5, slices.Equal(result, []int{1, 3, 6, 24}), fmt.Sprintf("unsorted input | Got: %v", result))

	result, _ = LargestDivisibleSubset([]int{4, 6, 9, 14})
	check(6, len(result) == 1 && slices.Contains([]int{4, 6, 9, 14}, result[0]),
		fmt.Sprintf("no pair divides: any single element | Got: %v", result))

	result, _ = LargestDivisibleSubset([]int{2, 3, 4, 8, 9, 27})
	check(7, (slices.Equal(result, []int{2, 4, 8}) || slices.Equal(result, []int{3, 9, 27})) && len(result) == 3,
		fmt.Sprintf("two tied chains: one of them | Got: %v", result))

	if _, err := LargestDivisibleSubset([]int{0, 2}); err == nil {
		check(8, false, "zero | Expected: error, Got: no error")
	} else {
		check(8, true, "non-positive element returns an error")
	}

	rng := rand.New(rand.NewSource(24))
	bad := []string{}
	for round := 0; round < 300; round++ {
		pool := []int{}
		for v := 1; v <= 30; v++ {
			pool = append(pool, v)
		}
		rng.Shuffle(len(pool), func(i, j int) { pool[i], pool[j] = pool[j], pool[i] })
		nums := make([]int, rng.Intn(10))
		for i := range nums {
			nums[i] = pool[i]
		}
		subset, _ := LargestDivisibleSubset(nums)
		if !valid(subset, nums) || len(subset) != LargestDivisibleSubsetSizeBruteForce(nums) {
			bad = append(bad, fmt.Sprintf("%v -> %v", nums, subset))
		}
	}
	check(9, len(bad) == 0, fmt.Sprintf("300 seeded random sets: valid subset of the maximum size | Bad: %v",
		bad[:min(2, len(bad))]))

	unchanged := []int{24, 6, 1, 3}
	_, _ = LargestDivisibleSubset(unchanged)
	check(10, slices.Equal(unchanged, []int{24, 6, 1, 3}), "the input slice is not modified")

	if failures > 0 {
		os.Exit(1)
	}
}
