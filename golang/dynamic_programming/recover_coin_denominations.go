//go:build ignore

// This problem was asked by Snapchat.
//
// You are given an array of length N, where each element i represents the
// number of ways we can produce i units of change. For example, [1, 0, 1, 1,
// 2] would indicate that there is only one way to make 0, 2, or 3 units, and
// two ways of making 4 units.
//
// Given such an array, determine the denominations that must be in use. In
// the case above, for example, there must be coins with value 2, 3, and 4

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"sort"
)

var errOverflow = errors.New("int64 overflow")

// addExact mirrors Java's Math.addExact for int64: ok is false on overflow.
func addExact(a, b int64) (int64, bool) {
	if (b > 0 && a > math.MaxInt64-b) || (b < 0 && a < math.MinInt64-b) {
		return 0, false
	}
	return a + b, true
}

// WaysFromCoins is the forward direction: ways[i] = number of combinations of the coins (each usable any number
// of times, order not mattering) that sum to i, for i = 0..n-1. Classic unbounded coin-change counting. For n
// below 1 the result is still [1] (the Python [1] + [0] * (n - 1) behaves the same way). Coins must be positive;
// counts that overflow an int64 return an error.
//
// Time Complexity: O(coins * n)
// Space Complexity: O(n)
func WaysFromCoins(coins []int, n int) ([]int64, error) {
	ways := make([]int64, max(n, 1))
	ways[0] = 1
	for _, coin := range coins {
		if coin < 1 {
			return nil, errors.New("coins must be positive")
		}
		for amount := coin; amount < n; amount++ {
			sum, ok := addExact(ways[amount], ways[amount-coin])
			if !ok {
				return nil, errOverflow
			}
			ways[amount] = sum
		}
	}
	return ways, nil
}

// RecoverDenominations runs the coin-change DP in reverse. Keep current, the ways array produced by the coins
// found so far (starting with only 'one way to make 0'). Sweep amounts upwards; at amount i:
//   - if current[i] == ways[i], no coin of value i is needed;
//   - if current[i] < ways[i], the shortfall can only be explained by a coin worth exactly i (it adds one way to
//     make i: the coin by itself), so i is a denomination: add it to current with the usual unbounded update;
//   - if current[i] > ways[i], no set of coins fits: error.
//
// Smaller coins are always settled before larger amounts are examined, so each decision is forced. At the end
// current must equal ways exactly (e.g. a shortfall of 2 at one amount is impossible: a single new coin only
// adds 1), otherwise an error is returned.
//
// The denominations of a valid array are unique. For [1, 0, 1, 1, 2] the answer is [2, 3, 4]. ways[0] must be 1
// (one way, using no coins), and the array must not be empty (or nil). A count that would overflow an int64 can
// never equal the (int64) target, so it is reported as an invalid array as well.
//
// Time Complexity: O(N * D), D = number of denominations found (at most N)
// Space Complexity: O(N)
func RecoverDenominations(ways []int64) ([]int, error) {
	if len(ways) == 0 || ways[0] != 1 {
		return nil, errors.New("ways[0] must be 1: there is exactly one way to make 0")
	}
	for _, w := range ways {
		if w < 0 {
			return nil, errors.New("counts must be non-negative integers")
		}
	}
	notValid := errors.New("the array is not the ways-to-make-change of any set of coins")
	n := len(ways)
	current := make([]int64, n)
	current[0] = 1
	coins := []int{}
	for amount := 1; amount < n; amount++ {
		if current[amount] > ways[amount] {
			return nil, fmt.Errorf("no coin set gives %d ways to make %d", ways[amount], amount)
		}
		if current[amount] < ways[amount] {
			coins = append(coins, amount)
			for total := amount; total < n; total++ {
				sum, ok := addExact(current[total], current[total-amount])
				if !ok {
					return nil, notValid
				}
				current[total] = sum
			}
		}
	}
	if !slices.Equal(current, ways) {
		return nil, notValid
	}
	return coins, nil
}

