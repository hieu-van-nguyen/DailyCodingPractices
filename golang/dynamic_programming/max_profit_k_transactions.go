//go:build ignore

// This problem was asked by Facebook.
//
// Given an array of numbers representing the stock prices of a company in
// chronological order and an integer k, return the maximum profit you can
// make from k buys and sells. You must buy the stock before you can sell
// it, and you must sell the stock before you can buy it again.
//
// For example, given k = 2 and the array [5, 2, 4, 0, 1], you should
// return 3

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
)

const negInf = math.MinInt64 / 2

// MaxProfit handles "at most k" transactions (fewer is allowed when extra trades would only lose money). Track,
// for each transaction count t, the best cash balance while holding the t-th purchase (buy[t]) and the best
// balance after completing t sales (sell[t]), updating both on every price in order.
//
// Shortcut: with k >= n / 2 (integer division) the limit can't bind (a profitable trade needs at least two
// days), so the answer is simply the sum of every day-over-day price increase. Balances are kept in int64.
//
// Time Complexity: O(n * k), or O(n) when k >= n / 2
// Space Complexity: O(k)
func MaxProfit(k int, prices []int) int64 {
	n := len(prices)
	if k <= 0 || n < 2 {
		return 0
	}

	if k >= n/2 {
		var total int64
		for i := 1; i < n; i++ {
			total += max(0, int64(prices[i])-int64(prices[i-1]))
		}
		return total
	}

	buy := make([]int64, k+1)
	for i := range buy {
		buy[i] = negInf
	}
	sell := make([]int64, k+1)
	for _, p := range prices {
		price := int64(p)
		for t := 1; t <= k; t++ {
			buy[t] = max(buy[t], sell[t-1]-price)
			sell[t] = max(sell[t], buy[t]+price)
		}
	}
	return sell[k]
}

// bruteForce is an independent exhaustive search, used only to cross-check small inputs.
func bruteForce(k int, prices []int) int64 {
	return bestFrom(prices, 0, false, k)
}

func bestFrom(prices []int, day int, holding bool, left int) int64 {
	if day == len(prices) {
		return 0
	}
	result := bestFrom(prices, day+1, holding, left) // do nothing today
	if holding {
		result = max(result, int64(prices[day])+bestFrom(prices, day+1, false, left)) // sell
	} else if left > 0 {
		result = max(result, -int64(prices[day])+bestFrom(prices, day+1, true, left-1)) // buy
	}
	return result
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
	ks := []int{2, 1, 0, 3, 100, 2, 2, 2, 3, 2}
	pricesList := [][]int{
		{5, 2, 4, 0, 1},
		{5, 2, 4, 0, 1},
		{1, 2, 3},
		{},
		{5, 2, 4, 0, 1}, // k far above what's useful
		{1, 2, 3, 4, 5}, // one long climb beats splitting it
		{5, 4, 3, 2, 1}, // always falling -> never trade
		{3, 2, 6, 5, 0, 3},
		{1, 5, 2, 8, 3, 9}, // k >= n / 2: sum of every uptick
		{1, 5, 2, 8, 3, 9}, // k binds: 1 -> 8 and 3 -> 9
	}
	expecteds := []int64{3, 2, 0, 0, 3, 4, 0, 7, 16, 13}

	testNumber := 0
	for i := range ks {
		testNumber++
		result := MaxProfit(ks[i], pricesList[i])
		check(testNumber, result == expecteds[i], fmt.Sprintf("k=%d, prices=%v | Expected: %d, Got: %d",
			ks[i], pricesList[i], expecteds[i], result))
	}

	// Cross-check against the exhaustive search on seeded random inputs.
	testNumber++
	rng := rand.New(rand.NewSource(2024))
	var mismatches []string
	for round := 0; round < 300; round++ {
		prices := make([]int, rng.Intn(9))
		for i := range prices {
			prices[i] = rng.Intn(10)
		}
		k := rng.Intn(5)
		if MaxProfit(k, prices) != bruteForce(k, prices) {
			mismatches = append(mismatches, fmt.Sprintf("k=%d %v", k, prices))
		}
	}
	check(testNumber, len(mismatches) == 0, fmt.Sprintf("300 seeded random cases match exhaustive search | Mismatches: %v",
		mismatches[:min(3, len(mismatches))]))

	testNumber++
	check(testNumber, MaxProfit(1, []int{math.MinInt32, math.MaxInt32, 0, 0}) == 0xFFFFFFFF &&
		MaxProfit(5, []int{0, math.MaxInt32, 0, math.MaxInt32}) == 2*int64(math.MaxInt32),
		"profits beyond the int32 range are computed in int64")

	if failures > 0 {
		os.Exit(1)
	}
}
