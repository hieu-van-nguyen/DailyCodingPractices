//go:build ignore

// This problem was asked by WeWork.
//
// You are given an array of integers representing coin denominations and a total amount of money.
//
// Write a function to compute the fewest number of coins needed to make up that amount. If it is not possible to make that amount, return nil.
//
// For example, given an array of [1, 5, 10] and an amount 56, return 7 since we can use 5 dimes, 1 nickel, and 1 penny.
//
// Given an array of [5, 8] and an amount 15, return 3 since we can use 5 5-cent coins

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

var (
	errNegativeAmount = errors.New("amount must be a non-negative integer")
	errBadCoin        = errors.New("coin denominations must be positive integers")
)

// FewestCoins returns the fewest coins needed to make amount, or nil when it cannot be made.
//
// Classic unbounded-coin DP. best[a] is the fewest coins that sum to a: best[0] = 0 and
// best[a] = 1 + min(best[a - c]) over coins c <= a with best[a - c] defined. Amounts that no combination
// reaches stay unreachable (-1 internally). A greedy "largest coin first" is NOT enough in general (coins
// [1, 3, 4] and amount 6 needs 3 + 3, not 4 + 1 + 1), so the table is used. Returns nil when the amount
// cannot be made (for [5, 8] and 12, say).
//
// coins must be positive integers (duplicates are harmless); the amount a non-negative integer, otherwise
// an error is returned. Amount 0 needs 0 coins. (Python's checks for floats, strings and booleans
// are unexpressible in Go: the parameter types already rule them out.)
//
// Time Complexity: O(amount * number of coins)
// Space Complexity: O(amount)
func FewestCoins(coins []int, amount int) (*int, error) {
	if amount < 0 {
		return nil, errNegativeAmount
	}
	denominations := slices.Clone(coins)
	slices.Sort(denominations)
	denominations = slices.Compact(denominations)
	for _, c := range denominations {
		if c <= 0 {
			return nil, errBadCoin
		}
	}
	best := make([]int, amount+1)
	for i := range best {
		best[i] = -1
	}
	best[0] = 0
	for target := 1; target <= amount; target++ {
		for _, coin := range denominations {
			if coin > target {
				break
			}
			previous := best[target-coin]
			if previous != -1 && (best[target] == -1 || previous+1 < best[target]) {
				best[target] = previous + 1
			}
		}
	}
	if best[amount] == -1 {
		return nil, nil
	}
	return &best[amount], nil
}

// FewestCoinsByBfs is an independent oracle: breadth-first search over running totals; the first time
// the amount is reached is the fewest coins.
func FewestCoinsByBfs(coins []int, amount int) *int {
	seen := map[int64]struct{}{0: {}}
	queue := [][2]int64{{0, 0}}
	for head := 0; head < len(queue); head++ {
		state := queue[head]
		total, used := state[0], state[1]
		if total == int64(amount) {
			result := int(used)
			return &result
		}
		for _, coin := range coins {
			next := total + int64(coin)
			if next <= int64(amount) {
				if _, ok := seen[next]; !ok {
					seen[next] = struct{}{}
					queue = append(queue, [2]int64{next, used + 1})
				}
			}
		}
	}
	return nil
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

func intPtr(v int) *int { return &v }

func equalPtr(a, b *int) bool {
	if a == nil || b == nil {
		return a == b
	}
	return *a == *b
}

func show(p *int) string {
	if p == nil {
		return "null"
	}
	return fmt.Sprint(*p)
}

// fewest drops the error for inputs known to be valid.
func fewest(coins []int, amount int) *int {
	result, _ := FewestCoins(coins, amount)
	return result
}

func main() {
	result := fewest([]int{1, 5, 10}, 56)
	check(1, equalPtr(result, intPtr(7)), "prompt example 1: 56 with [1, 5, 10] | Expected: 7, Got: "+show(result))

	result = fewest([]int{5, 8}, 15)
	check(2, equalPtr(result, intPtr(3)), "prompt example 2: 15 with [5, 8] | Expected: 3, Got: "+show(result))

	coinSets := [][]int{
		{1, 5, 10}, {5, 8}, {5, 8}, {2}, {2}, {1}, {1, 3, 4}, {3, 4, 1}, {186, 419, 83, 408}, {5, 8}, {7, 7, 7}, {}, {},
	}
	amounts := []int{0, 12, 16, 3, 4, 7, 6, 6, 6249, 1, 21, 0, 5}
	expecteds := []*int{intPtr(0), nil, intPtr(2), nil, intPtr(2), intPtr(7), intPtr(2), intPtr(2), intPtr(20), nil, intPtr(3), intPtr(0), nil}
	testNumber := 2
	for i := range coinSets {
		testNumber++
		got := fewest(coinSets[i], amounts[i])
		check(testNumber, equalPtr(got, expecteds[i]) && equalPtr(got, FewestCoinsByBfs(coinSets[i], amounts[i])),
			fmt.Sprintf("coins %v, amount %d | Expected: %s, Got: %s", coinSets[i], amounts[i], show(expecteds[i]), show(got)))
	}

	testNumber++
	// Python also feeds floats, strings and booleans here; those cannot be expressed with int parameters.
	type input struct {
		coins  []int
		amount int
	}
	invalid := []input{{[]int{1, 2}, -1}, {[]int{0, 1}, 3}, {[]int{-2, 1}, 3}}
	accepted := []string{}
	for _, in := range invalid {
		if _, err := FewestCoins(in.coins, in.amount); err == nil {
			accepted = append(accepted, fmt.Sprintf("%v/%d", in.coins, in.amount))
		}
	}
	check(testNumber, len(accepted) == 0, fmt.Sprintf("negative amounts and non-positive coins return an error | Accepted: %v", accepted))

	testNumber++
	rng := rand.New(rand.NewSource(188))
	bad := 0
	impossible := 0
	for round := 0; round < 1500; round++ {
		coins := make([]int, rng.Intn(5))
		for i := range coins {
			coins[i] = 1 + rng.Intn(12)
		}
		amount := rng.Intn(61)
		got := fewest(coins, amount)
		if got == nil {
			impossible++
		}
		if !equalPtr(got, FewestCoinsByBfs(coins, amount)) {
			bad++
		}
	}
	check(testNumber, bad == 0 && impossible > 100,
		fmt.Sprintf("1500 seeded random cases (%d impossible) match breadth-first search | Bad: %d", impossible, bad))

	testNumber++
	check(testNumber, equalPtr(fewest([]int{1, 5, 10, 25, 50, 100}, 100_000), intPtr(1000)) &&
		fewest([]int{2, 4}, 99_999) == nil,
		"amounts of 100000 run in O(amount * coins)")

	testNumber++
	// Java-only: a coin as large as Integer.MAX_VALUE must neither overflow nor be wrongly used.
	check(testNumber, fewest([]int{math.MaxInt32}, 10) == nil &&
		equalPtr(fewest([]int{math.MaxInt32, 3}, 9), intPtr(3)) &&
		equalPtr(FewestCoinsByBfs([]int{math.MaxInt32, 3}, 9), intPtr(3)),
		"extreme coin values (Integer.MAX_VALUE) are handled without overflow")

	if failures > 0 {
		os.Exit(1)
	}
}
