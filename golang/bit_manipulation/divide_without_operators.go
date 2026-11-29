//go:build ignore

// This problem was asked by ContextLogic.
//
// Implement division of two positive integers without using the division,
// multiplication, or modulus operators. Return the quotient as an integer,
// ignoring the remainder.
//
// This problem was asked by Nextdoor.
//
// Implement integer division without using the division operator.
//
// Your function should return a tuple of (dividend, remainder) and it should take two numbers, the product and divisor.
//
// For example, calling divide(10, 3) should return (3, 1) since the divisor is 3 and the remainder is 1.
//
// Bonus: Can you do it in O(log n) time?
//
// (The second prompt's "(dividend, remainder)" and "the product" mean (quotient, remainder) and the dividend.
// DivideWithRemainderBig / DivideWithRemainderInt64 below solve the second prompt and return the pair as a
// two-element array.)

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"math/bits"
	"math/rand"
	"os"
)

// ErrDivisionByZero mirrors Java's ArithmeticException for a zero divisor.
var ErrDivisionByZero = errors.New("division by zero")

// ErrInvalidArgument mirrors Java's IllegalArgumentException for negative arguments.
var ErrInvalidArgument = errors.New("invalid argument")

// DivideBig returns the quotient of two positive integers, without the division, multiplication or modulus
// operators (and without any big.Int division method). Positive integers only, per the prompt: divisor == 0
// returns ErrDivisionByZero (matching Go's own division rather than silently returning a sentinel), a
// negative divisor returns ErrInvalidArgument, and a dividend that is zero or negative gives 0.
//
// Repeated-subtraction-by-doubling: instead of subtracting the divisor one at a time
// (O(dividend / divisor)), double the divisor (via a left shift) each round to find the largest multiple that
// still fits in what is left, subtract that chunk, add the corresponding power of two to the quotient, and
// repeat on the remainder. Arbitrary sizes are supported through *big.Int.
//
// Time Complexity: O(log(dividend) ^ 2) -- O(log dividend) outer rounds, each scanning up to
// O(log dividend) shifts
// Space Complexity: O(1)
func DivideBig(dividend, divisor *big.Int) (*big.Int, error) {
	if divisor.Sign() == 0 {
		return nil, ErrDivisionByZero
	}
	if divisor.Sign() < 0 {
		return nil, fmt.Errorf("%w: divisor must be positive", ErrInvalidArgument)
	}
	if dividend.Sign() <= 0 {
		return new(big.Int), nil
	}

	quotient := new(big.Int)
	remaining := new(big.Int).Set(dividend)

	for remaining.Cmp(divisor) >= 0 {
		chunk := new(big.Int).Set(divisor)
		multiple := big.NewInt(1)
		for new(big.Int).Lsh(chunk, 1).Cmp(remaining) <= 0 {
			chunk.Lsh(chunk, 1)
			multiple.Lsh(multiple, 1)
		}
		remaining.Sub(remaining, chunk)
		quotient.Add(quotient, multiple)
	}

	return quotient, nil
}

// DivideInt64 is the same algorithm on int64s (same validation as the *big.Int version). The doubling step
// stays in range because the chunk is only doubled while the doubled value is still at most the remaining
// dividend, which is at most MaxInt64; the overflow check is written as a subtraction-free comparison on the
// unsigned shifted value.
//
// Time Complexity: O(log(dividend) ^ 2)
// Space Complexity: O(1)
func DivideInt64(dividend, divisor int64) (int64, error) {
	if divisor == 0 {
		return 0, ErrDivisionByZero
	}
	if divisor < 0 {
		return 0, fmt.Errorf("%w: divisor must be positive", ErrInvalidArgument)
	}
	if dividend <= 0 {
		return 0, nil
	}

	var quotient int64
	remaining := dividend

	for remaining >= divisor {
		chunk := divisor
		var multiple int64 = 1
		// chunk <= remaining <= MaxInt64, so chunk << 1 fits in 64 unsigned bits: compare unsigned.
		for uint64(chunk<<1) <= uint64(remaining) && (chunk<<1) > 0 {
			chunk <<= 1
			multiple <<= 1
		}
		remaining -= chunk
		quotient += multiple
	}

	return quotient, nil
}

