//go:build ignore

// This problem was asked by Indeed.
//
// Given a 32-bit positive integer N, determine whether it is a power of four
// in faster than O(log N) time

package main

import (
	"errors"
	"fmt"
	"math/big"
	"math/bits"
	"os"
	"regexp"
	"runtime"
	"strings"
)

// ErrTooWide is returned for a value that does not fit in 32 bits (Java's IllegalArgumentException).
var ErrTooWide = errors.New("n must fit in 32 bits")

// IsPowerOfFour is a constant-time bit test, no loop and no division:
//
//  1. n > 0 && (n & (n - 1)) == 0: exactly one bit is set, so n is a power of two (n - 1 turns that bit off and
//     all lower bits on);
//  2. (n & 0x55555555) != 0: powers of four are 4^k = 2^(2k), so the set bit sits at an EVEN position, and
//     0x55555555 (binary 0101...01) has ones at exactly the even positions of a 32-bit word.
//
// Together they mean "a single bit, at an even position".
//
// Valid for 32-bit positive integers (up to 2^32 - 1, which is why the parameter is an int64: the unsigned
// 32-bit range does not fit in an int32); a larger value returns ErrTooWide since the mask would be too short.
// Zero and negative numbers are simply not powers of four.
//
// Time Complexity: O(1)
// Space Complexity: O(1)
func IsPowerOfFour(n int64) (bool, error) {
	if n >= 1<<32 {
		return false, ErrTooWide
	}
	return n > 0 && (n&(n-1)) == 0 && (n&0x55555555) != 0, nil
}

// IsPowerOfFourAnySize is the same idea for integers of any size: one set bit whose position (BitLen - 1) is
// even.
func IsPowerOfFourAnySize(n *big.Int) bool {
	minusOne := new(big.Int).Sub(n, big.NewInt(1))
	return n.Sign() > 0 && new(big.Int).And(n, minusOne).Sign() == 0 && (n.BitLen()-1)%2 == 0
}

// IsPowerOfFourByDivision is an independent oracle: the O(log n) loop the prompt wants to beat.
func IsPowerOfFourByDivision(n int64) bool {
	if n < 1 {
		return false
	}
	for n%4 == 0 {
		n /= 4
	}
	return n == 1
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

var (
	blockComment = regexp.MustCompile(`(?s)/\*.*?\*/`)
	lineComment  = regexp.MustCompile(`//[^\n]*`)
	stringLit    = regexp.MustCompile(`"(\\.|[^"\\])*"`)
)

func stripCommentsAndStrings(code string) string {
	code = blockComment.ReplaceAllString(code, " ")
	code = lineComment.ReplaceAllString(code, " ")
	return stringLit.ReplaceAllString(code, `""`)
}

// methodBodies returns the bodies (text between the braces) of every function whose declaration matches the
// signature pattern.
func methodBodies(source string, signature *regexp.Regexp) []string {
	var bodies []string
	for _, loc := range signature.FindAllStringIndex(source, -1) {
		open := loc[1] + strings.Index(source[loc[1]:], "{")
		depth := 0
		i := open
		for ; i < len(source); i++ {
			c := source[i]
			if c == '{' {
				depth++
			} else if c == '}' {
				depth--
				if depth == 0 {
					break
				}
			}
		}
		bodies = append(bodies, stripCommentsAndStrings(source[open+1:i]))
	}
	return bodies
}

// readOwnSource reads this file through runtime.Caller (the Java version used relative paths).
func readOwnSource() (string, bool) {
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		return "", false
	}
	data, err := os.ReadFile(file)
	if err != nil {
		return "", false
	}
	return string(data), true
}

func main() {
	const fourTo15 int64 = 1 << 30
	inputs := []int64{
		1, 4, 16, 64, 256, fourTo15,
		2, 8, 32, 1 << 31,
		0, -4, 3, 5, 12, 17,
		fourTo15 + 1, (1 << 32) - 1,
	}
	expected := []bool{
		true, true, true, true, true, true,
		false, false, false, false,
		false, false, false, false, false, false,
		false, false,
	}

	number := 0
	for i := range inputs {
		number++
		result, _ := IsPowerOfFour(inputs[i])
		check(number, result == expected[i], fmt.Sprintf("n=%d | Expected: %v, Got: %v", inputs[i], expected[i], result))
	}

	number++
	var bad []int64
	for n := int64(0); n < 70000; n++ {
		got, _ := IsPowerOfFour(n)
		if got != IsPowerOfFourByDivision(n) {
			bad = append(bad, n)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("0..69999 match the division loop | Bad: %v", bad[:min(3, len(bad))]))

	number++
	bad = nil
	for i := 0; i < 32; i++ {
		p := int64(1) << i
		bitLength := bits.Len64(uint64(p))
		got, _ := IsPowerOfFour(p)
		if got != (bitLength%2 == 1) {
			bad = append(bad, p)
		}
	}
	check(number, len(bad) == 0,
		fmt.Sprintf("each of the 32 powers of two is a power of four exactly when its exponent is even | Bad: %v",
			bad[:min(3, len(bad))]))

	number++
	fourTo200 := new(big.Int).Exp(big.NewInt(4), big.NewInt(200), nil)
	ok := IsPowerOfFourAnySize(fourTo200) && !IsPowerOfFourAnySize(new(big.Int).Lsh(fourTo200, 1))
	for n := int64(0); n < 5000; n++ {
		ok = ok && IsPowerOfFourAnySize(big.NewInt(n)) == IsPowerOfFourByDivision(n)
	}
	check(number, ok, "the any-size variant handles 4^200 and agrees with the loop on 0..4999")

	number++
	_, err := IsPowerOfFour(1 << 32)
	check(number, errors.Is(err, ErrTooWide), "a value that does not fit in 32 bits returns an error (Java: IllegalArgumentException)")

	number++
	source, found := readOwnSource()
	if !found {
		check(number, true, "the IsPowerOfFour body has no loop and no division or modulo "+
			"(source file not found; check skipped)")
	} else {
		bodies := methodBodies(source, regexp.MustCompile(`func IsPowerOfFour\(`))
		forbidden := regexp.MustCompile(`\b(for|while|do)\b|/|%`)
		var hits []string
		for _, body := range bodies {
			hits = append(hits, forbidden.FindAllString(body, -1)...)
		}
		check(number, len(bodies) == 1 && len(hits) == 0,
			fmt.Sprintf("the IsPowerOfFour body (%d found) has no loop and no division or modulo "+
				"(also inside compound assignments) | Found: %v", len(bodies), hits))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
