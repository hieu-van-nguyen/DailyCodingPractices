//go:build ignore

// This problem was asked by Yahoo.
//
// Write a function that returns the bitwise AND of all integers between M and
// N, inclusive.

package main

import (
	"errors"
	"fmt"
	"math/big"
	"math/rand"
	"os"
)

// ErrBadRange is returned unless 0 <= M <= N (Java's IllegalArgumentException).
var ErrBadRange = errors.New("need 0 <= M <= N")

// RangeBitwiseAnd returns the bitwise AND of all integers from m to n inclusive.
//
// Walking from M up to N, every bit position that changes at some point ends up AND-ed with a 0 at some number
// in the range, so only the bits that never change survive: the COMMON LEFT PREFIX of M and N in binary (the
// lower bits all flip somewhere between them, and the first differing bit position forces everything below it
// to be both 0 and 1 within the range). So drop the low bits of both numbers until they are equal, then put the
// zeros back.
//
// Needs 0 <= M <= N (otherwise ErrBadRange). Supported range: any non-negative int64; see RangeBitwiseAndBig
// for arbitrarily large integers. Never loops over the range itself.
//
// Time Complexity: O(log N)
// Space Complexity: O(1)
func RangeBitwiseAnd(m, n int64) (int64, error) {
	if m < 0 || m > n {
		return 0, ErrBadRange
	}
	var shift uint
	for m != n {
		m >>= 1
		n >>= 1
		shift++
	}
	return m << shift, nil
}

// RangeBitwiseAndBig is the same as RangeBitwiseAnd for arbitrarily large non-negative integers (the Python
// version works on unbounded integers).
//
// Time Complexity: O(log N)
// Space Complexity: O(1) extra big-integer temporaries
func RangeBitwiseAndBig(m, n *big.Int) (*big.Int, error) {
	if m.Sign() < 0 || m.Cmp(n) > 0 {
		return nil, ErrBadRange
	}
	m = new(big.Int).Set(m)
	n = new(big.Int).Set(n)
	var shift uint
	for m.Cmp(n) != 0 {
		m.Rsh(m, 1)
		n.Rsh(n, 1)
		shift++
	}
	return m.Lsh(m, shift), nil
}

// RangeBitwiseAndKernighan is an independent method: Brian Kernighan's trick n & (n - 1) clears the lowest set
// bit; clearing the lowest set bits of N until it is no longer above M leaves exactly the common prefix.
//
// Supported range: non-negative int64.
func RangeBitwiseAndKernighan(m, n int64) (int64, error) {
	if m < 0 || m > n {
		return 0, ErrBadRange
	}
	for n > m {
		n &= n - 1
	}
	return n, nil
}