// DenominationsBySubsets is an independent oracle for small arrays: try every subset of the values 1..N-1 as a
// coin set, compute its ways array going forward, and return the subsets that match (there is at most one).
func DenominationsBySubsets(ways []int64) [][]int {
	n := len(ways)
	matches := [][]int{}
	values := max(n-1, 0)
	for mask := 0; mask < (1 << values); mask++ {
		coins := []int{}
		for bit := 0; bit < values; bit++ {
			if mask&(1<<bit) != 0 {
				coins = append(coins, bit+1)
			}
		}
		forward, err := WaysFromCoins(coins, n)
		if err == nil && slices.Equal(forward, ways) {
			matches = append(matches, coins)
		}
	}
	return matches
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

func mustWays(coins []int, n int) []int64 {
	w, err := WaysFromCoins(coins, n)
	if err != nil {
		panic(err)
	}
	return w
}

func main() {
	prompt, _ := RecoverDenominations([]int64{1, 0, 1, 1, 2})
	check(1, slices.Equal(prompt, []int{2, 3, 4}), fmt.Sprintf("prompt example | Expected: [2 3 4], Got: %v", prompt))
	check(2, slices.Equal(mustWays([]int{2, 3, 4}, 5), []int64{1, 0, 1, 1, 2}),
		"going forward from [2, 3, 4] gives the prompt's array back")

	waysCases := [][]int64{
		{1},
		{1, 1},
		{1, 1, 1, 1, 1}, // only pennies: one way to make anything
		{1, 1, 2, 2, 3, 3},
		{1, 0, 1, 0, 1, 0, 1},
		{1, 1, 2, 3, 4, 5, 7, 8, 10, 12, 14}, // partitions into parts of size at most 3
	}
	expecteds := [][]int{{}, {1}, {1}, {1, 2}, {2}, {1, 2, 3}}
	number := 2
	for i := range waysCases {
		number++
		result, err := RecoverDenominations(waysCases[i])
		forward := mustWays(result, len(waysCases[i]))
		check(number, err == nil && slices.Equal(result, expecteds[i]) && slices.Equal(forward, waysCases[i]),
			fmt.Sprintf("ways=%v | Expected: %v, Got: %v", waysCases[i], expecteds[i], result))
	}

	number++
	// The Python case [1, 0.5] (a non-integer count) cannot be expressed with []int64; nil stands in for it.
	invalid := [][]int64{{}, {0}, {2}, {1, 2}, {1, 0, 0, 2}, {1, 3, 3}, {1, -1}, nil}
	errs := []string{}
	for _, bad := range invalid {
		if _, err := RecoverDenominations(bad); err == nil {
			errs = append(errs, fmt.Sprint(bad))
		}
	}
	check(number, len(errs) == 0,
		fmt.Sprintf("arrays no coin set can produce return an error | Accepted: %v", errs))

	number++
	rng := rand.New(rand.NewSource(129))
	bad := []string{}
	for round := 0; round < 500; round++ {
		n := 1 + rng.Intn(30)
		coins := []int{}
		if n > 1 {
			pool := []int{}
			for v := 1; v < n; v++ {
				pool = append(pool, v)
			}
			rng.Shuffle(len(pool), func(i, j int) { pool[i], pool[j] = pool[j], pool[i] })
			size := rng.Intn(min(5, n-1) + 1)
			coins = append(coins, pool[:size]...)
			sort.Ints(coins)
		}
		ways := mustWays(coins, n)
		// only coins that fit below n leave a trace in the first n entries; all of them do here
		got, err := RecoverDenominations(ways)
		if err != nil || !slices.Equal(got, coins) {
			bad = append(bad, fmt.Sprintf("%v n=%d", coins, n))
		}
	}
	check(number, len(bad) == 0,
		fmt.Sprintf("500 seeded random coin sets: generate the ways array, recover the coins exactly | Bad: %v",
			bad[:min(2, len(bad))]))

	number++
	badArrays := []string{}
	validCount := 0
	invalidCount := 0
	for round := 0; round < 1500; round++ {
		n := 1 + rng.Intn(8)
		ways := make([]int64, n)
		ways[0] = 1
		for i := 1; i < n; i++ {
			ways[i] = int64(rng.Intn(4))
		}
		oracle := DenominationsBySubsets(ways)
		result, err := RecoverDenominations(ways)
		accepted := err == nil
		if accepted {
			validCount++
		} else {
			invalidCount++
		}
		if (len(oracle) == 0 && accepted) || (len(oracle) > 0 && (!accepted || !slices.Equal(oracle[0], result))) ||
			len(oracle) > 1 {
			badArrays = append(badArrays, fmt.Sprint(ways))
		}
	}
	ok := len(badArrays) == 0 && validCount > 100 && invalidCount > 100
	check(number, ok, fmt.Sprintf("1500 seeded random small arrays: accepted exactly when some coin set produces "+
		"them, with the same answer as trying every subset (%d valid, %d not) | Bad: %v", validCount, invalidCount,
		badArrays[:min(2, len(badArrays))]))

	if failures > 0 {
		os.Exit(1)
	}
}
