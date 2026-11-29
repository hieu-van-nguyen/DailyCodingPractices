//go:build ignore

// This problem was asked by Spotify.
//
// Write a function, ThrowDice(N, faces, total), that determines how many
// ways it is possible to throw N dice with some number of faces each to get a
// specific total.
//
// For example, ThrowDice(3, 6, 7) should equal 15

package main

import (
	"errors"
	"fmt"
	"math/big"
	"os"
)

// ThrowDice counts ordered outcomes (the dice are distinguishable: 1+2 and 2+1 are different throws), which is
// what gives 15 for three six-sided dice summing to 7.
//
// DP over the number of dice: ways[t] = number of ways the dice thrown so far sum to t. One more die adds a
// value 1..faces, so
//
//	new[t] = ways[t-1] + ways[t-2] + ... + ways[t-faces],
//
// a window sum maintained incrementally (add the entering entry, drop the leaving one) instead of re-summed, so
// one die costs O(total) rather than O(total * faces). Sums above total are never needed and are not stored. The
// counts are *big.Int because they grow like faces^n (the tests use 6^60).
//
// n = 0 dice has exactly one way to make a total of 0 and none to make anything else. Returns an error for
// negative n or faces; a negative total has 0 ways. The table holds total + 1 entries.
//
// Time Complexity: O(n * total)
// Space Complexity: O(total)
func ThrowDice(n, faces, total int) (*big.Int, error) {
	if n < 0 || faces < 0 {
		return nil, errors.New("n and faces must not be negative")
	}
	if total < 0 {
		return big.NewInt(0), nil
	}

	ways := make([]*big.Int, total+1)
	for i := range ways {
		ways[i] = big.NewInt(0)
	}
	ways[0] = big.NewInt(1)
	for die := 0; die < n; die++ {
		next := make([]*big.Int, total+1)
		window := big.NewInt(0) // sum of ways[t - faces .. t - 1]
		for t := 0; t <= total; t++ {
			next[t] = new(big.Int).Set(window)
			window.Add(window, ways[t])
			if t-faces >= 0 {
				window.Sub(window, ways[t-faces])
			}
		}
		ways = next
	}
	return ways[total], nil
}

// ThrowDiceBruteForce is an independent oracle: enumerate every outcome (a plain recursion over the dice).
func ThrowDiceBruteForce(n, faces, total int) int64 {
	if n == 0 {
		if total == 0 {
			return 1
		}
		return 0
	}
	var count int64
	for face := 1; face <= faces; face++ {
		count += ThrowDiceBruteForce(n-1, faces, total-face)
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

func mustThrow(n, faces, total int) *big.Int {
	r, err := ThrowDice(n, faces, total)
	if err != nil {
		panic(err)
	}
	return r
}

func main() {
	cases := [][]int{
		{3, 6, 7}, {2, 6, 7}, {1, 6, 3}, {1, 6, 7}, {2, 6, 12}, {2, 6, 13}, {3, 6, 10}, {3, 6, 3}, {3, 6, 18},
		{3, 6, 2}, {4, 6, 14}, {2, 2, 3}, {5, 1, 5}, {0, 6, 0}, {0, 6, 1}, {3, 0, 0}, {2, 6, -1},
	}
	expecteds := []int64{15, 6, 1, 0, 1, 0, 27, 1, 1, 0, 146, 2, 1, 1, 0, 0, 0}
	number := 0
	for i := range cases {
		number++
		result := mustThrow(cases[i][0], cases[i][1], cases[i][2])
		check(number, result.Cmp(big.NewInt(expecteds[i])) == 0, fmt.Sprintf("ThrowDice(%d, %d, %d) | Expected: %d, Got: %s",
			cases[i][0], cases[i][1], cases[i][2], expecteds[i], result))
	}

	number++
	bad := []string{}
	for n := 0; n < 5; n++ {
		for faces := 0; faces < 6; faces++ {
			for total := -1; total < 27; total++ {
				if mustThrow(n, faces, total).Cmp(big.NewInt(ThrowDiceBruteForce(n, faces, total))) != 0 {
					bad = append(bad, fmt.Sprintf("(%d, %d, %d)", n, faces, total))
				}
			}
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("n 0..4, faces 0..5, every total: matches full enumeration | Bad: %v",
		bad[:min(3, len(bad))]))

	number++
	bad = []string{}
	for n := 1; n < 7; n++ {
		for faces := 1; faces < 8; faces++ {
			for total := 0; total < n*faces+3; total++ {
				if mustThrow(n, faces, total).Cmp(mustThrow(n, faces, n*(faces+1)-total)) != 0 {
					bad = append(bad, fmt.Sprintf("(%d, %d, %d)", n, faces, total))
				}
			}
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("symmetry: total t and N*(faces+1) - t have equally many ways | Bad: %v",
		bad[:min(3, len(bad))]))

	number++
	n := 60
	faces := 6
	everything := big.NewInt(0)
	for total := 0; total <= n*faces; total++ {
		everything.Add(everything, mustThrow(n, faces, total))
	}
	expectedAll := new(big.Int).Exp(big.NewInt(int64(faces)), big.NewInt(int64(n)), nil)
	check(number, everything.Cmp(expectedAll) == 0, "60 dice: counts over all totals add up to exactly 6^60")

	number++
	invalidArgs := [][]int{{-1, 6, 3}, {2, -1, 3}}
	for _, args2 := range invalidArgs {
		label := fmt.Sprintf("(%d, %d, %d)", args2[0], args2[1], args2[2])
		if _, err := ThrowDice(args2[0], args2[1], args2[2]); err != nil {
			check(number, true, label+" returns an error")
		} else {
			check(number, false, label+" | Expected: error")
		}
		number++
	}

	if failures > 0 {
		os.Exit(1)
	}
}
