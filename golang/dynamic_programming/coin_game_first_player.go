//go:build ignore

// This problem was asked by Square.
//
// In front of you is a row of N coins, with values v1, v1, ..., vn.
//
// You are asked to play the following game. You and an opponent take turns
// choosing either the first or last coin from the row, removing it from the
// row, and receiving the value of the coin.
//
// Write a program that returns the maximum amount of money you can win with
// certainty, if you move first, assuming your opponent plays optimally

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// floorDiv divides rounding toward negative infinity (Java's Math.floorDiv).
func floorDiv(a, b int64) int64 {
	q := a / b
	if (a%b != 0) && ((a < 0) != (b < 0)) {
		q--
	}
	return q
}

// MaxGuaranteedAmount returns the most the first player can win with certainty.
//
// Work with the score *difference* (mover minus opponent). Let diff[i][j] be the best difference the player to
// move can force on the coins i..j. Taking the left coin gains coins[i] and leaves the opponent the best
// diff[i+1][j] on the rest, so the net is coins[i] - diff[i+1][j]; likewise for the right end:
//
//	diff[i][j] = max(coins[i] - diff[i+1][j], coins[j] - diff[i][j-1])
//
// With total T and optimal difference D, the first player's amount is (T + D) / 2. Only one diagonal band of
// the table is live at a time, so a single 1-D array is enough, filled by growing window length.
//
// Returns 0 for an empty row. Coin values are non-negative int64s (the sum and the differences are
// assumed to fit in an int64).
//
// Time Complexity: O(n^2)
// Space Complexity: O(n)
func MaxGuaranteedAmount(coins []int64) int64 {
	n := len(coins)
	if n == 0 {
		return 0
	}

	diff := append([]int64(nil), coins...) // windows of length 1: take the only coin
	for length := 2; length <= n; length++ {
		next := make([]int64, n-length+1)
		for i := range next {
			next[i] = max(coins[i]-diff[i+1], coins[i+length-1]-diff[i])
		}
		diff = next
	}
	var total int64
	for _, c := range coins {
		total += c
	}
	return floorDiv(total+diff[0], 2)
}

// MaxGuaranteedAmountMinimax is an independent oracle: plain recursive minimax over the actual game,
// tracking real scores.
func MaxGuaranteedAmountMinimax(coins []int64) int64 {
	return best(coins, 0, len(coins)-1)
}

func best(coins []int64, i, j int) int64 {
	if i > j {
		return 0
	}
	var total int64
	for k := i; k <= j; k++ {
		total += coins[k]
	}
	// What the mover keeps = this window's total minus what the opponent then gets.
	return max(total-best(coins, i+1, j), total-best(coins, i, j-1))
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
	inputs := [][]int64{
		{1, 2, 3},    // take 3, opponent takes 2, take 1
		{1, 2, 3, 4}, // take 4; the opponent's best answer leaves 6 for me
		{5},
		{},
		{2, 2, 2, 2},
		{4, 4},
		{8, 15, 3, 7}, // take 7, the opponent is forced into 8 or 3 and I take 15
		{1, 100, 1},   // either end gives the opponent the 100, then I take the last 1
		{3, 9, 1, 2},  // take 2: the opponent takes 3 or 1 and I take the 9
	}
	expecteds := []int64{4, 6, 5, 0, 4, 4, 22, 2, 11}

	testNumber := 0
	for i := range inputs {
		testNumber++
		result := MaxGuaranteedAmount(inputs[i])
		check(testNumber, result == expecteds[i],
			fmt.Sprintf("coins=%v | Expected: %d, Got: %d", inputs[i], expecteds[i], result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(40))
	bad := 0
	for round := 0; round < 400; round++ {
		coins := make([]int64, rng.Intn(11))
		for i := range coins {
			coins[i] = int64(rng.Intn(21))
		}
		if MaxGuaranteedAmount(coins) != MaxGuaranteedAmountMinimax(coins) {
			bad++
		}
	}
	check(testNumber, bad == 0, fmt.Sprintf("400 seeded random rows match the recursive minimax | Bad: %d", bad))

	testNumber++
	coins := []int64{1, 2, 3, 4, 5, 6}
	mine := MaxGuaranteedAmount(coins)
	var sum int64
	for _, c := range coins {
		sum += c
	}
	check(testNumber, mine >= sum-mine, fmt.Sprintf("the first player never ends up behind | Got: %d of %d", mine, sum))

	if failures > 0 {
		os.Exit(1)
	}
}
