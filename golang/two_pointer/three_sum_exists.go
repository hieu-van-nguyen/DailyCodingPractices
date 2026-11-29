//go:build ignore

// This problem was asked by Microsoft.
//
// Given an array of numbers and a number k, determine if there are three
// entries in the array which add up to the specified number k.
//
// For example, given [20, 303, 3, 4, 25] and k = 49, return true as 20 + 4 +
// 25 = 49

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"strconv"
	"strings"
)

// FindThreeSum sorts a copy, fixes the first entry, and looks for the other two with the classic two-pointer
// sweep over the rest: if the pair is too small move the left pointer up, if too large move the right pointer
// down. That is O(n) per first entry, O(n^2) overall, rather than the O(n^3) of trying every triple. The three
// entries must be at three different POSITIONS (a value that occurs once cannot be used twice). Sums are
// computed in int64, so int32-range inputs never overflow.
//
// Returns a triple {a, b, c} of values with a <= b <= c adding to k, or nil. The input is not modified.
//
// Time Complexity: O(n^2)
// Space Complexity: O(n) for the sorted copy
func FindThreeSum(numbers []int, k int64) []int {
	ordered := slices.Clone(numbers)
	slices.Sort(ordered)
	n := len(ordered)
	for first := 0; first < n-2; first++ {
		if first > 0 && ordered[first] == ordered[first-1] {
			continue
		}
		low := first + 1
		high := n - 1
		for low < high {
			total := int64(ordered[first]) + int64(ordered[low]) + int64(ordered[high])
			if total == k {
				return []int{ordered[first], ordered[low], ordered[high]}
			}
			if total < k {
				low++
			} else {
				high--
			}
		}
	}
	return nil
}

// FindThreeSumFloat is the same algorithm for floating-point numbers (the Python version also accepts floats).
// Floats compare exactly, so use integers where exactness matters (sums such as 0.1 + 0.2 are not exact).
func FindThreeSumFloat(numbers []float64, k float64) []float64 {
	ordered := slices.Clone(numbers)
	slices.Sort(ordered)
	n := len(ordered)
	for first := 0; first < n-2; first++ {
		if first > 0 && ordered[first] == ordered[first-1] {
			continue
		}
		low := first + 1
		high := n - 1
		for low < high {
			total := ordered[first] + ordered[low] + ordered[high]
			if total == k {
				return []float64{ordered[first], ordered[low], ordered[high]}
			}
			if total < k {
				low++
			} else {
				high--
			}
		}
	}
	return nil
}

// HasThreeSum is the yes/no answer the prompt asks for.
func HasThreeSum(numbers []int, k int64) bool {
	return FindThreeSum(numbers, k) != nil
}

// HasThreeSumFloat is the yes/no answer for floating-point input.
func HasThreeSumFloat(numbers []float64, k float64) bool {
	return FindThreeSumFloat(numbers, k) != nil
}

// HasThreeSumBruteForce is an independent oracle: every choice of three positions.
func HasThreeSumBruteForce(numbers []int, k int64) bool {
	n := len(numbers)
	for i := 0; i < n; i++ {
		for j := i + 1; j < n; j++ {
			for l := j + 1; l < n; l++ {
				if int64(numbers[i])+int64(numbers[j])+int64(numbers[l]) == k {
					return true
				}
			}
		}
	}
	return false
}

