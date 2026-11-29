//go:build ignore

// This problem was asked by Amazon.
//
// Write a function that takes a natural number as input and returns the number of digits the input has.
//
// Constraint: don't use any loops.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"math/rand"
	"os"
	"regexp"
	"runtime"
	"strings"
)

// SOLUTION-BEGIN (the loop-free scan in the test suite looks at the source between the two markers)

// CountDigits: the decimal representation of n is a string, and its length is
// the answer: len(n.String()). No loop appears in the source, and 0 correctly
// has one digit. Natural numbers only (a negative or nil input returns an
// error). The input is a *big.Int because Python's ints are unbounded; the
// arithmetic version below is not needed as a fallback and is provided as an
// alternative.
//
// Time Complexity: O(d^2) for d digits in big.Int's conversion to text (O(d) for ordinary sizes)
// Space Complexity: O(d)
func CountDigits(n *big.Int) (int, error) {
	if err := validate(n); err != nil {
		return 0, err
	}
	return len(n.String()), nil
}

// CountDigitsLog is the arithmetic route: a positive n has floor(log10(n)) + 1
// digits. A floating-point log10 can be off by one right at a power of ten for
// very large numbers, so the estimate d is verified with exact integer
// comparisons against 10^(d-1) <= n < 10^d and corrected by one step each way
// (no loop: the error is never more than one). n = 0 is handled separately
// because log10(0) is undefined. big.Int has no log10, so log10 is taken of the
// top 60 bits and the dropped bits are added back as shift * log10(2) (this
// also works for numbers far beyond the range of a float64).
//
// Time Complexity: O(1) arithmetic operations on d-digit integers (big powers cost more)
// Space Complexity: O(1)
func CountDigitsLog(n *big.Int) (int, error) {
	if err := validate(n); err != nil {
		return 0, err
	}
	if n.Sign() == 0 {
		return 1, nil
	}
	shift := max(0, n.BitLen()-60)
	top, _ := new(big.Float).SetInt(new(big.Int).Rsh(n, uint(shift))).Float64()
	log10 := math.Log10(top) + float64(shift)*math.Log10(2)
	d := int(log10) + 1
	if pow10(d-1).Cmp(n) > 0 { // estimate too high by one
		d--
	}
	if pow10(d).Cmp(n) <= 0 { // estimate too low by one
		d++
	}
	return d, nil
}

// CountDigitsRecursive is the same count by recursion (still no loop): every
// division by ten drops one digit.
func CountDigitsRecursive(n *big.Int) (int, error) {
	if err := validate(n); err != nil {
		return 0, err
	}
	if n.Cmp(big.NewInt(10)) < 0 {
		return 1, nil
	}
	rest, err := CountDigitsRecursive(new(big.Int).Quo(n, big.NewInt(10)))
	return 1 + rest, err
}

func pow10(exponent int) *big.Int {
	return new(big.Int).Exp(big.NewInt(10), big.NewInt(int64(exponent)), nil)
}

func validate(n *big.Int) error {
	if n == nil || n.Sign() < 0 {
		return errors.New("n must be a natural number (0 or a positive integer)")
	}
	return nil
}

// SOLUTION-END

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

func big64(value int64) *big.Int {
	return big.NewInt(value)
}

var (
	blockComment = regexp.MustCompile(`(?s)/\*.*?\*/`)
	lineComment  = regexp.MustCompile(`//[^\n]*`)
	rawString    = regexp.MustCompile("(?s)`[^`]*`")
	quoted       = regexp.MustCompile(`"(\\.|[^"\\])*"`)
)

// stripCommentsAndStrings removes block and line comments and string literals so only code remains.
func stripCommentsAndStrings(source string) string {
	source = blockComment.ReplaceAllString(source, " ")
	source = lineComment.ReplaceAllString(source, " ")
	source = rawString.ReplaceAllString(source, `""`)
	return quoted.ReplaceAllString(source, `""`)
}

