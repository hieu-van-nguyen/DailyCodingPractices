//go:build ignore

// This problem was asked by Amazon.
//
// Given a pivot x, and a list lst, partition the list into three parts.
//
// The first part contains all elements in lst that are less than x
// The second part contains all elements in lst that are equal to x
// The third part contains all elements in lst that are larger than x
// Ordering within a part can be arbitrary.
//
// For example, given x = 10 and lst = [9, 12, 3, 5, 14, 10, 10], one
// partition may be [9, 3, 5, 10, 10, 12, 14]
//
// (This is the same three-way partition as `SortColors`, generalized
// from the fixed values 0/1/2 to an arbitrary pivot.)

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

// PartitionAround is a Dutch national flag with three pointers: lo is the end of the "less than x" region, hi is
// the start of the "greater than x" region, and i scans the unclassified middle. A smaller element is swapped
// into the low region, a larger one into the high region (and NOT advanced past, since the swapped-in element is
// still unclassified), and an equal one is left in place.
//
// Mutates lst in place and returns it.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func PartitionAround(lst []int, x int) []int {
	lo := 0
	i := 0
	hi := len(lst) - 1
	for i <= hi {
		if lst[i] < x {
			lst[lo], lst[i] = lst[i], lst[lo]
			lo++
			i++
		} else if lst[i] > x {
			lst[i], lst[hi] = lst[hi], lst[i]
			hi--
		} else {
			i++
		}
	}
	return lst
}

// IsValidPartition is an independent check: same multiset, and the three regions are in order.
func IsValidPartition(result, original []int, x int) bool {
	sortedResult := slices.Clone(result)
	sortedOriginal := slices.Clone(original)
	slices.Sort(sortedResult)
	slices.Sort(sortedOriginal)
	if !slices.Equal(sortedResult, sortedOriginal) {
		return false
	}
	stage := 0 // 0: expecting < x, 1: expecting == x, 2: expecting > x
	for _, value := range result {
		kind := 2
		if value < x {
			kind = 0
		} else if value == x {
			kind = 1
		}
		if kind < stage {
			return false
		}
		stage = kind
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

// showInts formats like Java's Arrays.toString.
func showInts(a []int) string {
	parts := make([]string, len(a))
	for i, v := range a {
		parts[i] = strconv.Itoa(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	pivots := []int{10, 5, 5, 5, 5, 0, 4, 7}
	lists := [][]int{
		{9, 12, 3, 5, 14, 10, 10},
		{},
		{5, 5, 5},
		{1, 2, 3},               // nothing equal or larger
		{9, 8, 7},               // nothing smaller or equal
		{3, -1, 0, 2, -5, 0, 1}, // negatives and zero pivot
		{4, 9, 1, 4, 9, 1, 4},
		{7},
	}

	number := 0
	for i := range lists {
		number++
		lst := lists[i]
		original := slices.Clone(lst)
		result := PartitionAround(lst, pivots[i])
		sameSlice := len(result) == len(lst) && (len(lst) == 0 || &result[0] == &lst[0])
		ok := sameSlice && IsValidPartition(result, original, pivots[i])
		check(number, ok, fmt.Sprintf("x=%d, lst=%s | Got: %s", pivots[i], showInts(original), showInts(result)))
	}

	// Extra (Java): random arrays, including extreme values.
	number++
	rng := rand.New(rand.NewSource(19))
	bad := 0
	for round := 0; round < 1000; round++ {
		lst := make([]int, rng.Intn(20))
		for i := range lst {
			lst[i] = rng.Intn(9) - 4
		}
		x := rng.Intn(9) - 4
		original := slices.Clone(lst)
		if !IsValidPartition(PartitionAround(lst, x), original, x) {
			bad++
		}
	}
	extremes := []int{math.MaxInt32, math.MinInt32, 0, math.MaxInt32, math.MinInt32}
	extremesOriginal := slices.Clone(extremes)
	extremesOk := IsValidPartition(PartitionAround(extremes, 0), extremesOriginal, 0)
	check(number, bad == 0 && extremesOk, fmt.Sprintf("1000 seeded random arrays and extreme int values partition "+
		"correctly | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
