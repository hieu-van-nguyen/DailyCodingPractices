//go:build ignore

// This problem was asked by Affirm.
//
// Given a array of numbers representing the stock prices of a company in
// chronological order, write a function that calculates the maximum profit
// you could have made from buying and selling that stock. You're also given
// a number fee that represents a transaction fee for each buy and sell
// transaction.
//
// You must buy before you can sell the stock, but you can make as many
// transactions as you like.
//
// For example, given [1, 3, 2, 8, 4, 10] and fee = 2, you should return 9,
// since you could buy the stock at 1 dollar, and sell at 8 dollars, and
// then buy it at 4 dollars and sell it at 10 dollars. Since we did two
// transactions, there is a 4 dollar fee, so we have 7 + 6 = 13 profit minus
// 4 dollars of fees.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
)

var errOverflow = errors.New("int64 overflow")

func addExact(a, b int64) (int64, bool) {
	if (b > 0 && a > math.MaxInt64-b) || (b < 0 && a < math.MinInt64-b) {
		return 0, false
	}
	return a + b, true
}

func subtractExact(a, b int64) (int64, bool) {
	if (b < 0 && a > math.MaxInt64+b) || (b > 0 && a < math.MinInt64+b) {
		return 0, false
	}
	return a - b, true
}

// MaxProfitWithFee is a two-state DP, one pass. cash is the best profit while holding no stock, held the best
// profit while holding one (price already paid). The fee is charged once per buy-sell round trip (as the
// prompt's example does: two transactions, a $4 fee), here at the moment of sale:
//
//	cash = max(cash, held + price - fee)    // sell today, or stay out
//	held = max(held, cash - price)          // buy today, or keep holding
//
// held starts as "not available" (the Python uses -infinity) because nothing is owned before day 0; a boolean
// flag plays that role so no sentinel value can overflow. The answer is cash after the last day; because doing
// nothing is allowed, it is never negative. Arithmetic is overflow-checked, so values beyond the int64 range
// return an error rather than silently wrapping.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func MaxProfitWithFee(prices []int64, fee int64) (int64, error) {
	var cash, held int64
	canHold := false
	for _, price := range prices {
		if canHold {
			sum, ok := addExact(held, price)
			if !ok {
				return 0, errOverflow
			}
			sold, ok := subtractExact(sum, fee)
			if !ok {
				return 0, errOverflow
			}
			cash = max(cash, sold)
		}
		buy, ok := subtractExact(cash, price)
		if !ok {
			return 0, errOverflow
		}
		if !canHold || buy > held {
			held = buy
			canHold = true
		}
	}
	return cash, nil
}

// MaxProfitWithFeeBruteForce is an independent oracle: try every do-nothing / buy / sell choice per day (n small).
func MaxProfitWithFeeBruteForce(prices []int64, fee int64) int64 {
	var best int64
	explore(prices, fee, 0, false, 0, &best)
	return best
}

func explore(prices []int64, fee int64, day int, holding bool, profit int64, best *int64) {
	if day == len(prices) {
		if !holding {
			*best = max(*best, profit)
		}
		return
	}
	explore(prices, fee, day+1, holding, profit, best) // do nothing
	if holding {
		explore(prices, fee, day+1, false, profit+prices[day]-fee, best) // sell, pay the fee
	} else {
		explore(prices, fee, day+1, true, profit-prices[day], best) // buy
	}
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
	pricesCases := [][]int64{
		{1, 3, 2, 8, 4, 10},
		{},
		{5},
		{5, 4, 3, 2, 1},     // prices only fall: never trade
		{1, 2, 3, 4, 5},     // one long hold: 5 - 1 - 1
		{1, 3, 7, 5, 10, 3}, // buy 1 sell 7, buy 5 sell 10: 6 + 5 - 3 - 3 + ... see oracle
		{1, 5},              // the fee exceeds the gain
		{1, 4, 1, 4},        // two trips of 3, fee 1 each
		{2, 2, 2},
	}
	fees := []int64{2, 2, 1, 0, 1, 3, 10, 1, 0}
	expecteds := []int64{9, 0, 0, 0, 3, 6, 0, 4, 0}
	number := 0
	for i := range pricesCases {
		number++
		result, err := MaxProfitWithFee(pricesCases[i], fees[i])
		check(number, err == nil && result == expecteds[i], fmt.Sprintf("prices=%v, fee=%d | Expected: %d, Got: %d",
			pricesCases[i], fees[i], expecteds[i], result))
	}

	number++
	rng := rand.New(rand.NewSource(13))
	bad := 0
	for round := 0; round < 300; round++ {
		prices := make([]int64, rng.Intn(9))
		for i := range prices {
			prices[i] = int64(1 + rng.Intn(12))
		}
		fee := int64(rng.Intn(5))
		got, err := MaxProfitWithFee(prices, fee)
		if err != nil || got != MaxProfitWithFeeBruteForce(prices, fee) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("300 seeded random cases match the exhaustive search | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
