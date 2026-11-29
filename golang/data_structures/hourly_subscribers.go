//go:build ignore

// This problem was asked by Twitter.
//
// You are given an array of length 24, where each element represents the
// number of new subscribers during the corresponding hour. Implement a data
// structure that efficiently supports the following:
//
// Update(hour: int, value: int): Increment the element at index hour by
// value.
// Query(start: int, end: int): Retrieve the number of subscribers that have
// signed up between start and end (inclusive).
//
// You can assume that all values get cleared at the end of the day, and
// that you will not be asked for start and end values that wrap around
// midnight

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
)

// Hours is the default number of buckets (one per hour of the day).
const Hours = 24

// ErrInvalidArgument is returned for hours or ranges that are out of bounds.
var ErrInvalidArgument = errors.New("invalid argument")

// ErrOverflow is returned when a count would overflow int64 (the Java
// ArithmeticException from Math.*Exact).
var ErrOverflow = errors.New("arithmetic overflow")

func addExact(a, b int64) (int64, error) {
	if (b > 0 && a > math.MaxInt64-b) || (b < 0 && a < math.MinInt64-b) {
		return 0, ErrOverflow
	}
	return a + b, nil
}

func subtractExact(a, b int64) (int64, error) {
	if (b < 0 && a > math.MaxInt64+b) || (b > 0 && a < math.MinInt64+b) {
		return 0, ErrOverflow
	}
	return a - b, nil
}

// HourlySubscribers is a Fenwick (binary indexed) tree over the 24 hours. Each
// tree slot holds the sum of a block of hours whose size is the lowest set bit
// of the slot's index, so both an update and a prefix sum touch only O(log 24)
// slots; a range query is the difference of two prefix sums. For only 24 hours
// a plain array would also be fast, but the tree keeps both operations
// logarithmic if the number of buckets grows (for example minutes instead of
// hours).
//
// Counts are int64; arithmetic is overflow-checked, so an overflow returns
// ErrOverflow instead of silently wrapping (the Python integers are unbounded).
//
// Time Complexity: Update(hour, value): O(log n); Query(start, end): O(log n)
// Space Complexity: O(n)
type HourlySubscribers struct {
	size int
	tree []int64
}

// NewHourlySubscribers creates a structure with the default 24 hours.
func NewHourlySubscribers() *HourlySubscribers {
	return NewHourlySubscribersWithHours(Hours)
}

// NewHourlySubscribersWithHours creates a structure with the given bucket count.
func NewHourlySubscribersWithHours(hours int) *HourlySubscribers {
	return &HourlySubscribers{size: hours, tree: make([]int64, hours+1)} // 1-based; slot 0 unused
}

// Update adds value to the given hour (0..23).
func (h *HourlySubscribers) Update(hour int, value int64) error {
	if err := h.checkHour(hour); err != nil {
		return err
	}
	index := hour + 1
	for index <= h.size {
		sum, err := addExact(h.tree[index], value)
		if err != nil {
			return err
		}
		h.tree[index] = sum
		index += index & -index
	}
	return nil
}

// Query returns the total subscribers for hours start..end inclusive.
func (h *HourlySubscribers) Query(start, end int) (int64, error) {
	if err := h.checkHour(start); err != nil {
		return 0, err
	}
	if err := h.checkHour(end); err != nil {
		return 0, err
	}
	if start > end {
		return 0, fmt.Errorf("%w: start must not be after end (no wrapping past midnight)", ErrInvalidArgument)
	}
	upper, err := h.prefix(end + 1)
	if err != nil {
		return 0, err
	}
	lower, err := h.prefix(start)
	if err != nil {
		return 0, err
	}
	return subtractExact(upper, lower)
}

// Clear resets every hour to 0 (the end-of-day reset).
func (h *HourlySubscribers) Clear() {
	h.tree = make([]int64, h.size+1)
}

// prefix returns the sum of the first count hours.
func (h *HourlySubscribers) prefix(count int) (int64, error) {
	var total int64
	for count > 0 {
		var err error
		total, err = addExact(total, h.tree[count])
		if err != nil {
			return 0, err
		}
		count -= count & -count
	}
	return total, nil
}