// RangeBitwiseAndKernighanBig is the big.Int variant of RangeBitwiseAndKernighan.
func RangeBitwiseAndKernighanBig(m, n *big.Int) (*big.Int, error) {
	if m.Sign() < 0 || m.Cmp(n) > 0 {
		return nil, ErrBadRange
	}
	n = new(big.Int).Set(n)
	for n.Cmp(m) > 0 {
		n.And(n, new(big.Int).Sub(n, big.NewInt(1)))
	}
	return n, nil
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

func big64(v int64) *big.Int {
	return big.NewInt(v)
}

func pow2(e uint) *big.Int {
	return new(big.Int).Lsh(big.NewInt(1), e)
}

func direct(m, n int64) int64 {
	acc := m
	for v := m + 1; v <= n; v++ {
		acc &= v
	}
	return acc
}

func directBig(m, n *big.Int) *big.Int {
	acc := new(big.Int).Set(m)
	for v := new(big.Int).Add(m, big.NewInt(1)); v.Cmp(n) <= 0; v.Add(v, big.NewInt(1)) {
		acc.And(acc, v)
	}
	return acc
}

// must helpers: panic on an unexpected error.
func mustAnd(m, n int64) int64 {
	r, err := RangeBitwiseAnd(m, n)
	if err != nil {
		panic(err)
	}
	return r
}

func mustAndBig(m, n *big.Int) *big.Int {
	r, err := RangeBitwiseAndBig(m, n)
	if err != nil {
		panic(err)
	}
	return r
}

func mustKernighan(m, n int64) int64 {
	r, err := RangeBitwiseAndKernighan(m, n)
	if err != nil {
		panic(err)
	}
	return r
}

func mustKernighanBig(m, n *big.Int) *big.Int {
	r, err := RangeBitwiseAndKernighanBig(m, n)
	if err != nil {
		panic(err)
	}
	return r
}

// randBits returns a uniformly random non-negative integer below 2^numBits (Java: new BigInteger(numBits, rng)).
func randBits(rng *rand.Rand, numBits int) *big.Int {
	return new(big.Int).Rand(rng, pow2(uint(numBits)))
}

func main() {
	ranges := [][2]int64{{5, 7}, {0, 0}, {5, 5}, {12, 15}, {1, 2}, {6, 7}, {26, 30}, {0, 1000}, {8, 15}, {8, 16}}
	expected := []int64{4, 0, 5, 12, 0, 6, 24, 0, 8, 0}
	number := 0
	for i := range ranges {
		number++
		m, n := ranges[i][0], ranges[i][1]
		result := mustAnd(m, n)
		check(number, result == expected[i], fmt.Sprintf("M=%d, N=%d | Expected: %d, Got: %d", m, n, expected[i], result))
	}

	number++
	firstBad := "<nil>"
search:
	for m := int64(0); m < 130; m++ {
		for n := m; n < 140; n++ {
			if mustAnd(m, n) != direct(m, n) {
				firstBad = fmt.Sprintf("(%d, %d)", m, n)
				break search
			}
		}
	}
	check(number, firstBad == "<nil>",
		"every 0 <= M <= N < 140 equals the AND of the whole range computed directly | Bad: "+firstBad)

	number++
	rng := rand.New(rand.NewSource(130))
	bad := 0
	for round := 0; round < 600; round++ {
		m := randBits(rng, 1+rng.Intn(80))
		n := new(big.Int).Add(m, randBits(rng, rng.Intn(81)))
		result := mustAndBig(m, n)
		ok := result.Cmp(mustKernighanBig(m, n)) == 0
		if ok && new(big.Int).Sub(n, m).Cmp(big64(2000)) <= 0 {
			ok = directBig(m, n).Cmp(result) == 0
		}
		if !ok {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("600 seeded random ranges with up to 160-bit numbers: the shift method equals Kernighan's, "+
		"and equals the direct AND when the range is short | Bad: %d", bad))

	number++
	add := func(a *big.Int, v int64) *big.Int { return new(big.Int).Add(a, big64(v)) }
	huge := mustAndBig(add(pow2(70), 5), add(pow2(70), 9)).Cmp(pow2(70)) == 0 &&
		mustAndBig(add(pow2(70), 4), add(pow2(70), 5)).Cmp(add(pow2(70), 4)) == 0 &&
		mustAndBig(add(pow2(62), -3), add(pow2(62), 9)).Sign() == 0 &&
		mustAndBig(pow2(100), pow2(100)).Cmp(pow2(100)) == 0 &&
		mustAndBig(big64(1), new(big.Int).Exp(big64(10), big64(30), nil)).Sign() == 0
	check(number, huge, "huge ranges that cannot be looped over: a shared prefix survives, "+
		"a range crossing a power of two gives 0")

	number++
	badInputs := [][2]int64{{5, 3}, {-1, 4}, {-5, -2}}
	accepted := 0
	for _, in := range badInputs {
		if _, err := RangeBitwiseAnd(in[0], in[1]); err == nil {
			accepted++
		}
		if _, err := RangeBitwiseAndBig(big64(in[0]), big64(in[1])); err == nil {
			accepted++
		}
	}
	check(number, accepted == 0, fmt.Sprintf("M > N and negative inputs return an error (int64 and big.Int) | Accepted: %d", accepted))

	number++
	const top int64 = 1<<63 - 1
	check(number, mustAnd(top-3, top) == top-3 && mustAnd(top-4, top) == top-7 &&
		mustAnd(1<<62, top) == 1<<62 && mustAnd(0, top) == 0 && mustAnd(top, top) == top,
		"int64 extremes near MaxInt64 keep their common prefix without overflow")

	number++
	bad = 0
	for round := 0; round < 2000; round++ {
		m := int64(rng.Uint64() >> uint(1+rng.Intn(63)))
		n := m + int64(rng.Uint64()>>uint(1+rng.Intn(63)))
		if n < m {
			n = top
		}
		result := mustAnd(m, n)
		if result != mustKernighan(m, n) || big64(result).Cmp(mustAndBig(big64(m), big64(n))) != 0 {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("2000 seeded random 63-bit ranges: int64 shift, int64 Kernighan and big.Int versions agree | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
