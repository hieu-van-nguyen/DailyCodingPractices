//go:build ignore

// This problem was asked by Palantir.
//
// The ancient Egyptians used to express fractions as a sum of several terms
// where each numerator is one. For example, 4 / 13 can be represented as
// 1 / 4 + 1 / 18 + 1 / 468.
//
// Create an algorithm to turn an ordinary fraction a / b, where a < b, into
// an Egyptian fraction.

package main

import (
	"errors"
	"fmt"
	"math/big"
	"os"
	"strings"
)

// EgyptianFraction uses the Fibonacci-Sylvester greedy method. Repeatedly take
// the largest unit fraction that still fits: 1/d with d = ceil(b / a). What
// remains, a/b - 1/d = (a*d - b) / (b*d), has a strictly smaller numerator
// than a, so the numerators shrink and the process must stop, in at most a
// steps (the remainder reaches 0). The denominators come out strictly
// increasing, so all terms are distinct. For 4/13 it yields the prompt's
// 1/4 + 1/18 + 1/468.
//
// Returns the list of denominators [d1, d2, ...] meaning 1/d1 + 1/d2 + ....
// Requires 0 < a < b (an error otherwise). The fraction need not be in lowest
// terms: 2/4 gives [2].
//
// The denominators can grow very fast (doubly exponentially in the worst
// case), so they are returned as *big.Int values, which are exact like
// Python's unbounded integers.
//
// Time Complexity: O(a) steps, each on possibly large integers
// Space Complexity: O(a) terms
func EgyptianFraction(a, b int64) ([]*big.Int, error) {
	if !(0 < a && a < b) {
		return nil, errors.New("need integers with 0 < a < b")
	}
	numerator := big.NewInt(a)
	denominator := big.NewInt(b)
	one := big.NewInt(1)
	var denominators []*big.Int
	for numerator.Sign() != 0 {
		q, r := new(big.Int).QuoRem(denominator, numerator, new(big.Int))
		d := q
		if r.Sign() != 0 {
			d = new(big.Int).Add(q, one) // ceil(b / a), exactly
		}
		denominators = append(denominators, d)
		newNumerator := new(big.Int).Mul(numerator, d)
		newNumerator.Sub(newNumerator, denominator)
		denominator = new(big.Int).Mul(denominator, d)
		numerator = newNumerator
	}
	return denominators, nil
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

// sumsTo reports whether the sum of 1/d over the denominators is exactly a/b (exact big.Int arithmetic).
func sumsTo(denominators []*big.Int, a, b int64) bool {
	num := big.NewInt(0)
	den := big.NewInt(1)
	for _, d := range denominators {
		num = new(big.Int).Add(new(big.Int).Mul(num, d), den)
		den = new(big.Int).Mul(den, d)
	}
	left := new(big.Int).Mul(num, big.NewInt(b))
	right := new(big.Int).Mul(big.NewInt(a), den)
	return left.Cmp(right) == 0
}

func strictlyIncreasing(denominators []*big.Int) bool {
	one := big.NewInt(1)
	for i := range denominators {
		if denominators[i].Cmp(one) < 0 || (i > 0 && denominators[i-1].Cmp(denominators[i]) >= 0) {
			return false
		}
	}
	return true
}

func list(values ...int64) []*big.Int {
	result := make([]*big.Int, 0, len(values))
	for _, v := range values {
		result = append(result, big.NewInt(v))
	}
	return result
}

func equalLists(x, y []*big.Int) bool {
	if len(x) != len(y) {
		return false
	}
	for i := range x {
		if x[i].Cmp(y[i]) != 0 {
			return false
		}
	}
	return true
}

// listStr formats a list like Java's List.toString: [4, 18, 468].
func listStr(values []*big.Int) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = v.String()
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	result, _ := EgyptianFraction(4, 13)
	check(1, equalLists(result, list(4, 18, 468)),
		fmt.Sprintf("prompt example 4/13 = 1/4 + 1/18 + 1/468 | Expected: [4, 18, 468], Got: %s", listStr(result)))

	testCases := [][2]int64{
		{1, 2}, {1, 7}, // 1/7 is already a unit fraction
		{2, 3}, {3, 4}, {6, 7},
		{2, 4}, // not in lowest terms
		{5, 6}, {7, 15},
	}
	expecteds := [][]*big.Int{list(2), list(7), list(2, 6), list(2, 4), list(2, 3, 42), list(2),
		list(2, 3), list(3, 8, 120)}
	number := 1
	for i := range testCases {
		number++
		result, _ = EgyptianFraction(testCases[i][0], testCases[i][1])
		check(number, equalLists(result, expecteds[i]), fmt.Sprintf("%d/%d | Expected: %s, Got: %s",
			testCases[i][0], testCases[i][1], listStr(expecteds[i]), listStr(result)))
	}

	number++
	result, _ = EgyptianFraction(5, 121)
	ok := sumsTo(result, 5, 121) && strictlyIncreasing(result) && len(result) > 3
	check(number, ok, fmt.Sprintf("5/121 needs huge denominators; the exact sum still matches | Largest denominator has %d digits",
		len(result[len(result)-1].String())))

	number++
	bad := []string{}
	for b := int64(2); b < 80; b++ {
		for a := int64(1); a < b; a++ {
			denominators, _ := EgyptianFraction(a, b)
			if !sumsTo(denominators, a, b) || !strictlyIncreasing(denominators) {
				bad = append(bad, fmt.Sprintf("%d/%d", a, b))
			}
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("every a/b with b < 80: the exact sum equals a/b and the denominators are distinct "+
		"and increasing | Bad: [%s]", strings.Join(bad[:min(3, len(bad))], ", ")))

	invalid := [][2]int64{{0, 5}, {5, 5}, {6, 5}, {-1, 3}}
	for _, pair := range invalid {
		number++
		if _, err := EgyptianFraction(pair[0], pair[1]); err == nil {
			check(number, false, fmt.Sprintf("%d/%d | Expected: error", pair[0], pair[1]))
		} else {
			check(number, true, fmt.Sprintf("%d/%d returns an error", pair[0], pair[1]))
		}
	}

	if failures > 0 {
		os.Exit(1)
	}
}
