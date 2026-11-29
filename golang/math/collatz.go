//go:build ignore

// This problem was asked by Apple.
//
// A Collatz sequence in mathematics can be defined as follows. Starting
// with any positive integer:
//
// if n is even, the next number in the sequence is n / 2
// if n is odd, the next number in the sequence is 3n + 1
// It is conjectured that every such sequence eventually reaches the number
// 1. Test this conjecture.
//
// Bonus: What input n <= 1000000 gives the longest sequence?

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
	"slices"
)

// Longest is the result of LongestCollatzStart: the start value and its number of terms.
type Longest struct {
	Start int
	Terms int
}

// ErrOverflow is returned when a Collatz term would overflow an int64.
var ErrOverflow = errors.New("integer overflow")

// CollatzSequence returns the full sequence from n down to 1 (n and 1
// included). Values are held in an int64; ErrOverflow is returned if a term
// would overflow it, and an error is returned if n is below 1.
//
// Time Complexity: O(length of the sequence)
// Space Complexity: O(length of the sequence)
func CollatzSequence(n int64) ([]int64, error) {
	if n < 1 {
		return nil, errors.New("n must be a positive integer")
	}
	sequence := []int64{n}
	for n != 1 {
		var err error
		n, err = next(n)
		if err != nil {
			return nil, err
		}
		sequence = append(sequence, n)
	}
	return sequence, nil
}

// next is the Collatz step with overflow detection (like Math.addExact/multiplyExact).
func next(n int64) (int64, error) {
	if n%2 == 0 {
		return n / 2, nil
	}
	if n > (math.MaxInt64-1)/3 {
		return 0, ErrOverflow
	}
	return 3*n + 1, nil
}

// CollatzLengths returns the number of terms (n and 1 included, so steps + 1)
// of the Collatz sequence of every n in 1..limit, as a slice indexed by n
// (index 0 is unused and left at 0).
//
// Memoisation: a sequence started at n needs no further work once it drops
// below n, because the length for that smaller value is already stored. Only
// the part above n is walked, then the stored length is added; the walk is
// recorded and unwound so every visited value below the limit is cached too.
//
// Time Complexity: O(limit * small constant)
// Space Complexity: O(limit)
func CollatzLengths(limit int) ([]int, error) {
	if limit < 0 {
		return nil, errors.New("limit must not be negative")
	}
	lengths := make([]int, limit+1)
	if limit >= 1 {
		lengths[1] = 1
	}
	path := make([]int64, 0, 256)
	for start := 2; start <= limit; start++ {
		path = path[:0]
		n := int64(start)
		for n > int64(limit) || lengths[n] == 0 {
			path = append(path, n)
			var err error
			n, err = next(n)
			if err != nil {
				return nil, err
			}
		}
		known := lengths[n]
		size := len(path)
		for offset := 1; offset <= size; offset++ {
			value := path[size-offset]
			if value <= int64(limit) {
				lengths[value] = known + offset
			}
		}
	}
	return lengths, nil
}

// LongestCollatzStart returns the start and term count with the most terms
// among 1..limit; the smallest start wins a tie.
func LongestCollatzStart(limit int) (Longest, error) {
	if limit < 1 {
		return Longest{}, errors.New("limit must be at least 1")
	}
	lengths, err := CollatzLengths(limit)
	if err != nil {
		return Longest{}, err
	}
	best := 1
	for n := 2; n <= limit; n++ {
		if lengths[n] > lengths[best] {
			best = n
		}
	}
	return Longest{best, lengths[best]}, nil
}

// TestConjecture checks that every n in 1..limit reaches 1. A sequence that
// reached 1 ended, so a finished memoised table is the proof; a hypothetical
// infinite loop would simply never return. Returns true when done. This can
// only ever confirm the conjecture for a finite range, never prove it.
func TestConjecture(limit int) bool {
	lengths, err := CollatzLengths(limit)
	if err != nil {
		return false
	}
	for n := 1; n <= limit; n++ {
		if lengths[n] <= 0 {
			return false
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

// seqLen returns the number of terms of the direct Collatz walk from n (0 on error).
func seqLen(n int) int {
	seq, err := CollatzSequence(int64(n))
	if err != nil {
		return 0
	}
	return len(seq)
}

func main() {
	result, _ := CollatzSequence(6)
	check(1, slices.Equal(result, []int64{6, 3, 10, 5, 16, 8, 4, 2, 1}), fmt.Sprintf("sequence of 6 | Got: %v", result))
	one, _ := CollatzSequence(1)
	check(2, slices.Equal(one, []int64{1}), "sequence of 1 is just [1]")

	length27 := seqLen(27)
	check(3, length27 == 112, fmt.Sprintf("27 takes 111 steps, 112 terms | Expected: 112, Got: %d", length27))

	lengths, _ := CollatzLengths(100000)
	var bad []int
	for n := 1; n <= 100000; n += 7 {
		if lengths[n] != seqLen(n) {
			bad = append(bad, n)
		}
	}
	check(4, len(bad) == 0, fmt.Sprintf("memoised lengths match direct walks for every 7th n up to 100000 | Bad: %v", bad[:min(3, len(bad))]))

	check(5, TestConjecture(100000), "every n up to 100000 reaches 1")

	small, _ := LongestCollatzStart(30)
	expectedStart := 1
	expectedTerms := 1
	for n := 1; n <= 30; n++ {
		if terms := seqLen(n); terms > expectedTerms {
			expectedStart = n
			expectedTerms = terms
		}
	}
	check(6, small == Longest{expectedStart, expectedTerms} && small == Longest{27, 112},
		fmt.Sprintf("longest start up to 30 is 27 | Got: Longest[start=%d, terms=%d]", small.Start, small.Terms))

	big, _ := LongestCollatzStart(1000000)
	direct := seqLen(big.Start)
	check(7, big.Terms == direct, fmt.Sprintf("bonus, n <= 1,000,000: start %d has %d terms (%d steps), confirmed by a direct walk | Got: %d",
		big.Start, big.Terms, big.Terms-1, direct))

	// No other start in a sample beats it; the memo table covers all of them in test 7.
	all, _ := CollatzLengths(1000000)
	maxLen := 0
	allReach := true
	for n := 1; n <= 1000000; n++ {
		maxLen = max(maxLen, all[n])
		allReach = allReach && all[n] > 0
	}
	check(8, maxLen == big.Terms && allReach, "no start up to 1,000,000 is longer and all reach 1")

	_, err := CollatzSequence(0)
	check(9, err != nil, "zero returns an error (it would loop forever)")

	if failures > 0 {
		os.Exit(1)
	}
}
