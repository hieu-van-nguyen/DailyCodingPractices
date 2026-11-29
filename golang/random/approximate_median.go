//go:build ignore

// This problem was asked by Dropbox.
//
// Create an algorithm to efficiently compute the approximate median of a list
// of numbers.
//
// More precisely, given an unordered list of N numbers, find an element whose
// rank is between N / 4 and 3 * N / 4, with a high level of certainty, in
// less than O(N) time.

package main

import (
	"cmp"
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"time"
)

// List is a random-access sequence: the only operations the algorithm needs (like java.util.List).
type List[T any] interface {
	Len() int
	Get(i int) T
}

// SliceList adapts a plain slice to List.
type SliceList[T any] []T

func (s SliceList[T]) Len() int    { return len(s) }
func (s SliceList[T]) Get(i int) T { return s[i] }

// SampleSize is how many random elements to sample so that the sample's median fails to land in the middle half
// of the data with probability at most failureProbability.
//
// A sample median has rank below N/4 only if at least half the samples (s/2 of s) come from the lowest N/4
// elements; each sample does so independently with probability 1/4. Hoeffding's inequality bounds that by
// exp(-2 s (1/4)^2) = exp(-s/8), and the same for the top side, so the total failure chance is at most
// 2 exp(-s/8). Solving for s gives s >= 8 ln(2 / failureProbability). The bound does not depend on N at
// all. The result is rounded up to an odd number so the sample has a single middle element.
//
// The probability must be strictly between 0 and 1 (NaN included), otherwise an error is returned.
func SampleSize(failureProbability float64) (int, error) {
	if !(failureProbability > 0 && failureProbability < 1) {
		return 0, errors.New("failureProbability must be strictly between 0 and 1")
	}
	size := int(math.Ceil(8 * math.Log(2/failureProbability)))
	if size%2 == 0 {
		return size + 1, nil
	}
	return size, nil
}

// ApproximateMedianDefault uses the default failure probability of one in a million and a fresh generator.
func ApproximateMedianDefault[T cmp.Ordered](numbers List[T]) (T, error) {
	return ApproximateMedianWith(numbers, 1e-6, rand.New(rand.NewSource(time.Now().UnixNano())))
}

// ApproximateMedian uses the default failure probability of one in a million, with a caller-supplied (e.g.
// seeded) generator.
func ApproximateMedian[T cmp.Ordered](numbers List[T], rng *rand.Rand) (T, error) {
	return ApproximateMedianWith(numbers, 1e-6, rng)
}

// ApproximateMedianWith picks a fixed number of elements uniformly at random, with replacement, and returns the
// median of that small sample. With the sample size from SampleSize the returned element's rank is between N/4
// and 3N/4 with probability at least 1 - failureProbability. For the default of one in a million that is 117
// samples: reading 117 elements and sorting them is O(1) in N, i.e. less than O(N), which an exact median
// (needing a pass over everything) cannot be.
//
// If the list is no longer than the sample would be, the exact (lower) median is returned instead (sampling
// would not save anything). The list is never modified. rng supplies the random positions (a seeded generator
// gives reproducible runs). The list must not be empty (error).
//
// Time Complexity: O(s log s) with s the sample size: independent of N
// Space Complexity: O(s)
func ApproximateMedianWith[T cmp.Ordered](numbers List[T], failureProbability float64, rng *rand.Rand) (T, error) {
	var zero T
	n := numbers.Len()
	if n == 0 {
		return zero, errors.New("cannot take the median of an empty list")
	}
	size, err := SampleSize(failureProbability)
	if err != nil {
		return zero, err
	}
	if n <= size {
		cp := make([]T, n)
		for i := 0; i < n; i++ {
			cp[i] = numbers.Get(i)
		}
		slices.Sort(cp)
		return cp[(n-1)/2], nil
	}
	sample := make([]T, 0, size)
	for i := 0; i < size; i++ {
		sample = append(sample, numbers.Get(rng.Intn(n)))
	}
	slices.Sort(sample)
	return sample[size/2], nil
}

// RankRange gives the positions (1-based, in sorted order) that value can occupy: from (count of smaller
// elements + 1) to (count of elements <= value), returned as {low, high}. With ties an element covers several
// ranks; it counts as "in the middle half" if any of them is.
func RankRange[T cmp.Ordered](numbers List[T], value T) [2]int {
	smaller := 0
	atMost := 0
	for i := 0; i < numbers.Len(); i++ {
		c := cmp.Compare(numbers.Get(i), value)
		if c < 0 {
			smaller++
		}
		if c <= 0 {
			atMost++
		}
	}
	return [2]int{smaller + 1, atMost}
}

// IsApproximateMedian is true if some rank of value lies in [N/4, 3N/4].
func IsApproximateMedian[T cmp.Ordered](numbers List[T], value T) bool {
	r := RankRange(numbers, value)
	n := numbers.Len()
	return float64(r[0]) <= 3*float64(n)/4.0 && float64(r[1]) >= float64(n)/4.0
}

// --- Test Suite ---

// CountingList wraps a list and counts how many elements are read through Get.
type CountingList struct {
	data  []int
	reads int
}

