//go:build ignore

// This problem was asked by Apple.
//
// A fixed point in an array is an element whose value is equal to its index.
//
// Given a sorted array of distinct elements, return a fixed point, if one
// exists. Otherwise, return False.
//
// For example, given [-6, 0, 2, 40], you should return 2. Given [1, 5, 7, 8],
// you should return False
//
// This problem was asked by Amazon.
//
// Given a sorted array arr of distinct integers, return the lowest index i for which arr[i] == i. Return nil if there is no such index.
//
// For example, given the array [-5, -3, 2, 3], return 2 since arr[2] == 2. Even though arr[3] == 3, we return 2 since it's the lowest index.
//
// (In Go, "False" in the first prompt is returned as ok=false by FindFixedPoint, the same as the second prompt.)

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
)

// FindFixedPoint does a binary search on a[i] - i. For a sorted array of DISTINCT INTEGERS the neighbours differ
// by at least 1, so a[i+1] - (i+1) >= a[i] - i: the difference never decreases. A fixed point is where it
// equals 0, so:
//   - a[mid] - mid < 0 (a[mid] < mid): every fixed point is to the right;
//   - a[mid] - mid > 0: every fixed point is to the left;
//   - equal: found.
//
// Since the difference is non-decreasing the zeros, if any, form one contiguous run (e.g. [0, 1, 2] is all
// fixed points); any one of them is a valid answer, and this returns whichever the search hits first.
//
// Returns the fixed point's value (which equals its index) and ok=true, or ok=false where the prompt says False.
// A fixed point at index 0 is returned as (0, true), so callers must check ok, not the value's truthiness.
//
// Time Complexity: O(log n)
// Space Complexity: O(1)
func FindFixedPoint(sortedDistinct []int) (int, bool) {
	low := 0
	high := len(sortedDistinct) - 1
	for low <= high {
		mid := low + (high-low)/2
		value := sortedDistinct[mid]
		if value == mid {
			return mid, true
		}
		if value < mid {
			low = mid + 1
		} else {
			high = mid - 1
		}
	}
	return 0, false
}

// FindFixedPointsLinear is an independent oracle: every index whose value equals it.
func FindFixedPointsLinear(values []int) []int {
	result := []int{}
	for i, v := range values {
		if v == i {
			result = append(result, i)
		}
	}
	return result
}