// DivideWithRemainderBig returns {quotient, remainder} for non-negative integers without using /, * or %, in
// O(log n) steps: binary long division. Walk the bits of the dividend from the most significant down; shift
// the running remainder left, bring in the next bit, and whenever it is at least the divisor subtract it and
// set that bit of the quotient. That is exactly school long division in base 2, one step per bit. Only
// shifts, comparisons, additions and subtractions are used.
//
// divisor == 0 returns ErrDivisionByZero; a negative dividend or divisor returns ErrInvalidArgument.
// (Python's extra type checks for float and bool arguments have no Go counterpart: the parameter types
// already rule them out.)
//
// Time Complexity: O(log dividend)
// Space Complexity: O(1)
func DivideWithRemainderBig(dividend, divisor *big.Int) ([2]*big.Int, error) {
	if dividend.Sign() < 0 || divisor.Sign() < 0 {
		return [2]*big.Int{}, fmt.Errorf("%w: dividend and divisor must be non-negative integers", ErrInvalidArgument)
	}
	if divisor.Sign() == 0 {
		return [2]*big.Int{}, ErrDivisionByZero
	}
	quotient := new(big.Int)
	remainder := new(big.Int)
	for bit := dividend.BitLen() - 1; bit >= 0; bit-- {
		remainder.Lsh(remainder, 1)
		if dividend.Bit(bit) == 1 {
			remainder.SetBit(remainder, 0, 1)
		}
		if remainder.Cmp(divisor) >= 0 {
			remainder.Sub(remainder, divisor)
			quotient.SetBit(quotient, bit, 1)
		}
	}
	return [2]*big.Int{quotient, remainder}, nil
}

