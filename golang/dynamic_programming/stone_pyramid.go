//go:build ignore

// This problem was asked by Uber.
//
// You have N stones in a row, and would like to create from them a pyramid.
// This pyramid should be constructed such that the height of each stone
// increases by one until reaching the tallest stone, after which the heights
// decrease by one. In addition, the start and end stones of the pyramid
// should each be one stone high.
//
// You can change the height of any stone by paying a cost of 1 unit to lower
// its height by 1, as many times as necessary. Given this information,
// determine the lowest cost method to produce this pyramid.
//
// For example, given the stones [1, 1, 3, 3, 2, 1], the optimal solution is
// to pay 2 to create [0, 1, 2, 3, 2, 1].

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

// MinPyramidCost follows the reading of the prompt that matches its example: the finished pyramid is a run of
// consecutive stones with heights 1, 2, ..., H, ..., 2, 1 (start and end stones one high), and every stone
// outside the run is lowered to 0 (the example turns the first stone 1 into 0). A stone can only be lowered, so
// the stone at distance j from the peak needs height at least H - j. The pyramid of peak height H uses exactly
// H^2 units of height, so the cost is sum(stones) - H^2 and the task is to find the largest feasible H.
//
// Two sweeps find it. rise[i] is the tallest ascending staircase 1, 2, ... that can end at stone i:
// rise[i] = min(stones[i], rise[i-1] + 1) (starting from rise[-1] = 0). fall[i] is the same from the right. A
// pyramid of height H peaks at stone i exactly when both are at least H, so H = max over i of
// min(rise[i], fall[i]).
//
// Stone heights must be non-negative (an error is returned otherwise; a nil slice is rejected too, as in the
// Java version's null check). With no positive stone nothing needs paying: the answer is 0. The cost is an
// int64, so sums of many tall stones cannot overflow.
//
// Time Complexity: O(n)
// Space Complexity: O(n)
func MinPyramidCost(stones []int32) (int64, error) {
	if stones == nil {
		return 0, errors.New("stones must not be null")
	}
	for _, s := range stones {
		if s < 0 {
			return 0, errors.New("stone heights must be non-negative integers")
		}
	}
	rise, fall := sweeps(stones)
	var peak int32
	var sum int64
	for i := range stones {
		peak = max(peak, min(rise[i], fall[i]))
		sum += int64(stones[i])
	}
	return sum - int64(peak)*int64(peak), nil
}

// sweeps returns the {rise, fall} staircases described above.
func sweeps(stones []int32) ([]int32, []int32) {
	n := len(stones)
	rise := make([]int32, n)
	for i := 0; i < n; i++ {
		prev := int32(0)
		if i > 0 {
			prev = rise[i-1]
		}
		rise[i] = min(stones[i], prev+1)
	}
	fall := make([]int32, n)
	for i := n - 1; i >= 0; i-- {
		next := int32(0)
		if i+1 < n {
			next = fall[i+1]
		}
		fall[i] = min(stones[i], next+1)
	}
	return rise, fall
}

// PyramidTarget returns the final heights for the best pyramid (the leftmost optimal one), as in the prompt's
// [0, 1, 2, 3, 2, 1].
func PyramidTarget(stones []int32) []int32 {
	n := len(stones)
	rise, fall := sweeps(stones)
	var best int32
	peakIndex := -1
	for i := 0; i < n; i++ {
		height := min(rise[i], fall[i])
		if height > best {
			best = height
			peakIndex = i
		}
	}
	target := make([]int32, n)
	if peakIndex >= 0 {
		for j := -(best - 1); j < best; j++ {
			target[peakIndex+int(j)] = best - max(j, -j)
		}
	}
	return target
}

// MinPyramidCostBruteForce is an independent oracle for small inputs: enumerate EVERY way of lowering the
// stones, keep the results that really are a pyramid (or all zeros), and take the cheapest.
func MinPyramidCostBruteForce(stones []int32) int64 {
	var total int64
	for _, s := range stones {
		total += int64(s)
	}
	best := int64(-1)
	enumerate(stones, make([]int32, len(stones)), 0, total, &best)
	return best
}

func enumerate(stones, heights []int32, index int, total int64, best *int64) {
	if index == len(stones) {
		if isPyramid(heights) {
			var kept int64
			for _, h := range heights {
				kept += int64(h)
			}
			cost := total - kept
			if *best < 0 {
				*best = cost
			} else {
				*best = min(*best, cost)
			}
		}
		return
	}
	for h := int32(0); h <= stones[index]; h++ {
		heights[index] = h
		enumerate(stones, heights, index+1, total, best)
	}
}

