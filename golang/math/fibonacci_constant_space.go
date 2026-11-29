//go:build ignore

// This problem was asked by Apple.
//
// Implement the function fib(n), which returns the nth number in the
// Fibonacci sequence, using only O(1) space.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"math/bits"
	"os"
	"strings"
)

// Fib keeps just the last two numbers and slides them forward, so memory use
// is two integers however large n is (no list, no recursion stack, no memo
// table). Indexing: fib(0) = 0, fib(1) = 1, fib(2) = 1, ... The values are
// *big.Int because Fibonacci numbers outgrow an int64 after fib(92).
//
// Returns an error for negative n.
//
// Time Complexity: O(n) additions
// Space Complexity: O(1) (the numbers themselves grow, but only two are held)
func Fib(n int) (*big.Int, error) {
	if n < 0 {
		return nil, errors.New("n must be non-negative")
	}
	previous := big.NewInt(0)
	current := big.NewInt(1)
	for i := 0; i < n; i++ {
		next := new(big.Int).Add(previous, current)
		previous = current
		current = next
	}
	return previous, nil
}

// FibFastDoubling takes O(log n) steps, still O(1) extra space. Uses the
// identities
// F(2k) = F(k) * (2 * F(k + 1) - F(k)) and F(2k + 1) = F(k)^2 + F(k + 1)^2
// and walks the bits of n from the most significant down: the pair
// (F(k), F(k + 1)) is doubled for every bit, then advanced by one when that
// bit is 1.
//
// Returns an error for negative n.
//
// Time Complexity: O(log n) multiplications
// Space Complexity: O(1)
func FibFastDoubling(n int) (*big.Int, error) {
	if n < 0 {
		return nil, errors.New("n must be non-negative")
	}
	a := big.NewInt(0) // F(0)
	b := big.NewInt(1) // F(1)
	for bit := bits.Len(uint(n)) - 1; bit >= 0; bit-- {
		twiceB := new(big.Int).Lsh(b, 1)
		doubled := new(big.Int).Mul(a, twiceB.Sub(twiceB, a))                              // F(2k)
		doubledPlusOne := new(big.Int).Add(new(big.Int).Mul(a, a), new(big.Int).Mul(b, b)) // F(2k + 1)
		a = doubled
		b = doubledPlusOne
		if (n>>bit)&1 == 1 {
			sum := new(big.Int).Add(a, b)
			a = b
			b = sum
		}
	}
	return a, nil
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
	known := [][2]int64{{0, 0}, {1, 1}, {2, 1}, {3, 2}, {10, 55}, {20, 6765}, {50, 12586269025},
		{90, 2880067194370816120}}
	number := 0
	for _, pair := range known {
		number++
		result, _ := Fib(int(pair[0]))
		check(number, result.Cmp(big.NewInt(pair[1])) == 0, fmt.Sprintf("fib(%d) | Expected: %d, Got: %v",
			pair[0], pair[1], result))
	}

	number++
	sequence := make([]*big.Int, 301)
	sequence[0] = big.NewInt(0)
	sequence[1] = big.NewInt(1)
	for i := 2; i <= 300; i++ {
		sequence[i] = new(big.Int).Add(sequence[i-1], sequence[i-2]) // an array-based reference
	}
	bad := []string{}
	for n := 0; n <= 300; n++ {
		slow, _ := Fib(n)
		fast, _ := FibFastDoubling(n)
		if slow.Cmp(sequence[n]) != 0 || fast.Cmp(sequence[n]) != 0 {
			bad = append(bad, fmt.Sprint(n))
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("both versions match an array-built sequence for n = 0..300 | Bad: [%s]",
		strings.Join(bad[:min(3, len(bad))], ", ")))

	number++
	slow20000, _ := Fib(20000)
	fast20000, _ := FibFastDoubling(20000)
	check(number, slow20000.Cmp(fast20000) == 0, "the loop and fast doubling agree at n = 20000")

	number++
	n := 1_000_000
	value, _ := FibFastDoubling(n)
	// Binet's formula gives the digit count without converting the huge integer to text:
	// F(n) is about phi^n / sqrt(5), so it has floor(n*log10(phi) - log10(sqrt(5))) + 1 digits.
	digits := int(float64(n)*math.Log10((1+math.Sqrt(5))/2)-math.Log10(math.Sqrt(5))) + 1
	estimatedDigits := float64(value.BitLen()) * math.Log10(2)
	ok := digits == 208988 && math.Abs(estimatedDigits-float64(digits)) < 1.5
	check(number, ok, "fast doubling reaches n = 1,000,000 almost instantly; digit count agrees with Binet's formula"+
		fmt.Sprintf(" | Digits: %d", digits))

	number++
	if _, err := Fib(-1); err != nil {
		check(number, true, "negative n returns an error")
	} else {
		check(number, false, "negative n | Expected: error")
	}

	if failures > 0 {
		os.Exit(1)
	}
}
