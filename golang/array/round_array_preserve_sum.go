//go:build ignore

// This problem was asked by Airbnb.
//
// You are given an array X of floating-point numbers x1, x2, ... xn. These can
// be rounded up or down to create a corresponding array Y of integers y1, y2,
// ... yn.
//
// Write an algorithm that finds an appropriate Y array with the following
// properties:
//
// The rounded sums of both arrays should be equal.
// The absolute pairwise difference between elements is minimized. In other
// words, |x1- y1| + |x2- y2| + ... + |xn- yn| should be as small as possible.
// For example, suppose your input is [1.3, 2.3, 4.4]. In this case you cannot
// do better than [1, 2, 5], which has an absolute difference of |1.3 - 1| +
// |2.3 - 2| + |4.4 - 5| = 1

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"math/rand"
	"os"
	"slices"
)

// Exact rational numbers are *big.Rat (always in lowest terms, positive denominator). They play the role of
// Python's fractions.Fraction: all arithmetic in this file is exact, so binary floating point never causes
// rounding surprises. A float64 is converted exactly via big.Rat.SetFloat64, and test fixtures such as 1/3
// can be built directly with big.NewRat. The helpers below add what big.Rat lacks (floor, ceil, abs).

var half = big.NewRat(1, 2)

// floorRat returns the largest integer not greater than x.
func floorRat(x *big.Rat) *big.Int {
	// big.Int.Div is Euclidean division; with a positive denominator that equals floor division.
	return new(big.Int).Div(x.Num(), x.Denom())
}

// ceilRat returns the smallest integer not less than x.
func ceilRat(x *big.Rat) *big.Int {
	neg := new(big.Rat).Neg(x)
	return new(big.Int).Neg(floorRat(neg))
}

// ratFromInt64 returns the exact value of v.
func ratFromInt64(v int64) *big.Rat {
	return new(big.Rat).SetInt64(v)
}

// ratFromBigInt returns the exact value of v, which must fit in an int64.
func ratFromBigInt(v *big.Int) *big.Rat {
	return new(big.Rat).SetInt(v)
}

// toFractions converts every float64 exactly; NaN and infinities are rejected with an error.
func toFractions(values []float64) ([]*big.Rat, error) {
	result := make([]*big.Rat, len(values))
	for i, v := range values {
		if math.IsNaN(v) || math.IsInf(v, 0) {
			return nil, errors.New("values must be finite numbers")
		}
		result[i] = new(big.Rat).SetFloat64(v)
	}
	return result, nil
}

// RoundPreservingSum rounds each x either down to floor(x) or up to ceil(x). The target is
// sum(Y) = round(sum(X)), halves rounding up (the usual rounding; round-half-even would send halves to the
// even neighbour).
//  1. Start with every element rounded DOWN: sum(floors) is at most the target.
//  2. The shortfall d = target - sum(floors) says how many elements must go UP instead (d is at most the
//     number of non-integers, because the fractional parts add to less than that count).
//  3. Rounding x up instead of down changes the error from frac to 1 - frac, a change of (1 - 2 * frac),
//     which is smallest for the LARGEST fractional parts. So round up the d elements with the biggest
//     fractional parts. Exchanging any chosen element for an unchosen one with a smaller fraction never
//     lowers the total error, so this is optimal.
//
// All arithmetic is done with exact big.Rat values built from the exact value of each float64, so there are
// no rounding surprises from binary floating point. Ties between equal fractions are broken by position
// (earlier first).
//
// Returns the slice Y of int64s. The input must be finite numbers (error otherwise) small enough that their
// floors fit in an int64 (error otherwise).
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func RoundPreservingSum(values []float64) ([]int64, error) {
	exact, err := toFractions(values)
	if err != nil {
		return nil, err
	}
	return RoundPreservingSumExact(exact)
}