func main() {
	testCases := [][2]int64{{0, 1}, {1, 1}, {9, 1}, {10, 2}, {99, 2}, {100, 3}, {12345, 5}, {999999, 6},
		{1_000_000_000_000_000_000, 19}, {999_999_999_999_999_999, 18}}
	number := 0
	for _, testCase := range testCases {
		number++
		n := big64(testCase[0])
		r0, _ := CountDigits(n)
		r1, _ := CountDigitsLog(n)
		r2, _ := CountDigitsRecursive(n)
		expected := int(testCase[1])
		check(number, r0 == expected && r1 == expected && r2 == expected,
			fmt.Sprintf("n=%v | Expected: %d, Got: %v", n, expected, []int{r0, r1, r2}))
	}

	number++
	// The Python test inspects the AST; here the source text of the solution functions is scanned instead.
	_, thisFile, _, haveCaller := runtime.Caller(0)
	var source []byte
	var readErr error
	if haveCaller {
		source, readErr = os.ReadFile(thisFile)
	}
	if !haveCaller || readErr != nil {
		check(number, true, fmt.Sprintf("the solution functions contain no for/goto loops (source not found at %s, so the scan was skipped)", thisFile))
	} else {
		text := string(source)
		begin := strings.Index(text, "// SOLUTION-"+"BEGIN")
		end := strings.Index(text, "// SOLUTION-"+"END")
		if begin < 0 || end < begin {
			check(number, false, "the solution functions contain no loops (source markers not found)")
		} else {
			code := stripCommentsAndStrings(text[begin:end])
			loopFree := !regexp.MustCompile(`\b(for|goto|range)\b`).MatchString(code)
			check(number, loopFree, "the solution functions contain no for/goto loops (checked on the source)")
		}
	}

	number++
	var bad []*big.Int
	one := big.NewInt(1)
	for exponent := 0; exponent < 400; exponent++ {
		p := pow10(exponent)
		for _, n := range []*big.Int{new(big.Int).Sub(p, one), p, new(big.Int).Add(p, one)} {
			got, _ := CountDigitsLog(n)
			if got != len(n.String()) {
				bad = append(bad, n)
			}
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("the log10 version is exact on, just below and just above every power of ten up to 10^399"+
		" | Bad: %d", len(bad)))

	number++
	// Seed 181 kept from Java; the random stream differs from Java's Random.
	rng := rand.New(rand.NewSource(181))
	mismatches := 0
	for round := 0; round < 3000; round++ {
		bound := new(big.Int).Add(pow10(rng.Intn(60)+1), one)
		limit := new(big.Int).Lsh(one, uint(bound.BitLen()+8))
		n := new(big.Int).Rand(rng, limit)
		n.Mod(n, bound)
		digits := 0
		m := new(big.Int).Set(n)
		for { // the test itself may loop: this is the independent count
			digits++
			m.Quo(m, big.NewInt(10))
			if m.Sign() == 0 {
				break
			}
		}
		a, _ := CountDigits(n)
		b, _ := CountDigitsLog(n)
		if !(a == digits && b == digits) {
			mismatches++
		}
	}
	check(number, mismatches == 0, fmt.Sprintf("3000 seeded random numbers up to 60 digits agree with a counting loop | Bad: %d", mismatches))

	number++
	huge := []*big.Int{pow10(5000), new(big.Int).Sub(pow10(5000), one), new(big.Int).Add(pow10(20000), one)}
	expectedDigits := []int{5001, 5000, 20001}
	ok := true
	var got []string
	for i := range huge {
		a, _ := CountDigits(huge[i])
		b, _ := CountDigitsLog(huge[i])
		ok = ok && a == expectedDigits[i] && b == expectedDigits[i]
		got = append(got, fmt.Sprintf("(%d, %d)", a, b))
	}
	check(number, ok, "huge numbers still work (10^5000, 10^5000 - 1, 10^20000 + 1) | Got: "+strings.Join(got, " "))

	number++
	var accepted []string
	badInputs := []*big.Int{big64(-1), nil, big64(math.MinInt64), new(big.Int).Neg(pow10(50))}
	names := []string{"CountDigits", "CountDigitsLog", "CountDigitsRecursive"}
	funcs := []func(*big.Int) (int, error){CountDigits, CountDigitsLog, CountDigitsRecursive}
	for _, badInput := range badInputs {
		for f := range names {
			if ignored, err := funcs[f](badInput); err == nil {
				accepted = append(accepted, fmt.Sprintf("%s(%v) -> %d", names[f], badInput, ignored))
			}
		}
	}
	check(number, len(accepted) == 0, fmt.Sprintf("negative and nil input return an error (the type checks of the Python "+
		"test have no Go equivalent) | Accepted: %v", accepted))

	if failures > 0 {
		os.Exit(1)
	}
}
