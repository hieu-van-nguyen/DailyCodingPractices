//go:build ignore

// This problem was asked by Pivotal.
//
// Write an algorithm that finds the total number of set bits in all integers
// between 1 and N

package main

import (
	"errors"
	"fmt"
	"math/big"
	"math/bits"
	"os"
)

// ErrNegative is returned for a negative N (Java's IllegalArgumentException).
var ErrNegative = errors.New("N must not be negative")

// ErrOverflow is returned when the total does not fit in an int64 (Java's ArithmeticException).
var ErrOverflow = errors.New("the total does not fit in an int64")

// CountSetBitsUpToBig counts bit by bit instead of integer by integer. Bit i of the numbers 0, 1, 2, ... is a
// repeating pattern of 2^i zeros followed by 2^i ones (period 2^(i+1)). Among the n + 1 numbers 0..n:
//   - each COMPLETE period contributes 2^i ones;
//   - the final partial period of r = (n + 1) mod 2^(i+1) numbers contributes max(0, r - 2^i) ones (its
//     first 2^i are zeros).
//
// Summing over every bit position up to the highest set bit of n gives the total. Zero has no set bits, so
// 0..n and 1..n agree.
//
// N = 0 gives 0; a negative N returns ErrNegative. The total grows like
// N * log2(N) / 2, which overflows an int64 for N close to 2^63, so the result is a *big.Int and N may
// be arbitrarily large.
//
// Time Complexity: O(log N) big-integer steps
// Space Complexity: O(1)
func CountSetBitsUpToBig(n *big.Int) (*big.Int, error) {
	if n.Sign() < 0 {
		return nil, ErrNegative
	}
	total := new(big.Int)
	count := new(big.Int).Add(n, big.NewInt(1))
	for bit := 0; bit < n.BitLen(); bit++ {
		half := new(big.Int).Lsh(big.NewInt(1), uint(bit))
		period := new(big.Int).Lsh(half, 1)
		quotient, remainder := new(big.Int).QuoRem(count, period, new(big.Int))
		partial := remainder.Sub(remainder, half)
		if partial.Sign() < 0 {
			partial.SetInt64(0)
		}
		total.Add(total, quotient.Mul(quotient, half))
		total.Add(total, partial)
	}
	return total, nil
}

// CountSetBitsUpTo is the convenience overload for an int64 N (0 to 2^63 - 1). The total is returned as an
// int64, so ErrOverflow is returned when it does not fit (N above about 2^57); use the
// *big.Int version for such values. A negative N returns ErrNegative.
//
// Time Complexity: O(log N)
// Space Complexity: O(1)
func CountSetBitsUpTo(n int64) (int64, error) {
	total, err := CountSetBitsUpToBig(big.NewInt(n))
	if err != nil {
		return 0, err
	}
	if !total.IsInt64() {
		return 0, ErrOverflow
	}
	return total.Int64(), nil
}

// CountSetBitsByRecurrence is an independent oracle for huge N. With 2^k <= n < 2^(k+1): the numbers below 2^k
// hold k * 2^(k-1) set bits in total, the numbers 2^k..n each carry the top bit (n - 2^k + 1 of them), and the
// rest of their bits are those of 0..(n - 2^k).
//
// Time Complexity: O(log N) recursion levels, one per set bit of N
// Space Complexity: O(log N)
func CountSetBitsByRecurrence(n *big.Int) *big.Int {
	if n.Sign() == 0 {
		return new(big.Int)
	}
	k := n.BitLen() - 1
	power := new(big.Int).Lsh(big.NewInt(1), uint(k))
	rest := new(big.Int).Sub(n, power)
	result := new(big.Int).Mul(big.NewInt(int64(k)), new(big.Int).Rsh(power, 1))
	result.Add(result, new(big.Int).Add(rest, big.NewInt(1)))
	return result.Add(result, CountSetBitsByRecurrence(rest))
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

func pow(base int64, exp int64) *big.Int {
	return new(big.Int).Exp(big.NewInt(base), big.NewInt(exp), nil)
}

func firstThree[T any](items []T) []T {
	return items[:min(3, len(items))]
}

func main() {
	testCases := [][2]int64{{0, 0}, {1, 1}, {2, 2}, {3, 4}, {4, 5}, {7, 12}, {8, 13}, {10, 17}, {15, 32}, {16, 33}}
	number := 0
	for _, testCase := range testCases {
		number++
		result, _ := CountSetBitsUpTo(testCase[0])
		check(number, result == testCase[1], fmt.Sprintf("N=%d | Expected: %d, Got: %d", testCase[0], testCase[1], result))
	}

	number++
	var running int64
	var bad []int64
	for n := int64(0); n < 70_000; n++ {
		running += int64(bits.OnesCount64(uint64(n)))
		got, _ := CountSetBitsUpTo(n)
		if got != running {
			bad = append(bad, n)
		}
	}
	check(number, len(bad) == 0,
		fmt.Sprintf("every N from 0 to 69999 equals the running total of Long.bitCount(i) | Bad: %v", firstThree(bad)))

	number++
	one := big.NewInt(1)
	huge := []*big.Int{
		new(big.Int).Sub(pow(2, 20), one), pow(2, 20), new(big.Int).Add(pow(2, 40), big.NewInt(12345)),
		pow(10, 12), pow(10, 18), new(big.Int).Sub(pow(2, 64), one),
		new(big.Int).Mul(big.NewInt(3), pow(10, 30)),
	}
	var badHuge []*big.Int
	for _, n := range huge {
		got, _ := CountSetBitsUpToBig(n)
		if got.Cmp(CountSetBitsByRecurrence(n)) != 0 {
			badHuge = append(badHuge, n)
		}
	}
	check(number, len(badHuge) == 0, fmt.Sprintf("huge N (up to 3 * 10^30) matches the independent recurrence | Bad: %v", badHuge))

	number++
	ok := true
	for k := int64(1); k < 64; k++ {
		expected := new(big.Int).Mul(big.NewInt(k), pow(2, k-1))
		got, _ := CountSetBitsUpToBig(new(big.Int).Sub(pow(2, k), one))
		ok = ok && got.Cmp(expected) == 0
	}
	check(number, ok, "for N = 2^k - 1 the total is exactly k * 2^(k-1)")

	number++
	_, errLong := CountSetBitsUpTo(-1)
	_, errBig := CountSetBitsUpToBig(big.NewInt(-1))
	check(number, errors.Is(errLong, ErrNegative) && errors.Is(errBig, ErrNegative), "negative N returns ErrNegative (IllegalArgumentException in Java)")

	if failures > 0 {
		os.Exit(1)
	}
}
