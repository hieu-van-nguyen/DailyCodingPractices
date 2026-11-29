//go:build ignore

// This problem was asked by LinkedIn.
//
// You are given a string consisting of the letters x and y, such as
// xyxxxyxyy. In addition, you have an operation called flip, which changes a
// single x to y or vice versa.
//
// Determine how many times you would need to apply this operation to ensure
// that all x's come before all y's. In the preceding example, it suffices to
// flip the second and sixth characters, so you should return 2.

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
	"strings"
)

// ErrIllegalArgument is returned for input containing characters other than 'x' and 'y'.
var ErrIllegalArgument = errors.New("illegal argument")

// MinFlips returns the minimum number of flips so that all x's come before all y's.
//
// The finished string must look like x...xy...y: some split point, all x before it and all y after it.
// Splitting after position i costs (number of y's in the prefix, each flipped to x) + (number of x's in the
// suffix, each flipped to y). Scan once, tracking the y's seen so far and the x's still ahead, and take the
// cheapest split (including the two extremes: all x's, and all y's).
//
// Characters other than 'x' and 'y' return an error wrapping ErrIllegalArgument. The empty string needs no
// flips.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func MinFlips(text string) (int, error) {
	xAhead := 0
	for i := 0; i < len(text); i++ {
		c := text[i]
		if c != 'x' && c != 'y' {
			return 0, fmt.Errorf("%w: the string may contain only 'x' and 'y'", ErrIllegalArgument)
		}
		if c == 'x' {
			xAhead++
		}
	}
	yBehind := 0
	best := xAhead // split before everything: flip every x to y
	for i := 0; i < len(text); i++ {
		if text[i] == 'x' {
			xAhead--
		} else {
			yBehind++
		}
		best = min(best, yBehind+xAhead)
	}
	return best, nil
}

// minFlipsByBruteForce is an independent oracle: compare against every target string of the form x^i y^(n-i).
func minFlipsByBruteForce(text string) int {
	n := len(text)
	best := math.MaxInt
	for i := 0; i <= n; i++ {
		differences := 0
		for j := 0; j < n; j++ {
			target := byte('y')
			if j < i {
				target = 'x'
			}
			if text[j] != target {
				differences++
			}
		}
		best = min(best, differences)
	}
	return best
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
	texts := []string{"xyxxxyxyy", "", "x", "y", "xxyy", "yyxx", "yx", "xxxx", "yyyy", "yxyxyx"}
	expecteds := []int{2, 0, 0, 0, 0, 2, 1, 0, 0, 3}
	testNumber := 0
	for i := range texts {
		testNumber++
		result, err := MinFlips(texts[i])
		check(testNumber, err == nil && result == expecteds[i] && result == minFlipsByBruteForce(texts[i]),
			fmt.Sprintf("\"%s\" | Expected: %d, Got: %d", texts[i], expecteds[i], result))
	}

	testNumber++
	var bad []string
	total := 0
	for n := 0; n <= 10; n++ {
		for mask := 0; mask < (1 << n); mask++ {
			var sb strings.Builder
			for bit := 0; bit < n; bit++ {
				if (mask>>bit)&1 == 0 {
					sb.WriteByte('x')
				} else {
					sb.WriteByte('y')
				}
			}
			text := sb.String()
			total++
			got, err := MinFlips(text)
			if err != nil || got != minFlipsByBruteForce(text) {
				bad = append(bad, text)
			}
		}
	}
	shown := bad[:min(3, len(bad))]
	check(testNumber, len(bad) == 0 && total == 2047,
		fmt.Sprintf("all 2047 strings of length 0-10 match the brute force | Bad: [%s]", strings.Join(shown, ", ")))

	testNumber++
	_, err := MinFlips("xyz")
	check(testNumber, errors.Is(err, ErrIllegalArgument), "other characters return ErrIllegalArgument")

	testNumber++
	long, err := MinFlips(strings.Repeat("yx", 100_000))
	check(testNumber, err == nil && long == 100_000, "200000 characters in linear time")

	if failures > 0 {
		os.Exit(1)
	}
}
