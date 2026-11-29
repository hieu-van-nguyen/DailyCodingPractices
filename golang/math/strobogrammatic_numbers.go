//go:build ignore

// This problem was asked by Twitter.
//
// A strobogrammatic number is a positive number that appears the same after being rotated 180 degrees. For example, 16891 is strobogrammatic.
//
// Create a program that finds all strobogrammatic numbers with N digits.

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
	"slices"
	"strconv"
)

var pairs = [][2]string{{"0", "0"}, {"1", "1"}, {"8", "8"}, {"6", "9"}, {"9", "6"}}
var centers = []string{"0", "1", "8"} // digits that look the same upside down

// StrobogrammaticNumbers: rotating by 180 degrees reverses the digit order and turns each digit upside down:
// 0, 1, 8 stay, 6 and 9 swap, and no other digit is valid. So an N-digit number is strobogrammatic exactly when
// digit i and digit N-1-i form one of the pairs (0,0), (1,1), (8,8), (6,9), (9,6), and an odd-length number has
// a self-symmetric middle digit (0, 1 or 8). Build outward from the middle: start with [""] (even) or
// ["0","1","8"] (odd) and wrap each result in every pair. The outermost pair cannot be (0,0), since the
// number must not start with 0 ("positive"; a lone "0" is not positive either, so N = 1 gives 1 and 8).
//
// Returns the numbers as strings, sorted, so that no leading digit is lost. N must be a positive integer,
// otherwise an error is returned. The count is 4 * 5^(N/2 - 1) for even N, and 3 * 4 * 5^((N-3)/2)
// for odd N >= 3.
//
// Time Complexity: O(N * count)
// Space Complexity: O(N * count)
func StrobogrammaticNumbers(n int) ([]string, error) {
	if n < 1 {
		return nil, errors.New("n must be a positive integer")
	}
	var layer []string
	if n%2 == 0 {
		layer = []string{""}
	} else {
		layer = append(layer, centers...)
	}
	width := len(layer[0])
	for width < n {
		outermost := width+2 == n
		var next []string
		for _, middle := range layer {
			for _, pair := range pairs {
				if outermost && pair[0] == "0" {
					continue
				}
				next = append(next, pair[0]+middle+pair[1])
			}
		}
		layer = next
		width += 2
	}
	if n == 1 {
		layer = slices.DeleteFunc(layer, func(d string) bool { return d == "0" })
	}
	slices.Sort(layer)
	return layer, nil
}

// IsStrobogrammatic rotates the digits explicitly and compares.
func IsStrobogrammatic(text string) bool {
	rotated := make([]byte, 0, len(text))
	for i := len(text) - 1; i >= 0; i-- {
		c := text[i]
		switch c {
		case '0', '1', '8':
			rotated = append(rotated, c)
		case '6':
			rotated = append(rotated, '9')
		case '9':
			rotated = append(rotated, '6')
		default:
			return false
		}
	}
	return string(rotated) == text
}

// StrobogrammaticByBruteForce is an independent oracle: check every N-digit number (N between 1 and 18 so the
// range fits in an int64).
func StrobogrammaticByBruteForce(n int) ([]string, error) {
	if n < 1 || n > 18 {
		return nil, errors.New("n must be between 1 and 18")
	}
	var low int64 = 1
	for i := 1; i < n; i++ {
		low *= 10
	}
	high := low * 10 // exclusive
	var result []string
	for v := low; v < high; v++ {
		s := strconv.FormatInt(v, 10)
		if IsStrobogrammatic(s) {
			result = append(result, s)
		}
	}
	return result, nil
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
	check(1, IsStrobogrammatic("16891") && !IsStrobogrammatic("1689") && !IsStrobogrammatic("12"),
		"prompt example: 16891 is strobogrammatic (sanity check of the rotation test)")

	ns := []int{1, 2, 3}
	expecteds := [][]string{
		{"1", "8"},
		{"11", "69", "88", "96"},
		{"101", "111", "181", "609", "619", "689", "808", "818", "888", "906", "916", "986"},
	}
	number := 1
	for i := range ns {
		number++
		result, _ := StrobogrammaticNumbers(ns[i])
		check(number, slices.Equal(result, expecteds[i]),
			fmt.Sprintf("N=%d | Expected: %v, Got: %v", ns[i], expecteds[i], result))
	}

	number++
	bad := []int{}
	for n := 1; n < 8; n++ {
		got, _ := StrobogrammaticNumbers(n)
		want, _ := StrobogrammaticByBruteForce(n)
		if !slices.Equal(got, want) {
			bad = append(bad, n)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("N = 1..7 equals the brute-force check of every N-digit number | Bad N: %v", bad))

	number++
	five, _ := StrobogrammaticNumbers(5)
	check(number, slices.Contains(five, "16891") && len(five) == 60,
		fmt.Sprintf("N=5 contains 16891 and has 3 * 4 * 5 = 60 numbers | Got %d", len(five)))

	number++
	var counts, formula []int64
	for n := 2; n <= 12; n++ {
		got, _ := StrobogrammaticNumbers(n)
		counts = append(counts, int64(len(got)))
		var pow int64 = 1
		if n%2 == 0 {
			for i := 0; i < n/2-1; i++ {
				pow *= 5
			}
			formula = append(formula, 4*pow)
		} else {
			for i := 0; i < (n-3)/2; i++ {
				pow *= 5
			}
			formula = append(formula, 12*pow)
		}
	}
	check(number, slices.Equal(counts, formula), fmt.Sprintf("counts for N = 2..12 follow the closed form | Got: %v", counts))

	number++
	ten, _ := StrobogrammaticNumbers(10)
	distinct := map[string]struct{}{}
	for _, x := range ten {
		distinct[x] = struct{}{}
	}
	ok := len(distinct) == len(ten)
	for _, x := range ten {
		ok = ok && IsStrobogrammatic(x) && x[0] != '0' && len(x) == 10
	}
	check(number, ok, fmt.Sprintf("N=10: %d distinct valid numbers, none starting with 0", len(ten)))

	// Python also rejects 2.5, "3", None and True here (type errors); in Go the parameter is an int, so the
	// nearest meaningful check is the extreme and non-positive values.
	number++
	accepted := []int{}
	for _, badInput := range []int{0, -3, math.MinInt32, -1} {
		if _, err := StrobogrammaticNumbers(badInput); err == nil {
			accepted = append(accepted, badInput)
		}
	}
	check(number, len(accepted) == 0, fmt.Sprintf("N below 1 returns an error | Accepted: %v", accepted))

	if failures > 0 {
		os.Exit(1)
	}
}
