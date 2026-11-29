//go:build ignore

// This problem was asked by Facebook.
//
// Given a array of numbers representing the stock prices of a company in
// chronological order, write a function that calculates the maximum profit
// you could have made from buying and selling that stock once. You must
// buy before you can sell it.
//
// For example, given [9, 11, 8, 5, 7, 10], you should return 5, since you
// could buy the stock at 5 dollars and sell it at 10 dollars.

package main

import (
	"fmt"
	"os"
)

// MaxProfit is a single pass tracking the lowest price seen so far; at each day, the best possible profit
// from selling today is today's price minus that running minimum. No future information is needed to know
// the best buy point up to any given day. An empty slice (or one that never rises) gives 0, meaning no
// trade. Go's int is 64-bit, so differences of extreme 32-bit prices cannot overflow.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func MaxProfit(prices []int) int {
	if len(prices) == 0 {
		return 0
	}

	minPriceSoFar := prices[0]
	bestProfit := 0

	for i := 1; i < len(prices); i++ {
		bestProfit = max(bestProfit, prices[i]-minPriceSoFar)
		minPriceSoFar = min(minPriceSoFar, prices[i])
	}

	return bestProfit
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
	inputs := [][]int{
		{9, 11, 8, 5, 7, 10},
		{},
		{5},
		{7, 6, 5, 4, 3}, // strictly decreasing, never profitable
		{1, 2, 3, 4, 5}, // strictly increasing, buy first sell last
		{3, 3, 3},       // no movement
	}
	expected := []int{5, 0, 0, 0, 4, 0}

	for i := range inputs {
		result := MaxProfit(inputs[i])
		check(i+1, result == expected[i],
			fmt.Sprintf("Input: %v | Expected: %d, Got: %d", inputs[i], expected[i], result))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
