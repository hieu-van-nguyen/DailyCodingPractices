//go:build ignore

// This problem was asked by Google.
//
// The game of Nim is played as follows. Starting with three heaps, each
// containing a variable number of items, two players take turns removing one
// or more items from a single pile. The player who eventually is forced to
// take the last stone loses. For example, if the initial heap sizes are 3, 4,
// and 5, a game could be played as shown below:
//
//   A  |  B  |  C
// -----------------
//   3  |  4  |  5
//   3  |  1  |  3
//   3  |  1  |  3
//   0  |  1  |  3
//   0  |  1  |  0
//   0  |  0  |  0
//
// In other words, to start, the first player takes three items from pile B.
// The second player responds by removing two stones from pile C. The game
// continues in this way until player one takes last stone and loses.
//
// Given a list of non-zero starting values [a, b, c], and assuming optimal
// play, determine whether the first player has a forced win.

package main

import (
	"errors"
	"fmt"
	"os"
	"slices"
)

// FirstPlayerWins: this is the MISERE form of Nim (taking the last stone loses), whose solution is the classic
// Bouton / Sprague-Grundy result with one exception:
//   - if some heap has two or more stones, play exactly as in normal Nim: the player to move wins iff the
//     XOR of the heap sizes is non-zero (move to a position with XOR 0 and, at the end, leave an odd number of
//     single-stone heaps);
//   - if every heap has at most one stone, the players are forced to alternate taking single stones, so the
//     player to move wins iff the number of one-stone heaps is EVEN (the opponent is then the one left with the
//     last stone).
//
// An all-empty position counts as a win for the player to move, because the previous player just took the
// last stone and lost. Works for any number of heaps, not only three; empty heaps are allowed. A negative
// heap size returns an error (the Python non-integer checks have no Go counterpart).
//
// Time Complexity: O(number of heaps)
// Space Complexity: O(1)
func FirstPlayerWins(heaps []int) (bool, error) {
	for _, h := range heaps {
		if h < 0 {
			return false, errors.New("heap sizes must be non-negative integers")
		}
	}
	allAtMostOne := true
	var sum int64
	for _, h := range heaps {
		if h > 1 {
			allAtMostOne = false
		}
		sum += int64(h)
	}
	if allAtMostOne {
		return sum%2 == 0, nil
	}
	xor := 0
	for _, h := range heaps {
		xor ^= h
	}
	return xor != 0, nil
}

// FirstPlayerWinsBySearch is an independent oracle: exhaustive minimax over every position (memoised, order of
// heaps ignored).
func FirstPlayerWinsBySearch(heaps []int) bool {
	return wins(sortedKey(heaps), map[string]bool{})
}

func sortedKey(heaps []int) []int {
	key := slices.Clone(heaps)
	slices.Sort(key)
	return key
}

func wins(state []int, memo map[string]bool) bool {
	memoKey := fmt.Sprint(state)
	if cached, ok := memo[memoKey]; ok {
		return cached
	}
	total := 0
	for _, h := range state {
		total += h
	}
	result := false
	if total == 0 {
		result = true // the opponent just took the last stone
	} else {
	outer:
		for i := range state {
			size := state[i]
			for take := 1; take <= size; take++ {
				after := slices.Clone(state)
				after[i] = size - take
				if !wins(sortedKey(after), memo) {
					result = true
					break outer
				}
			}
		}
	}
	memo[memoKey] = result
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

// forEachPosition calls visit for every heap vector of the given length with entries in [0, maxSize].
func forEachPosition(length, maxSize int, visit func([]int)) {
	heaps := make([]int, length)
	for {
		visit(slices.Clone(heaps))
		i := length - 1
		for i >= 0 && heaps[i] == maxSize {
			heaps[i] = 0
			i--
		}
		if i < 0 {
			return
		}
		heaps[i]++
	}
}

// mustWin is FirstPlayerWins for inputs known to be valid.
func mustWin(heaps []int) bool {
	result, _ := FirstPlayerWins(heaps)
	return result
}

func firstN(list []string, count int) []string {
	return list[:min(count, len(list))]
}

func main() {
	first := mustWin([]int{3, 4, 5})
	check(1, first, fmt.Sprintf("the prompt's heaps: XOR is 2, so the first player can win | Expected: true, Got: %t", first))

	testCases := []struct {
		heaps    []int
		expected bool
	}{
		{[]int{1}, false},   // forced to take the only (last) stone
		{[]int{2}, true},    // take one, leaving the opponent the last stone
		{[]int{1, 1}, true}, // take one; the opponent must take the last
		{[]int{1, 1, 1}, false},
		{[]int{2, 2}, false}, // XOR 0
		{[]int{1, 2}, true},
		{[]int{1, 1, 2}, true}, // XOR is 2 (non-zero): win by taking the whole big heap, leaving 1, 1
		{[]int{3, 3}, false},
		{[]int{1, 2, 3}, false},
		{[]int{4, 5, 6}, true},
		{[]int{7}, true},
		{[]int{2, 1, 1}, true},
	}
	number := 1
	for _, testCase := range testCases {
		number++
		result := mustWin(testCase.heaps)
		oracle := FirstPlayerWinsBySearch(testCase.heaps)
		check(number, result == testCase.expected && oracle == testCase.expected,
			fmt.Sprintf("heaps=%v | Expected: %t, Got: %t, search says: %t", testCase.heaps, testCase.expected, result, oracle))
	}

	number++
	bad := []string{}
	for count := 1; count < 5; count++ {
		forEachPosition(count, 4, func(heaps []int) {
			if mustWin(heaps) != FirstPlayerWinsBySearch(heaps) {
				bad = append(bad, fmt.Sprint(heaps))
			}
		})
	}
	check(number, len(bad) == 0, fmt.Sprintf("every position of 1-4 heaps of size 0-4 (the formula equals full minimax) | Bad: %v", firstN(bad, 3)))

	number++
	bad7 := []string{}
	forEachPosition(7, 2, func(heaps []int) {
		if mustWin(heaps) != FirstPlayerWinsBySearch(heaps) {
			bad7 = append(bad7, fmt.Sprint(heaps))
		}
	})
	check(number, len(bad7) == 0, fmt.Sprintf("every position of 7 heaps of size 0-2, where the single-stone rule matters most"+
		" | Bad: %v", firstN(bad7, 3)))

	number++
	badOrder := []string{}
	for _, h := range [][]int{{3, 4, 5}, {1, 2, 3}, {5, 5, 1}, {0, 0, 6}} {
		reversed := slices.Clone(h)
		slices.Reverse(reversed)
		if mustWin(h) != mustWin(reversed) {
			badOrder = append(badOrder, fmt.Sprint(h))
		}
	}
	check(number, len(badOrder) == 0, fmt.Sprintf("the order of the heaps does not matter | Bad: %v", badOrder))

	// Python checks that negative, fractional and non-numeric sizes raise ValueError; Go's []int type rules
	// out the latter two, so only the negative sizes are checked here.
	number++
	errs := []string{}
	for _, heaps := range [][]int{{-1, 2}, {2, -1}, {-1 << 31}} {
		if _, err := FirstPlayerWins(heaps); err == nil {
			errs = append(errs, fmt.Sprint(heaps))
		}
	}
	check(number, len(errs) == 0, fmt.Sprintf("negative sizes return an error | Accepted: %v", errs))

	if failures > 0 {
		os.Exit(1)
	}
}