// RoundPreservingSumExact is the same algorithm for values that are already exact fractions (e.g. 1/3,
// which no float64 can hold).
func RoundPreservingSumExact(exact []*big.Rat) ([]int64, error) {
	n := len(exact)
	floors := make([]int64, n)
	fractionalParts := make([]*big.Rat, n)
	sum := new(big.Rat)
	floorSum := new(big.Int)
	for i := 0; i < n; i++ {
		floor := floorRat(exact[i])
		if !floor.IsInt64() {
			return nil, errors.New("floor does not fit in an int64")
		}
		floors[i] = floor.Int64()
		fractionalParts[i] = new(big.Rat).Sub(exact[i], ratFromInt64(floors[i]))
		sum.Add(sum, exact[i])
		floorSum.Add(floorSum, floor)
	}
	target := floorRat(new(big.Rat).Add(sum, half))
	diff := new(big.Int).Sub(target, floorSum)
	if !diff.IsInt64() {
		return nil, errors.New("rounding shortfall does not fit in an int")
	}
	extra := int(min(int64(n), diff.Int64()))

	order := make([]int, n)
	for i := range order {
		order[i] = i
	}
	slices.SortFunc(order, func(a, b int) int {
		byFraction := fractionalParts[b].Cmp(fractionalParts[a]) // largest fractional part first
		if byFraction != 0 {
			return byFraction
		}
		return a - b // then earlier position first
	})

	result := slices.Clone(floors)
	for j := 0; j < extra; j++ {
		i := order[j]
		if !exact[i].IsInt() {
			result[i]++
		}
	}
	return result, nil
}

// TotalErrorExact returns the sum of |x - y| over all positions, computed exactly.
func TotalErrorExact(values []*big.Rat, rounded []int64) *big.Rat {
	total := new(big.Rat)
	for i := range values {
		diff := new(big.Rat).Sub(values[i], ratFromInt64(rounded[i]))
		total.Add(total, diff.Abs(diff))
	}
	return total
}

// TotalError is TotalErrorExact for float64 inputs.
func TotalError(values []float64, rounded []int64) (*big.Rat, error) {
	exact, err := toFractions(values)
	if err != nil {
		return nil, err
	}
	return TotalErrorExact(exact, rounded), nil
}

// BestByBruteForceExact is an independent oracle: try every floor/ceil choice for every element, keep the
// choices whose sum equals the rounded sum, and return the smallest total error.
func BestByBruteForceExact(values []*big.Rat) *big.Rat {
	sum := new(big.Rat)
	for _, v := range values {
		sum.Add(sum, v)
	}
	target := floorRat(new(big.Rat).Add(sum, half))
	return bestFrom(values, 0, new(big.Int), new(big.Rat), target)
}

// BestByBruteForce is BestByBruteForceExact for float64 inputs.
func BestByBruteForce(values []float64) (*big.Rat, error) {
	exact, err := toFractions(values)
	if err != nil {
		return nil, err
	}
	return BestByBruteForceExact(exact), nil
}

// bestFrom returns the smallest total error reachable from index on, or nil if no choice hits the target.
func bestFrom(values []*big.Rat, index int, sumSoFar *big.Int, errorSoFar *big.Rat, target *big.Int) *big.Rat {
	if index == len(values) {
		if sumSoFar.Cmp(target) == 0 {
			return errorSoFar
		}
		return nil
	}
	x := values[index]
	down := floorRat(x)
	up := ceilRat(x)
	best := bestFrom(values, index+1, new(big.Int).Add(sumSoFar, down),
		new(big.Rat).Add(errorSoFar, absDiff(x, down)), target)
	other := bestFrom(values, index+1, new(big.Int).Add(sumSoFar, up),
		new(big.Rat).Add(errorSoFar, absDiff(x, up)), target)
	if best == nil || (other != nil && other.Cmp(best) < 0) {
		best = other
	}
	return best
}