func (c *CountingList) Len() int { return len(c.data) }
func (c *CountingList) Get(i int) int {
	c.reads++
	return c.data[i]
}

func intRange(n int) []int {
	list := make([]int, n)
	for i := 0; i < n; i++ {
		list[i] = i
	}
	return list
}

var failures int

func check(number int, ok bool, description string) {
	status := "PASS"
	if !ok {
		status = "FAIL"
		failures++
	}
	fmt.Printf("Test %d: %s | %s\n", number, status, description)
}

// must1 drops the error of a call whose input is known to be valid.
func must1[T any](v T, _ error) T { return v }

func main() {
	ps := []float64{0.5, 0.1, 1e-3, 1e-6, 1e-12}
	var sizes []int
	sortedOdd := true
	for _, p := range ps {
		sizes = append(sizes, must1(SampleSize(p)))
	}
	for i := range sizes {
		sortedOdd = sortedOdd && sizes[i]%2 == 1 && (i == 0 || sizes[i-1] <= sizes[i])
	}
	check(1, sizes[3] == 117 && sortedOdd,
		fmt.Sprintf("the sample size grows slowly as the allowed failure shrinks (odd, 117 for one in a million) | Got: %v", sizes))

	check(2, must1(ApproximateMedianDefault(List[int](SliceList[int]{5}))) == 5 &&
		must1(ApproximateMedianDefault(List[int](SliceList[int]{3, 1, 2}))) == 2 &&
		must1(ApproximateMedianDefault(List[int](SliceList[int]{4, 1, 3, 2}))) == 2,
		"short lists get the exact (lower) median")

	_, err := ApproximateMedianDefault(List[int](SliceList[int]{}))
	check(3, err != nil, "an empty list returns an error")

	errs := []float64{}
	for _, p := range []float64{0, 1, -0.5, 2, math.NaN()} {
		if _, err := SampleSize(p); err == nil {
			errs = append(errs, p)
		}
	}
	check(4, len(errs) == 0, fmt.Sprintf("a failure probability outside (0, 1) returns an error | Accepted: %v", errs))

	rng := rand.New(rand.NewSource(134))
	numbers := intRange(10_000)
	rng.Shuffle(len(numbers), func(i, j int) { numbers[i], numbers[j] = numbers[j], numbers[i] })
	original := slices.Clone(numbers)
	nl := List[int](SliceList[int](numbers))
	misses5 := 0
	for i := 0; i < 2000; i++ {
		if !IsApproximateMedian(nl, must1(ApproximateMedian(nl, rng))) {
			misses5++
		}
	}
	check(5, misses5 == 0 && slices.Equal(numbers, original),
		fmt.Sprintf("2000 seeded runs on 10000 numbers at the default 1e-6 failure rate: every answer has a rank in "+
			"[N/4, 3N/4] (%d misses), and the list is untouched", misses5))

	// A loose guarantee (failure up to 20%) really does fail sometimes, but never more often than promised.
	loose := 0.2
	trials := 4000
	misses := 0
	for i := 0; i < trials; i++ {
		if !IsApproximateMedian(nl, must1(ApproximateMedianWith(nl, loose, rng))) {
			misses++
		}
	}
	missRate := float64(misses) / float64(trials)
	check(6, missRate <= loose, fmt.Sprintf("with the failure bound loosened to %.1f (%d samples) the measured miss rate %.4f stays within the promised bound",
		loose, must1(SampleSize(loose)), missRate))

	small := &CountingList{data: intRange(10_000)}
	large := &CountingList{data: intRange(2_000_000)}
	ApproximateMedian[int](small, rng)
	ApproximateMedian[int](large, rng)
	check(7, small.reads == large.reads && large.reads == must1(SampleSize(1e-6)),
		fmt.Sprintf("the number of elements read does not depend on N: %d reads for 10000 elements and %d for 2 million",
			small.reads, large.reads))

	skewed := make([]int, 9_000)
	skewed = append(skewed, intRange(1_001)[1:1_001]...)
	rng.Shuffle(len(skewed), func(i, j int) { skewed[i], skewed[j] = skewed[j], skewed[i] })
	sl := List[int](SliceList[int](skewed))
	ok := true
	for i := 0; i < 300; i++ {
		ok = ok && IsApproximateMedian(sl, must1(ApproximateMedian(sl, rng)))
	}
	check(8, ok, "heavily duplicated data (90% zeros): the value returned still occupies a rank in the middle half")

	sortedInput := List[int](SliceList[int](intRange(100_000)))
	ok = true
	for i := 0; i < 300; i++ {
		ok = ok && IsApproximateMedian(sortedInput, must1(ApproximateMedian(sortedInput, rng)))
	}
	check(9, ok, "already-sorted input works as well (the sampling is random, not positional)")

	eight := List[int](SliceList[int](intRange(8)))
	ok = RankRange(List[int](SliceList[int]{1, 2, 2, 2, 5}), 2) == [2]int{2, 4} &&
		!IsApproximateMedian(eight, 0) && IsApproximateMedian(eight, 3)
	check(10, ok, "the rank helpers: a tied value spans ranks 2-4, and the minimum of 8 numbers "+
		"(rank 1 < N/4 = 2) is not an approximate median")

	if failures > 0 {
		os.Exit(1)
	}
}
