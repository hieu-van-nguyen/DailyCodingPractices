//go:build ignore

// This problem was asked by Google.
//
// Implement integer exponentiation. That is, implement the pow(x, y)
// function, where x and y are integers and returns x^y.
//
// Do this faster than the naive method of repeated multiplication.
//
// For example, pow(2, 10) should return 1024.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"math/rand"
	"os"
)

var (
	errNegativeExponent = errors.New("negative exponent has no integer result; use FastPowDouble")
	errZeroNegative     = errors.New("0 cannot be raised to a negative power")
	errOverflow         = errors.New("integer overflow")
)

// FastPow uses exponentiation by squaring: x^y = (x^(y/2))^2, with an extra
// factor of x folded in when y is odd. Halving the exponent each recursive
// call turns O(y) multiplications into O(log y). The result is a *big.Int
// (exact for any size). A negative exponent is not an integer result; use
// FastPowDouble for that case (errNegativeExponent here).
//
// Time Complexity: O(log y) multiplications
// Space Complexity: O(log y) recursion depth
func FastPow(x *big.Int, y int64) (*big.Int, error) {
	if y < 0 {
		return nil, errNegativeExponent
	}
	if y == 0 {
		return big.NewInt(1), nil
	}
	half, err := FastPow(x, y/2)
	if err != nil {
		return nil, err
	}
	result := new(big.Int).Mul(half, half)
	if y%2 == 0 {
		return result, nil
	}
	return result.Mul(result, x), nil
}

// FastPowDouble is the same as FastPow for int64 arguments, but a negative
// exponent is handled by computing the positive-exponent result and inverting
// it (1 / x^|y|), which gives a float64, the only sensible meaning for
// integer x and negative integer y. For a non-negative exponent the exact
// integer is converted to float64, so only values below 2^53 stay exact there
// (use FastPow for exact big results). 0 raised to a negative exponent
// returns errZeroNegative; a reciprocal too small for a float64 becomes 0.0.
//
// Time Complexity: O(log |y|) multiplications
// Space Complexity: O(log |y|) recursion depth
func FastPowDouble(x, y int64) (float64, error) {
	bx := big.NewInt(x)
	if y >= 0 {
		p, err := FastPow(bx, y)
		if err != nil {
			return 0, err
		}
		f, _ := new(big.Float).SetInt(p).Float64()
		return f, nil
	}
	if y == math.MinInt64 { // Math.negateExact overflow
		return 0, errOverflow
	}
	positive, err := FastPow(bx, -y)
	if err != nil {
		return 0, err
	}
	if positive.Sign() == 0 {
		return 0, errZeroNegative
	}
	f, _ := new(big.Rat).SetFrac(big.NewInt(1), positive).Float64()
	return f, nil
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
	intCases := [][3]int64{
		{2, 10, 1024},
		{2, 0, 1},
		{5, 1, 5},
		{3, 4, 81},
		{-2, 3, -8},
		{-2, 2, 4},
		{0, 5, 0},
	}
	number := 0
	for i := range intCases {
		number++
		if i == 4 {
			// Python's 5th case is (2, -2) -> 0.25, a float result; keep its position in the numbering.
			result, _ := FastPowDouble(2, -2)
			check(number, result == 0.25, fmt.Sprintf("fastPow(2, -2) | Expected: 0.25, Got: %v", result))
			number++
		}
		x := intCases[i][0]
		y := intCases[i][1]
		result, _ := FastPow(big.NewInt(x), y)
		check(number, result.Cmp(big.NewInt(intCases[i][2])) == 0,
			fmt.Sprintf("fastPow(%d, %d) | Expected: %d, Got: %s", x, y, intCases[i][2], result))
	}

	number++
	twoTo1000, _ := FastPow(big.NewInt(2), 1000)
	negPow, _ := FastPow(big.NewInt(-3), 777)
	expectNeg := new(big.Int).Exp(big.NewInt(-3), big.NewInt(777), nil)
	check(number, twoTo1000.Cmp(new(big.Int).Lsh(big.NewInt(1), 1000)) == 0 && negPow.Cmp(expectNeg) == 0,
		"huge results are exact (2^1000, (-3)^777), as with Python ints")

	number++
	zero, _ := FastPow(big.NewInt(0), 0)
	zeroOk := zero.Cmp(big.NewInt(1)) == 0
	_, err := FastPowDouble(0, -1)
	errs := errors.Is(err, errZeroNegative)
	_, err = FastPow(big.NewInt(2), -1)
	negativeIntegerRejected := errors.Is(err, errNegativeExponent)
	check(number, zeroOk && errs && negativeIntegerRejected,
		"edge cases: 0^0 is 1, 0^-1 returns an error, the integer API rejects negative exponents")

	number++
	rng := rand.New(rand.NewSource(2468))
	bad := 0
	for round := 0; round < 2000; round++ {
		x := int64(rng.Intn(41) - 20)
		y := int64(rng.Intn(60))
		got, _ := FastPow(big.NewInt(x), y)
		want := new(big.Int).Exp(big.NewInt(x), big.NewInt(y), nil)
		if got.Cmp(want) != 0 {
			bad++
		}
		if x != 0 && y > 0 {
			reciprocal, _ := FastPowDouble(x, -y)
			wantF, _ := new(big.Float).SetInt(want).Float64()
			expected := 1.0 / wantF
			if math.Abs(reciprocal-expected) > math.Abs(expected)*1e-12 {
				bad++
			}
		}
	}
	check(number, bad == 0, fmt.Sprintf(
		"2000 seeded random bases/exponents match big.Int Exp and the reciprocal for negative exponents | Mismatches: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