// absDiff returns |x - v| exactly.
func absDiff(x *big.Rat, v *big.Int) *big.Rat {
	d := new(big.Rat).Sub(x, ratFromBigInt(v))
	return d.Abs(d)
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
	prompt := []float64{1.3, 2.3, 4.4}
	promptResult, _ := RoundPreservingSum(prompt)
	promptErrorRat, _ := TotalError(prompt, promptResult)
	promptError, _ := promptErrorRat.Float64()
	check(1, slices.Equal(promptResult, []int64{1, 2, 5}) && math.Abs(promptError-1.2) < 1e-9,
		fmt.Sprintf("prompt example: [1, 2, 5], total error 1.2 (the prompt says 1) | Got: %v, error %.4f",
			promptResult, promptError))

	inputs := [][]float64{
		{},
		{2.0, 3.0},
		{0.5, 0.5}, // sum 1: one of the two halves goes up (earlier first)
		{1.4, 1.4}, // sum 2.8 rounds to 3, so one element goes up
		{-1.5, -1.5},
		{0.2, 0.2, 0.2},
		{0.6, 0.6, 0.6},
		{2.5},
	}
	expecteds := [][]int64{
		{}, {2, 3}, {1, 0}, {2, 1}, {-1, -2}, {1, 0, 0}, {1, 1, 0}, {3},
	}
	number := 1
	for i := range inputs {
		number++
		result, err := RoundPreservingSum(inputs[i])
		check(number, err == nil && slices.Equal(result, expecteds[i]),
			fmt.Sprintf("%v | Expected: %v, Got: %v", inputs[i], expecteds[i], result))
	}

	// The Python test draws exact fractions such as 7/3; no float64 holds those, so the exact overloads are used.
	number++
	rng := rand.New(rand.NewSource(159))
	denominators := []int64{1, 2, 3, 4, 10}
	bad := 0
	nontrivial := 0
	for round := 0; round < 1500; round++ {
		values := make([]*big.Rat, rng.Intn(9))
		for i := range values {
			num := int64(rng.Intn(121) - 60)
			values[i] = big.NewRat(num, denominators[rng.Intn(len(denominators))])
		}
		result, err := RoundPreservingSumExact(values)
		sum := new(big.Rat)
		for _, v := range values {
			sum.Add(sum, v)
		}
		target := floorRat(new(big.Rat).Add(sum, half))
		var resultSum int64
		differsFromFloors := false
		withinFloorOrCeil := true
		for i := range values {
			resultSum += result[i]
			fl := floorRat(values[i]).Int64()
			ce := ceilRat(values[i]).Int64()
			differsFromFloors = differsFromFloors || result[i] != fl
			withinFloorOrCeil = withinFloorOrCeil && (result[i] == fl || result[i] == ce)
		}
		if differsFromFloors {
			nontrivial++
		}
		expectedError := new(big.Rat)
		if len(values) > 0 {
			expectedError = BestByBruteForceExact(values)
		}
		if err != nil || big.NewInt(resultSum).Cmp(target) != 0 ||
			TotalErrorExact(values, result).Cmp(expectedError) != 0 || !withinFloorOrCeil {
			bad++
		}
	}
	ok := bad == 0 && nontrivial > 300
	check(number, ok, fmt.Sprintf("1500 seeded random arrays (exact fractions): the sum matches the rounded sum, "+
		"every element goes to its floor or ceiling, and the total error equals the exhaustive minimum "+
		"(%d needed round-ups) | Bad: %d", nontrivial, bad))

	number++
	big50k := make([]float64, 50000)
	for i := range big50k {
		big50k[i] = math.Mod(0.37*float64(i), 1) + float64(i%7)
	}
	rounded, err := RoundPreservingSum(big50k)
	exactSum := new(big.Rat)
	for _, v := range big50k {
		exactSum.Add(exactSum, new(big.Rat).SetFloat64(v))
	}
	var roundedSum int64
	for _, y := range rounded {
		roundedSum += y
	}
	check(number, err == nil && big.NewInt(roundedSum).Cmp(floorRat(new(big.Rat).Add(exactSum, half))) == 0,
		"50000 floats: the rounded sum is preserved")

	if failures > 0 {
		os.Exit(1)
	}
}
