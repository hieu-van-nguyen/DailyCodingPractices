//go:build ignore

// This problem was asked by Google.
//
// Find the minimum number of coins required to make n cents.
//
// You can use standard American denominations, that is, 1c, 5c, 10c, and
// 25c.
//
// For example, given n = 16, return 3 since we can make it with a 10c, a
// 5c, and a 1c.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
)

// UsCoins are the standard American denominations: 1c, 5c, 10c and 25c.
var UsCoins = []int{1, 5, 10, 25}

// ErrNegativeAmount is returned when n is negative.
var ErrNegativeAmount = errors.New("n must be non-negative")

// MinCoins is a convenience wrapper using the standard US denominations.
func MinCoins(n int) (int, bool, error) {
	return MinCoinsWith(n, UsCoins)
}

// MinCoinsWith is the classic coin-change DP: best[a] is the fewest coins summing to a, and
// best[a] = 1 + min(best[a - c]) over coins c <= a. Works for any coin system. (For the standard US
// denominations a greedy "largest coin first" is also optimal, but greedy fails for other systems, e.g. coins
// {1, 3, 4} and n = 6; the DP does not.)
//
// Returns ok=false (Java's null) if n cannot be made (impossible only for coin sets without a 1c coin). A
// negative n returns ErrNegativeAmount. Coins that are not positive are ignored.
//
// Time Complexity: O(n * len(coins))
// Space Complexity: O(n)
func MinCoinsWith(n int, coins []int) (int, bool, error) {
	if n < 0 {
		return 0, false, ErrNegativeAmount
	}

	const unreachable = math.MaxInt32
	best := make([]int, n+1)
	for amount := 1; amount <= n; amount++ {
		best[amount] = unreachable
		for _, coin := range coins {
			if coin > 0 && coin <= amount && best[amount-coin] != unreachable &&
				best[amount-coin]+1 < best[amount] {
				best[amount] = best[amount-coin] + 1
			}
		}
	}
	if best[n] == unreachable {
		return 0, false, nil
	}
	return best[n], true, nil
}

// MinCoinsGreedyUs is greedy, valid only for the US denominations; used as a cross-check.
func MinCoinsGreedyUs(n int) int {
	count := 0
	for i := len(UsCoins) - 1; i >= 0; i-- {
		count += n / UsCoins[i]
		n %= UsCoins[i]
	}
	return count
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

// show renders an optional result the way Java prints an Integer (null when absent).
func show(v int, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprint(v)
}

func main() {
	testCases := [][2]int{
		{16, 3},
		{0, 0},
		{1, 1},
		{4, 4},
		{25, 1},
		{30, 2},
		{99, 9}, // 3 quarters + 2 dimes + 4 pennies
		{41, 4}, // 25 + 10 + 5 + 1
	}

	testNumber := 0
	for _, tc := range testCases {
		testNumber++
		result, ok, _ := MinCoins(tc[0])
		check(testNumber, ok && result == tc[1], fmt.Sprintf("minCoins(%d) | Expected: %d, Got: %s",
			tc[0], tc[1], show(result, ok)))
	}

	// A system where greedy is wrong: 6 = 3 + 3 (2 coins), greedy gives 4 + 1 + 1 (3).
	testNumber++
	result, ok, _ := MinCoinsWith(6, []int{1, 3, 4})
	check(testNumber, ok && result == 2, fmt.Sprintf("coins (1, 3, 4), n=6 where greedy fails | Expected: 2, Got: %s",
		show(result, ok)))

	testNumber++
	result, ok, _ = MinCoinsWith(7, []int{2, 4})
	check(testNumber, !ok, fmt.Sprintf("unreachable amount | Expected: null, Got: %s", show(result, ok)))

	testNumber++
	rng := rand.New(rand.NewSource(5))
	var mismatches []int
	for round := 0; round < 200; round++ {
		n := rng.Intn(501)
		dp, ok, _ := MinCoins(n)
		if !ok || dp != MinCoinsGreedyUs(n) {
			mismatches = append(mismatches, n)
		}
	}
	check(testNumber, len(mismatches) == 0, fmt.Sprintf("DP matches greedy on 200 seeded random US amounts | Mismatches: %v",
		mismatches[:min(5, len(mismatches))]))

	testNumber++
	if _, _, err := MinCoins(-1); err == nil {
		check(testNumber, false, "n=-1 | Expected: error, Got: no error")
	} else {
		check(testNumber, errors.Is(err, ErrNegativeAmount), "n=-1 returns an error (Java: IllegalArgumentException)")
	}

	if failures > 0 {
		os.Exit(1)
	}
}
