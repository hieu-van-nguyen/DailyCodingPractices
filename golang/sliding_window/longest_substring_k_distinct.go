//go:build ignore

// This problem was asked by Amazon.
//
// Given an integer k and a string s, find the length of the longest substring
// that contains at most k distinct characters.
//
// For example, given s = "abcba" and k = 2, the longest substring with k
// distinct characters is "bcb".
//
// This problem was asked by Google.
//
// A girl is walking along an apple orchard with a bag in each hand. She
// likes to pick apples from each tree as she goes along, but is meticulous
// about not putting different kinds of apples in the same bag.
//
// Given an input describing the types of apples she will pass on her path,
// in order, determine the length of the longest portion of her path that
// consists of just two types of apple trees.
//
// For example, given the input [2, 1, 2, 3, 3, 1, 3, 5], the longest
// portion will involve types 1 and 3, with a length of four.
//
// (The orchard is the same problem with k = 2 and a list of tree types
// instead of a string: the function only indexes and iterates, so any
// slice of comparable items works.)

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// LongestSubstringKDistinct is the classic variable-size sliding window: expand the right edge, and while
// the window holds more than k distinct items, shrink from the left until it is back within budget. Returns
// 0 when k is not positive or the input is empty. Works on any slice of comparable items (the orchard
// version); LongestSubstringKDistinctString treats each rune as an item.
//
// Time Complexity: O(n)
// Space Complexity: O(k) for the item-count window
func LongestSubstringKDistinct[T comparable](s []T, k int) int {
	if k <= 0 || len(s) == 0 {
		return 0
	}

	counts := make(map[T]int)
	left := 0
	best := 0

	for right := 0; right < len(s); right++ {
		counts[s[right]]++

		for len(counts) > k {
			leftItem := s[left]
			counts[leftItem]--
			if counts[leftItem] == 0 {
				delete(counts, leftItem)
			}
			left++
		}

		best = max(best, right-left+1)
	}

	return best
}

// LongestSubstringKDistinctString is the string version of the problem.
func LongestSubstringKDistinctString(s string, k int) int {
	return LongestSubstringKDistinct([]rune(s), k)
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

// javaInts formats like Java's List.toString: [1, 2, 3].
func javaInts(values []int) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	strs := []string{"abcba", "aa", "", "abc", "eceba", "aaaa"}
	ks := []int{2, 1, 2, 0, 2, 5}
	expecteds := []int{3, 2, 0, 0, 3, 4} // "bcb", "aa", -, -, "ece", k larger than distinct chars present

	number := 0
	for i := range strs {
		number++
		result := LongestSubstringKDistinctString(strs[i], ks[i])
		check(number, result == expecteds[i], fmt.Sprintf("s: \"%s\", k: %d | Expected: %d, Got: %d",
			strs[i], ks[i], expecteds[i], result))
	}

	orchards := [][]int{
		{2, 1, 2, 3, 3, 1, 3, 5}, // the prompt: trees 1 and 3
		{1, 2, 1},
		{0, 1, 2, 2},
		{1, 2, 3, 2, 2},
		{7},
		{},
	}
	orchardExpected := []int{4, 3, 3, 4, 1, 0}
	for i := range orchards {
		number++
		result := LongestSubstringKDistinct(orchards[i], 2)
		check(number, result == orchardExpected[i], fmt.Sprintf("orchard %s, k=2 | Expected: %d, Got: %d",
			javaInts(orchards[i]), orchardExpected[i], result))
	}

	rng := rand.New(rand.NewSource(81))
	var bad []string
	for round := 0; round < 500; round++ {
		var trees []int
		length := rng.Intn(13)
		for i := 0; i < length; i++ {
			trees = append(trees, rng.Intn(5))
		}
		k := 1 + rng.Intn(3)
		expected := 0
		for i := 0; i < len(trees); i++ {
			for j := i; j <= len(trees); j++ {
				distinct := make(map[int]struct{})
				for _, t := range trees[i:j] {
					distinct[t] = struct{}{}
				}
				if len(distinct) <= k {
					expected = max(expected, j-i)
				}
			}
		}
		if LongestSubstringKDistinct(trees, k) != expected {
			bad = append(bad, fmt.Sprintf("%s k=%d", javaInts(trees), k))
		}
	}
	number++
	check(number, len(bad) == 0, fmt.Sprintf("500 seeded random orchards match checking every window | Bad: %v",
		bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