func (h *HourlySubscribers) checkHour(hour int) error {
	if hour < 0 || hour >= h.size {
		return fmt.Errorf("%w: hour must be between 0 and %d", ErrInvalidArgument, h.size-1)
	}
	return nil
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

// q queries and ignores the error (tests only call it with valid ranges).
func q(h *HourlySubscribers, start, end int) int64 {
	v, _ := h.Query(start, end)
	return v
}

func main() {
	subs := NewHourlySubscribers()
	subs.Update(3, 5)
	subs.Update(4, 2)
	subs.Update(3, 1)
	ok := q(subs, 3, 3) == 6 && q(subs, 3, 4) == 8 && q(subs, 0, 23) == 8 && q(subs, 5, 10) == 0
	check(1, ok, fmt.Sprintf("updates accumulate and ranges are inclusive | Got: %d, %d, %d",
		q(subs, 3, 3), q(subs, 3, 4), q(subs, 0, 23)))

	subs.Update(0, 1)
	subs.Update(23, 4)
	ok = q(subs, 0, 0) == 1 && q(subs, 23, 23) == 4 && q(subs, 0, 23) == 13
	check(2, ok, fmt.Sprintf("the first and last hours work | Got: %d, %d, %d",
		q(subs, 0, 0), q(subs, 23, 23), q(subs, 0, 23)))

	subs.Update(3, -2)
	check(3, q(subs, 3, 3) == 4, fmt.Sprintf("negative updates (corrections) | Expected: 4, Got: %d", q(subs, 3, 3)))

	subs.Clear()
	check(4, q(subs, 0, 23) == 0, "Clear() resets the whole day")

	var errs []string
	names := []string{"hour 24", "hour -1", "query with start > end", "query past 23"}
	calls := []func() error{
		func() error { return subs.Update(24, 1) },
		func() error { return subs.Update(-1, 1) },
		func() error { _, err := subs.Query(5, 2); return err },
		func() error { _, err := subs.Query(0, 24); return err },
	}
	for i, call := range calls {
		if err := call(); !errors.Is(err, ErrInvalidArgument) {
			errs = append(errs, names[i])
		}
	}
	check(5, len(errs) == 0, fmt.Sprintf("invalid hours and ranges return an invalid-argument error | Not rejected: %v", errs))

	rng := rand.New(rand.NewSource(62))
	random := NewHourlySubscribers()
	reference := make([]int64, 24)
	var bad []string
	for i := 0; i < 3000; i++ {
		if rng.Float64() < 0.5 {
			hour := rng.Intn(24)
			value := int64(rng.Intn(26) - 5)
			random.Update(hour, value)
			reference[hour] += value
		} else {
			start := rng.Intn(24)
			end := start + rng.Intn(24-start)
			var expected int64
			for hr := start; hr <= end; hr++ {
				expected += reference[hr]
			}
			if q(random, start, end) != expected {
				bad = append(bad, fmt.Sprintf("(%d, %d)", start, end))
			}
		}
	}
	check(6, len(bad) == 0, fmt.Sprintf("3000 seeded random operations match a plain array | Bad: %v", bad))

	wide := NewHourlySubscribersWithHours(1000)
	var expectedRange, expectedAll int64
	for i := 0; i < 1000; i++ {
		wide.Update(i, int64(i))
		expectedAll += int64(i)
		if i >= 10 && i <= 19 {
			expectedRange += int64(i)
		}
	}
	check(7, q(wide, 10, 19) == expectedRange && q(wide, 0, 999) == expectedAll,
		"the same structure scales to 1000 buckets")

	// Extra Java case: values beyond the int range are fine, and a long overflow is reported, not wrapped.
	huge := NewHourlySubscribers()
	huge.Update(5, 4_000_000_000)
	huge.Update(5, 4_000_000_000)
	sumOk := q(huge, 5, 5) == 8_000_000_000
	overflowReported := errors.Is(huge.Update(5, math.MaxInt64), ErrOverflow)
	check(8, sumOk && overflowReported,
		"counts beyond the int range work; a long overflow returns ErrOverflow instead of wrapping")

	if failures > 0 {
		os.Exit(1)
	}
}
