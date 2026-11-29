//go:build ignore

// This problem was asked by Uber.
//
// One way to unlock an Android phone is through a pattern of swipes across
// a 1-9 keypad.
//
// For a pattern to be valid, it must satisfy the following:
//
// All of its keys must be distinct.
// It must not connect two keys by jumping over a third key, unless that key
// has already been used.
// For example, 4 - 2 - 1 - 7 is a valid pattern, whereas 2 - 1 - 7 is not.
//
// Find the total number of valid unlock patterns of length N, where
// 1 <= N <= 9

package main

import (
	"errors"
	"fmt"
	"os"
)

// errInvalidN is returned unless 1 <= n <= 9.
var errInvalidN = errors.New("n must be between 1 and 9")

// The keypad is
//
//	1 2 3
//	4 5 6
//	7 8 9
//
// skip[a][b] is the key lying exactly between a and b, or 0 if there is none.
var skip = buildSkip()

func buildSkip() [10][10]int {
	var table [10][10]int
	triples := [][3]int{{1, 3, 2}, {4, 6, 5}, {7, 9, 8}, {1, 7, 4}, {2, 8, 5}, {3, 9, 6}, {1, 9, 5}, {3, 7, 5}}
	for _, t := range triples {
		table[t[0]][t[1]] = t[2]
		table[t[1]][t[0]] = t[2]
	}
	return table
}

// CountPatterns counts the valid unlock patterns of length n.
//
// Depth-first search over the keys. From the current key, move to any unused key; if the straight line to it
// passes over another key (the skip table), that key must already have been used. The keypad's symmetry is
// exploited: every corner (1, 3, 7, 9) has the same count, every edge key (2, 4, 6, 8) has the same count, so
// only keys 1, 2 and 5 are searched and the results weighted by 4, 4 and 1.
//
// Returns an error unless 1 <= n <= 9.
//
// Time Complexity: O(9!) at worst, a few hundred thousand nodes
// Space Complexity: O(n) recursion
func CountPatterns(n int) (int64, error) {
	if n < 1 || n > 9 {
		return 0, errInvalidN
	}
	return 4*extend(1, 1, 1<<1, n) +
		4*extend(2, 1, 1<<2, n) +
		extend(5, 1, 1<<5, n), nil
}

func extend(key, length, used, n int) int64 {
	if length == n {
		return 1
	}
	var total int64
	for next := 1; next < 10; next++ {
		if (used>>next)&1 != 0 {
			continue
		}
		middle := skip[key][next]
		if middle != 0 && (used>>middle)&1 == 0 {
			continue
		}
		total += extend(next, length+1, used|1<<next, n)
	}
	return total
}

// CountPatternsByGeometry is an independent oracle: the same count with no lookup table. A move from key a
// to key b passes over a third key exactly when the keys' grid coordinates have even sums in both
// directions (and a != b), and the key jumped over is the midpoint of the two.
func CountPatternsByGeometry(n int) int64 {
	var total int64
	for start := 1; start < 10; start++ {
		path := make([]int, 10)
		path[0] = start
		total += extendByGeometry(path, 1, n)
	}
	return total
}

// jumpedKey returns the key jumped over by a move from a to b, or 0 when the move jumps over nothing.
func jumpedKey(a, b int) int {
	r1 := (a - 1) / 3
	c1 := (a - 1) % 3
	r2 := (b - 1) / 3
	c2 := (b - 1) % 3
	if (r1+r2)%2 == 0 && (c1+c2)%2 == 0 {
		return (r1+r2)/2*3 + (c1+c2)/2 + 1
	}
	return 0
}

func pathContains(path []int, length, key int) bool {
	for i := 0; i < length; i++ {
		if path[i] == key {
			return true
		}
	}
	return false
}

func extendByGeometry(path []int, length, n int) int64 {
	if length == n {
		return 1
	}
	var total int64
	for next := 1; next < 10; next++ {
		if pathContains(path, length, next) {
			continue
		}
		middle := jumpedKey(path[length-1], next)
		if middle != 0 && !pathContains(path, length, middle) {
			continue
		}
		path[length] = next
		total += extendByGeometry(path, length+1, n)
	}
	return total
}

// IsValidPattern checks a whole pattern move by move with the skip table: keys distinct, no unused key
// jumped over.
func IsValidPattern(path ...int) bool {
	var used [10]bool
	previous := 0
	for _, key := range path {
		middle := skip[previous][key]
		if used[key] || (middle != 0 && !used[middle]) {
			return false
		}
		used[key] = true
		previous = key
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

func main() {
	expected := []int64{9, 56, 320, 1624, 7152, 26016, 72912, 140704, 140704}

	testNumber := 0
	for n := 1; n <= 9; n++ {
		testNumber++
		count := expected[n-1]
		oracle := CountPatternsByGeometry(n)
		result, _ := CountPatterns(n)
		check(testNumber, result == count && count == oracle, fmt.Sprintf("length %d | Expected: %d, Got: %d, geometry oracle: %d",
			n, count, result, oracle))
	}

	testNumber++
	var total int64
	for n := 1; n <= 9; n++ {
		count, _ := CountPatterns(n)
		total += count
	}
	check(testNumber, total == 389497, fmt.Sprintf("all lengths together | Expected: 389497, Got: %d", total))

	testNumber++
	// The prompt's two examples, checked move by move with the table.
	check(testNumber, IsValidPattern(4, 2, 1, 7) && !IsValidPattern(2, 1, 7),
		"the prompt's 4-2-1-7 is valid and 2-1-7 is not")

	for _, bad := range []int{0, 10} {
		testNumber++
		if _, err := CountPatterns(bad); err == nil {
			check(testNumber, false, fmt.Sprintf("n=%d | Expected: error", bad))
		} else {
			check(testNumber, true, fmt.Sprintf("n=%d returns an error", bad))
		}
	}

	if failures > 0 {
		os.Exit(1)
	}
}
