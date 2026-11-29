//go:build ignore

// This problem was asked by Zillow.
//
// Let's define a "sevenish" number to be one which is either a power of 7,
// or the sum of unique powers of 7. The first few sevenish numbers are 1, 7,
// 8, 49, and so on. Create an algorithm to find the nth sevenish number

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"os"
	"slices"
)

var errNTooSmall = errors.New("n must be at least 1")

// NthSevenish returns the nth sevenish number. Sevenish numbers are exactly the numbers whose base-7
// digits are all 0 or 1, and they are ordered like binary numbers: choosing which powers of 7 to
// include is choosing a subset, and subsets of {7^0, 7^1, ...} sorted by sum are in the same order as
// the binary numbers that mark them. So the nth sevenish number is the binary representation of n
// reread in base 7: n = 3 is 11 in binary, which gives 7 + 1 = 8; n = 4 is 100 and gives 49.
//
// Counting starts at 1 (the first sevenish number is 1 = 7^0). Returns an error for n < 1. The result
// is a *big.Int because it grows like n^2.8 (about 7^63 for a 63-bit n); n itself may be any *big.Int.
//
// Time Complexity: O(log n) multiplications
// Space Complexity: O(1) extra big numbers
func NthSevenish(n *big.Int) (*big.Int, error) {
	if n.Sign() < 1 {
		return nil, errNTooSmall
	}
	result := big.NewInt(0)
	power := big.NewInt(1)
	seven := big.NewInt(7)
	for bit := 0; bit < n.BitLen(); bit++ {
		if n.Bit(bit) == 1 {
			result.Add(result, power)
		}
		power.Mul(power, seven)
	}
	return result, nil
}

// NthSevenishInt64 is NthSevenish for an int64 n.
func NthSevenishInt64(n int64) (*big.Int, error) {
	return NthSevenish(big.NewInt(n))
}

// SevenishNumbersBruteForce is an independent oracle: scan the integers and keep those whose base-7
// digits are all 0 or 1.
func SevenishNumbersBruteForce(count int) []int64 {
	found := []int64{}
	var candidate int64
	for len(found) < count {
		candidate++
		allZeroOrOne := true
		for rest := candidate; rest > 0; rest /= 7 {
			if rest%7 > 1 {
				allZeroOrOne = false
				break
			}
		}
		if allZeroOrOne {
			found = append(found, candidate)
		}
	}
	return found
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
	testCases := [][2]int64{{1, 1}, {2, 7}, {3, 8}, {4, 49}, {5, 50}, {6, 56}, {7, 57}, {8, 343}}
	number := 0
	for _, testCase := range testCases {
		number++
		result, _ := NthSevenishInt64(testCase[0])
		check(number, result.Cmp(big.NewInt(testCase[1])) == 0,
			fmt.Sprintf("n=%d | Expected: %d, Got: %s", testCase[0], testCase[1], result))
	}

	number++
	expected := SevenishNumbersBruteForce(100)
	result := []int64{}
	for n := int64(1); n <= 100; n++ {
		v, _ := NthSevenishInt64(n)
		result = append(result, v.Int64()) // fits: the 100th is far below 2^63
	}
	mismatch := "none"
	for i := 0; i < 100; i++ {
		if result[i] != expected[i] {
			mismatch = fmt.Sprintf("(%d, %d)", result[i], expected[i])
			break
		}
	}
	check(number, slices.Equal(result, expected), "the first 100 match a scan of the integers | First mismatch: "+mismatch)

	number++
	sixtyOnes := new(big.Int).Exp(big.NewInt(7), big.NewInt(60), nil)
	sixtyOnes.Sub(sixtyOnes, big.NewInt(1))
	sixtyOnes.Quo(sixtyOnes, big.NewInt(6))
	n60 := new(big.Int).Lsh(big.NewInt(1), 60)
	n60.Sub(n60, big.NewInt(1))
	got, _ := NthSevenish(n60)
	check(number, got.Cmp(sixtyOnes) == 0, "n = 2^60 - 1 is the sum of the first 60 powers of 7")

	number++
	if _, err := NthSevenishInt64(0); err == nil {
		check(number, false, "n = 0 | Expected: error")
	} else {
		check(number, true, "n = 0 returns an error")
	}

	// The largest int64 n still works (result needs big.Int) and negative n is rejected too.
	number++
	_, err := NthSevenishInt64(-5)
	negativeRejected := err != nil
	sixtyThreeOnes := new(big.Int).Exp(big.NewInt(7), big.NewInt(63), nil)
	sixtyThreeOnes.Sub(sixtyThreeOnes, big.NewInt(1))
	sixtyThreeOnes.Quo(sixtyThreeOnes, big.NewInt(6))
	maxResult, _ := NthSevenishInt64(math.MaxInt64)
	check(number, negativeRejected && maxResult.Cmp(sixtyThreeOnes) == 0,
		"n = -5 is rejected; n = math.MaxInt64 (63 one-bits) gives the sum of the first 63 powers of 7")

	if failures > 0 {
		os.Exit(1)
	}
}