// HasThreeSumBruteForceFloat is the floating-point brute-force oracle.
func HasThreeSumBruteForceFloat(numbers []float64, k float64) bool {
	n := len(numbers)
	for i := 0; i < n; i++ {
		for j := i + 1; j < n; j++ {
			for l := j + 1; l < n; l++ {
				if numbers[i]+numbers[j]+numbers[l] == k {
					return true
				}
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

// showInts formats like Java's Arrays.toString.
func showInts(a []int) string {
	parts := make([]string, len(a))
	for i, v := range a {
		parts[i] = strconv.Itoa(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

// showFloats formats like Java's Arrays.toString(double[]) for these values (always one decimal).
func showFloats(a []float64) string {
	parts := make([]string, len(a))
	for i, v := range a {
		parts[i] = strconv.FormatFloat(v, 'f', 1, 64)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func count(array []int, value int) int {
	count := 0
	for _, v := range array {
		if v == value {
			count++
		}
	}
	return count
}

func main() {
	result := FindThreeSum([]int{20, 303, 3, 4, 25}, 49)
	got0 := "None"
	if result != nil {
		got0 = showInts(result)
	}
	check(1, slices.Equal(result, []int{4, 20, 25}), "prompt example: 20 + 4 + 25 | Got: "+got0)

	numberLists := [][]int{{20, 303, 3, 4, 25}, {}, {1, 2}, {1, 2, 3}, {5}, {5, 5}, {5, 5, 5}, {-5, 1, 4, 10},
		{-1, -2, -3}, {0, 0, 0}, {1, 1, 2}}
	ks := []int64{50, 0, 3, 6, 15, 15, 15, 0, -6, 0, 5}
	expecteds := []bool{false, false, false, true, false, false, true, true, true, true, false}
	// notes: one entry cannot be used three times, nor can two entries be used three times
	testNumber := 1
	for i := range numberLists {
		testNumber++
		got := HasThreeSum(numberLists[i], ks[i])
		check(testNumber, got == expecteds[i] && got == HasThreeSumBruteForce(numberLists[i], ks[i]),
			fmt.Sprintf("numbers=%s, k=%d | Expected: %v, Got: %v", showInts(numberLists[i]), ks[i], expecteds[i], got))
	}

	testNumber++
	floats := []float64{1.5, 2.5, 3.0}
	floatGot := HasThreeSumFloat(floats, 7.0)
	check(testNumber, floatGot && floatGot == HasThreeSumBruteForceFloat(floats, 7.0),
		fmt.Sprintf("numbers=%s, k=7.0 | Expected: true, Got: %v", showFloats(floats), floatGot))

	testNumber++
	original := []int{20, 303, 3, 4, 25}
	HasThreeSum(original, 49)
	check(testNumber, slices.Equal(original, []int{20, 303, 3, 4, 25}), "the input array is not reordered")

	testNumber++
	rng := rand.New(rand.NewSource(146))
	var bad []string
	yes := 0
	no := 0
	for round := 0; round < 3000; round++ {
		numbers := make([]int, rng.Intn(10))
		for i := range numbers {
			numbers[i] = rng.Intn(21) - 10
		}
		k := rng.Intn(41) - 20
		found := FindThreeSum(numbers, int64(k))
		expected := HasThreeSumBruteForce(numbers, int64(k))
		if expected {
			yes++
		} else {
			no++
		}
		valid := found == nil
		if !valid {
			valid = int64(found[0])+int64(found[1])+int64(found[2]) == int64(k)
			for _, v := range found {
				valid = valid && count(numbers, v) >= count(found, v)
			}
		}
		if (found != nil) != expected || !valid {
			bad = append(bad, fmt.Sprintf("%s, %d", showInts(numbers), k))
		}
	}
	ok := len(bad) == 0 && yes > 300 && no > 300
	check(testNumber, ok, fmt.Sprintf("3000 seeded random cases match the three-loop oracle, and a returned triple really is made of distinct positions (%d yes, %d no) | Bad: [%s]",
		yes, no, strings.Join(bad[:min(2, len(bad))], ", ")))

	testNumber++
	maxes := []int{math.MaxInt32, math.MaxInt32, math.MaxInt32}
	check(testNumber, !HasThreeSum(maxes, -3) && HasThreeSum(maxes, 3*int64(math.MaxInt32)),
		"extreme values: sums are computed in int64, so int32-range values give neither false positives nor negatives")

	if failures > 0 {
		os.Exit(1)
	}
}