func isPyramid(heights []int32) bool {
	nonzero := []int{}
	for i, h := range heights {
		if h != 0 {
			nonzero = append(nonzero, i)
		}
	}
	if len(nonzero) == 0 {
		return true
	}
	first := nonzero[0]
	if nonzero[len(nonzero)-1]-first+1 != len(nonzero) {
		return false // the non-zero stones must be contiguous
	}
	var peak int32
	for _, i := range nonzero {
		peak = max(peak, heights[i])
	}
	if len(nonzero) != int(2*peak-1) {
		return false
	}
	for k := range nonzero {
		d := int32(k) - (peak - 1)
		if heights[first+k] != peak-max(d, -d) {
			return false // exactly 1, 2, .., peak, .., 2, 1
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

func main() {
	prompt, _ := MinPyramidCost([]int32{1, 1, 3, 3, 2, 1})
	check(1, prompt == 2, fmt.Sprintf("prompt example | Expected: 2, Got: %d", prompt))

	shape := PyramidTarget([]int32{1, 1, 3, 3, 2, 1})
	check(2, slices.Equal(shape, []int32{0, 1, 2, 3, 2, 1}),
		fmt.Sprintf("the prompt's final shape | Expected: [0 1 2 3 2 1], Got: %v", shape))

	stonesCases := [][]int32{
		{},
		{0, 0, 0},
		{1},
		{5},       // lower one stone to height 1
		{1, 2, 1}, // already a pyramid
		{1, 2, 3, 2, 1},
		{3, 3, 3},       // best is 1, 2, 1: 4 of the 9 units are kept
		{1, 1, 1, 1},    // H = 1: only a single stone of height 1 survives
		{4, 4, 4, 4, 4}, // best is 1,2,3,2,1 = 9 units of 20
		{1, 5, 1},       // lower the 5 to 2: the pyramid 1, 2, 1
		{2, 2},          // 1, 2 is not a pyramid (it must come back down): one stone of height 1
	}
	expecteds := []int64{0, 0, 0, 4, 0, 0, 5, 3, 11, 3, 3}
	number := 2
	for i := range stonesCases {
		number++
		stones := stonesCases[i]
		result, err := MinPyramidCost(stones)
		var maxStone int32
		for _, s := range stones {
			maxStone = max(maxStone, s)
		}
		oracleText := "null"
		oracleOK := true
		if len(stones) <= 5 && maxStone <= 5 {
			oracle := MinPyramidCostBruteForce(stones)
			oracleText = fmt.Sprint(oracle)
			oracleOK = oracle == expecteds[i]
		}
		ok := err == nil && result == expecteds[i] && oracleOK
		check(number, ok, fmt.Sprintf("stones=%v | Expected: %d, Got: %d, brute force: %s", stones, expecteds[i],
			result, oracleText))
	}

	number++
	// The Python cases 1.5 and "a" (non-integers) cannot be expressed with []int32; extremes and nil stand in.
	invalid := [][]int32{{-1, 2}, {math.MinInt32}, nil}
	errs := []string{}
	for _, bad := range invalid {
		if _, err := MinPyramidCost(bad); err == nil {
			errs = append(errs, fmt.Sprint(bad))
		}
	}
	check(number, len(errs) == 0,
		fmt.Sprintf("negative heights and a nil slice return an error | Accepted: %v", errs))

	number++
	rng := rand.New(rand.NewSource(113))
	bad := []string{}
	for round := 0; round < 600; round++ {
		stones := make([]int32, rng.Intn(7))
		for i := range stones {
			stones[i] = int32(rng.Intn(5))
		}
		target := PyramidTarget(stones)
		cost, err := MinPyramidCost(stones)
		var targetSum, stoneSum int64
		legal := true
		for i := range stones {
			targetSum += int64(target[i])
			stoneSum += int64(stones[i])
			legal = legal && target[i] <= stones[i]
		}
		if err != nil || cost != MinPyramidCostBruteForce(stones) || stoneSum-targetSum != cost || !legal {
			bad = append(bad, fmt.Sprint(stones))
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("600 seeded random rows match exhaustive search, and the target shape "+
		"is a legal lowering with that cost | Bad: %v", bad[:min(2, len(bad))]))

	number++
	big := make([]int32, 200001)
	for i := range big {
		big[i] = 1000000
	}
	bigCost, err := MinPyramidCost(big)
	check(number, err == nil && bigCost == 200001*1000000-100001*100001,
		"200001 tall stones: the pyramid peaks at 100001, so the cost is sum - 100001^2")

	if failures > 0 {
		os.Exit(1)
	}
}