// DivideWithRemainderInt64 is the same algorithm on int64s, returning {quotient, remainder}. The running
// remainder is always below the divisor before the shift, so it stays below 2^64 and is compared unsigned.
//
// Time Complexity: O(log dividend)
// Space Complexity: O(1)
func DivideWithRemainderInt64(dividend, divisor int64) ([2]int64, error) {
	if dividend < 0 || divisor < 0 {
		return [2]int64{}, fmt.Errorf("%w: dividend and divisor must be non-negative integers", ErrInvalidArgument)
	}
	if divisor == 0 {
		return [2]int64{}, ErrDivisionByZero
	}
	var quotient, remainder uint64
	d := uint64(dividend)
	for bit := 63 - bits.LeadingZeros64(d); bit >= 0; bit-- {
		remainder = (remainder << 1) | ((d >> uint(bit)) & 1)
		if remainder >= uint64(divisor) {
			remainder -= uint64(divisor)
			quotient |= 1 << uint(bit)
		}
	}
	return [2]int64{int64(quotient), int64(remainder)}, nil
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

func bigFromString(value string) *big.Int {
	v, _ := new(big.Int).SetString(value, 10)
	return v
}

func pair(a, b *big.Int) [2]*big.Int {
	return [2]*big.Int{a, b}
}

func quoRem(a, b *big.Int) [2]*big.Int {
	q, r := new(big.Int).QuoRem(a, b, new(big.Int))
	return pair(q, r)
}

func pairEqual(a, b [2]*big.Int) bool {
	return a[0] != nil && a[1] != nil && a[0].Cmp(b[0]) == 0 && a[1].Cmp(b[1]) == 0
}

func main() {
	testCases := [][3]int64{
		{10, 2, 5},
		{7, 2, 3},
		{1, 1, 1},
		{0, 5, 0},
		{3, 10, 0}, // dividend < divisor -> 0
		{100, 3, 33},
		{1000000, 7, 142857},
	}

	number := 0
	for _, testCase := range testCases {
		number++
		result, _ := DivideInt64(testCase[0], testCase[1])
		bigResult, _ := DivideBig(big.NewInt(testCase[0]), big.NewInt(testCase[1]))
		check(number, result == testCase[2] && bigResult.Cmp(big.NewInt(testCase[2])) == 0,
			fmt.Sprintf("divide(%d, %d) | Expected: %d, Got: %d", testCase[0], testCase[1], testCase[2], result))
	}

	// Division by zero returns an error, matching Java's own division semantics.
	number++
	_, errLong := DivideInt64(5, 0)
	_, errBig := DivideBig(big.NewInt(5), new(big.Int))
	check(number, errors.Is(errLong, ErrDivisionByZero) && errors.Is(errBig, ErrDivisionByZero),
		"divide(5, 0) raises ArithmeticException")

	// --- second prompt: quotient AND remainder in O(log n) ---
	number++
	second, _ := DivideWithRemainderInt64(10, 3)
	check(number, second == [2]int64{3, 1}, fmt.Sprintf("second prompt: divide(10, 3) -> (3, 1) | Got: %v", second))

	number++
	twoTo64 := new(big.Int).Lsh(big.NewInt(1), 64)
	thirty := bigFromString("1000000000000000000000000000007")
	fifteen := new(big.Int).Exp(big.NewInt(10), big.NewInt(15), nil)
	type divCase struct {
		a, b *big.Int
		want [2]*big.Int
	}
	cases := []divCase{
		{big.NewInt(0), big.NewInt(5), pair(big.NewInt(0), big.NewInt(0))},
		{big.NewInt(3), big.NewInt(10), pair(big.NewInt(0), big.NewInt(3))},
		{big.NewInt(7), big.NewInt(7), pair(big.NewInt(1), big.NewInt(0))},
		{big.NewInt(1), big.NewInt(1), pair(big.NewInt(1), big.NewInt(0))},
		{big.NewInt(100), big.NewInt(1), pair(big.NewInt(100), big.NewInt(0))},
		{twoTo64, big.NewInt(3), quoRem(twoTo64, big.NewInt(3))},
		{thirty, fifteen, quoRem(thirty, fifteen)},
	}
	ok := true
	for _, c := range cases {
		got, _ := DivideWithRemainderBig(c.a, c.b)
		ok = ok && pairEqual(got, c.want)
	}
	longCase, _ := DivideWithRemainderInt64(math.MaxInt64, 1_000_003)
	ok = ok && longCase[0] == math.MaxInt64/1_000_003 && longCase[1] == math.MaxInt64%1_000_003
	check(number, ok, "zero, dividend below divisor, equal values, huge integers")

	number++
	errCount := 0
	if _, err := DivideWithRemainderInt64(5, 0); errors.Is(err, ErrDivisionByZero) {
		errCount++
	}
	if _, err := DivideWithRemainderInt64(-5, 2); errors.Is(err, ErrInvalidArgument) {
		errCount++
	}
	if _, err := DivideWithRemainderInt64(5, -2); errors.Is(err, ErrInvalidArgument) {
		errCount++
	}
	if _, err := DivideWithRemainderBig(big.NewInt(-5), big.NewInt(2)); errors.Is(err, ErrInvalidArgument) {
		errCount++
	}
	if _, err := DivideWithRemainderBig(big.NewInt(5), big.NewInt(0)); errors.Is(err, ErrDivisionByZero) {
		errCount++
	}
	check(number, errCount == 5, "zero divisor raises ArithmeticException; negative arguments raise IllegalArgumentException")

	number++
	rng := rand.New(rand.NewSource(380))
	var bad []string
	for round := 0; round < 5000; round++ {
		a := new(big.Int).Rand(rng, new(big.Int).Lsh(big.NewInt(1), uint(1+rng.Intn(133))))
		b := new(big.Int).Rand(rng, new(big.Int).Lsh(big.NewInt(1), uint(1+rng.Intn(66))))
		b.Add(b, big.NewInt(1))
		expected := quoRem(a, b)
		got, _ := DivideWithRemainderBig(a, b)
		quotient, _ := DivideBig(a, b)
		if !pairEqual(got, expected) || quotient.Cmp(expected[0]) != 0 {
			bad = append(bad, a.String()+"/"+b.String())
		}
	}
	check(number, len(bad) == 0,
		fmt.Sprintf("5000 seeded random pairs up to 40 digits agree with divideAndRemainder and with divide() | Bad: %v",
			bad[:min(1, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