// FindLowestFixedPoint uses the same monotone difference a[i] - i, but now searches for the LOWEST index where it
// is 0. Because the difference never decreases, the first index with a[i] - i >= 0 is the only candidate: if its
// difference is 0 it is the lowest fixed point, and if it is above 0 then every later index is above 0 too, so
// there is none. A leftmost binary search finds that index.
//
// Returns the index (which equals the value there) and ok=true, or ok=false. Index 0 is a valid answer, so check ok.
//
// Time Complexity: O(log n)
// Space Complexity: O(1)
func FindLowestFixedPoint(sortedDistinct []int) (int, bool) {
	low := 0
	high := len(sortedDistinct)
	for low < high {
		mid := low + (high-low)/2
		if int64(sortedDistinct[mid])-int64(mid) >= 0 {
			high = mid
		} else {
			low = mid + 1
		}
	}
	if low < len(sortedDistinct) && sortedDistinct[low] == low {
		return low, true
	}
	return 0, false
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

// sortedSample returns a sorted distinct random sample of the given size from [from, to), like Python's
// sorted(rng.sample(range)).
func sortedSample(rng *rand.Rand, from, to, size int) []int {
	pool := []int{}
	for v := from; v < to; v++ {
		pool = append(pool, v)
	}
	rng.Shuffle(len(pool), func(i, j int) { pool[i], pool[j] = pool[j], pool[i] })
	sample := make([]int, size)
	copy(sample, pool[:size])
	slices.Sort(sample)
	return sample
}

// show formats an (int, ok) result the way Java printed an Integer (null when absent).
func show(v int, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprint(v)
}

func main() {
	result, ok := FindFixedPoint([]int{-6, 0, 2, 40})
	check(1, ok && result == 2, "prompt example | Expected: 2, Got: "+show(result, ok))

	result, ok = FindFixedPoint([]int{1, 5, 7, 8})
	check(2, !ok, "prompt example with no fixed point (ok=false stands for False) | Expected: null, Got: "+show(result, ok))

	result, ok = FindFixedPoint([]int{0, 5})
	check(3, ok && result == 0, "a fixed point at index 0 is the integer 0, not absent | Got: "+show(result, ok))

	result, ok = FindFixedPoint([]int{})
	check(4, !ok, "empty array | Got: "+show(result, ok))

	result, ok = FindFixedPoint([]int{-3, -1, 2, 7})
	check(5, ok && result == 2, "negatives before the fixed point | Got: "+show(result, ok))

	result, ok = FindFixedPoint([]int{-5, -4, -3, 3})
	check(6, ok && result == 3, "fixed point at the last index | Got: "+show(result, ok))

	result, ok = FindFixedPoint([]int{0, 1, 2, 3})
	check(7, ok && result >= 0 && result <= 3, "every element is a fixed point; any one will do | Got: "+show(result, ok))

	_, ok5 := FindFixedPoint([]int{5})
	single0, ok0 := FindFixedPoint([]int{0})
	check(8, !ok5 && ok0 && single0 == 0, "single elements")
	_, okA := FindFixedPoint([]int{2, 3, 4})
	_, okB := FindFixedPoint([]int{-3, -2, -1})
	check(9, !okA && !okB, "all values above or all below their index")

	rng := rand.New(rand.NewSource(99))
	bad := 0
	found := 0
	missing := 0
	for round := 0; round < 3000; round++ {
		size := rng.Intn(10)
		values := sortedSample(rng, -8, 14, size)
		r, rok := FindFixedPoint(values)
		expected := FindFixedPointsLinear(values)
		var wrong bool
		if len(expected) > 0 {
			found++
			wrong = !rok || !slices.Contains(expected, r)
		} else {
			missing++
			wrong = rok
		}
		if wrong {
			bad++
		}
	}
	check(10, bad == 0 && found > 300 && missing > 300, fmt.Sprintf("3000 seeded random sorted distinct arrays: finds a true "+
		"fixed point exactly when one exists (%d with, %d without) | Bad: %d", found, missing, bad))

	million := 1_000_000
	below := make([]int, million)
	identity := make([]int, million)
	for i := 0; i < million; i++ {
		below[i] = i - million
		identity[i] = i
	}
	_, okBelow := FindFixedPoint(below)
	fromIdentity, okIdentity := FindFixedPoint(identity)
	check(11, !okBelow && okIdentity && fromIdentity >= 0 && fromIdentity < million, "a million elements")

	// --- second prompt: the LOWEST fixed point, absent when none ---
	result, ok = FindLowestFixedPoint([]int{-5, -3, 2, 3})
	check(12, ok && result == 2, "second prompt: [-5, -3, 2, 3] has fixed points 2 and 3; the lowest "+
		"is 2 | Got: "+show(result, ok))

	zeroFirst, okZero := FindLowestFixedPoint([]int{0, 5})
	run, okRun := FindLowestFixedPoint([]int{0, 1, 2, 3})
	last, okLast := FindLowestFixedPoint([]int{-2, -1, 0, 3})
	_, okEmpty := FindLowestFixedPoint([]int{})
	_, okNone := FindLowestFixedPoint([]int{1, 5, 7})
	_, okNeg := FindLowestFixedPoint([]int{-3, -2, -1})
	allOk := !okEmpty && !okNone && okZero && zeroFirst == 0 && okRun && run == 0 && okLast && last == 3 && !okNeg
	check(13, allOk, "empty, none, index 0 (returned as 0, not absent), a run of fixed points (the first one) and the "+
		"last index")

	bad = 0
	for round := 0; round < 3000; round++ {
		values := sortedSample(rng, -8, 14, rng.Intn(10))
		expected := FindFixedPointsLinear(values)
		lowest, lok := FindLowestFixedPoint(values)
		if len(expected) == 0 {
			if lok {
				bad++
			}
		} else if !lok || lowest != expected[0] {
			bad++
		}
	}
	check(14, bad == 0, fmt.Sprintf("3000 seeded random sorted distinct arrays: the lowest fixed point equals the first hit "+
		"of a linear scan | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
