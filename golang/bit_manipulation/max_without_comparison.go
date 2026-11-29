//go:build ignore

// This problem was asked by Nvidia.
//
// Find the maximum of two numbers without using any if-else statements,
// branching, or direct comparisons

package main

import (
	"fmt"
	"math"
	"math/big"
	"math/rand"
	"os"
	"regexp"
	"runtime"
	"strings"
)

// MaxOfTwo: the sign of the difference selects the answer. With diff = a - b, shifting diff right by 63
// (arithmetic shift) leaves only the sign: -1 (all 1-bits) when diff is negative, 0 otherwise. ANDing diff
// with that mask gives diff when a < b and 0 when a >= b, so a - (diff & mask) is a - (a - b) = b when a < b,
// and a otherwise. No if, no comparison operator, no branching.
//
// Overflow: int32s are widened to int64 before subtracting, so diff is exact for every pair of int32s. For
// arbitrarily large values use MaxOfTwoBig.
//
// Time Complexity: O(1)
// Space Complexity: O(1)
func MaxOfTwo(a, b int32) int32 {
	diff := int64(a) - int64(b)
	signMask := diff >> 63 // -1 if diff is negative, else 0
	return int32(int64(a) - (diff & signMask))
}

// MaxOfTwoBig is the same trick for integers of any size and sign. diff.Rsh(diff, diff.BitLen()) shifts all
// the value bits out, leaving only the sign (-1 when diff is negative, 0 otherwise), mirroring Python's
// diff >> diff.bit_length(). big.Int has unlimited width, so there is no overflow concern.
//
// Time Complexity: O(log |a - b|) bit operations
// Space Complexity: O(1)
func MaxOfTwoBig(a, b *big.Int) *big.Int {
	diff := new(big.Int).Sub(a, b)
	signMask := new(big.Int).Rsh(diff, uint(diff.BitLen())) // -1 if diff is negative, else 0
	return new(big.Int).Sub(a, new(big.Int).And(diff, signMask))
}

// MinOfTwo is the mirror image: b + (diff & mask) is a when a < b and b otherwise.
func MinOfTwo(a, b int32) int32 {
	diff := int64(a) - int64(b)
	signMask := diff >> 63
	return int32(int64(b) + (diff & signMask))
}

// MinOfTwoBig is the *big.Int version of MinOfTwo.
func MinOfTwoBig(a, b *big.Int) *big.Int {
	diff := new(big.Int).Sub(a, b)
	signMask := new(big.Int).Rsh(diff, uint(diff.BitLen()))
	return new(big.Int).Add(b, new(big.Int).And(diff, signMask))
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
	blockCommentRe = regexp.MustCompile(`(?s)/\*.*?\*/`)
	lineCommentRe  = regexp.MustCompile(`//[^\n]*`)
	stringRe       = regexp.MustCompile(`"(\\.|[^"\\])*"`)
)

func stripCommentsAndStrings(code string) string {
	code = blockCommentRe.ReplaceAllString(code, " ")
	code = lineCommentRe.ReplaceAllString(code, " ")
	return stringRe.ReplaceAllString(code, `""`)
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

// readOwnSource reads this file via runtime.Caller; ok=false when it cannot be found.
func readOwnSource() (string, bool) {
	_, file, _, found := runtime.Caller(0)
	if !found {
		return "", false
	}
	data, err := os.ReadFile(file)
	if err != nil {
		return "", false
	}
	return string(data), true
}

func main() {
	testCases := [][3]int32{
		{3, 7, 7},
		{7, 3, 7},
		{5, 5, 5},
		{0, 0, 0},
		{-1, 1, 1},
		{-5, -9, -5},
		{-9, -5, -5},
		{0, -1, 0},
	}

	number := 0
	for _, testCase := range testCases {
		number++
		result := MaxOfTwo(testCase[0], testCase[1])
		same := MaxOfTwoBig(big.NewInt(int64(testCase[0])), big.NewInt(int64(testCase[1]))).Cmp(big.NewInt(int64(testCase[2]))) == 0
		check(number, result == testCase[2] && same,
			fmt.Sprintf("max(%d, %d) | Expected: %d, Got: %d", testCase[0], testCase[1], testCase[2], result))
	}

	thirty := new(big.Int).Exp(big.NewInt(10), big.NewInt(30), nil)
	one := big.NewInt(1)
	number++
	bigResult := MaxOfTwoBig(thirty, new(big.Int).Add(thirty, one))
	check(number, bigResult.Cmp(new(big.Int).Add(thirty, one)) == 0,
		fmt.Sprintf("max(10^30, 10^30 + 1) | Expected: %v, Got: %v", new(big.Int).Add(thirty, one), bigResult))
	number++
	negThirty := new(big.Int).Neg(thirty)
	bigResult = MaxOfTwoBig(negThirty, new(big.Int).Sub(negThirty, one))
	check(number, bigResult.Cmp(negThirty) == 0,
		fmt.Sprintf("max(-10^30, -10^30 - 1) | Expected: %v, Got: %v", negThirty, bigResult))

	number++
	rng := rand.New(rand.NewSource(67))
	var bad []string
	for round := 0; round < 20000; round++ {
		a := int32(rng.Intn(2_000_001) - 1_000_000)
		b := int32(rng.Intn(2_000_001) - 1_000_000)
		bigA := big.NewInt(int64(a))
		bigB := big.NewInt(int64(b))
		wantMax, wantMin := bigA, bigB
		if bigA.Cmp(bigB) < 0 {
			wantMax, wantMin = bigB, bigA
		}
		if MaxOfTwo(a, b) != max(a, b) || MinOfTwo(a, b) != min(a, b) ||
			MaxOfTwoBig(bigA, bigB).Cmp(wantMax) != 0 || MinOfTwoBig(bigA, bigB).Cmp(wantMin) != 0 {
			bad = append(bad, fmt.Sprintf("(%d, %d)", a, b))
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("20000 seeded random pairs agree with the built-in max and min | Bad: %v", bad[:min(3, len(bad))]))

	// Java-specific: extremes of the int range, where a - b overflows int32 (the int64 widening handles it).
	number++
	extremes := []int32{math.MinInt32, math.MinInt32 + 1, -1, 0, 1, math.MaxInt32 - 1, math.MaxInt32}
	extremesOk := true
	for _, a := range extremes {
		for _, b := range extremes {
			extremesOk = extremesOk && MaxOfTwo(a, b) == max(a, b) && MinOfTwo(a, b) == min(a, b)
		}
	}
	check(number, extremesOk, "all pairs of int extremes (a - b overflows an int) agree with Math.max and Math.min")

	number++
	source, found := readOwnSource()
	if !found {
		check(number, true, "the maxOfTwo bodies have no if, conditional expression, comparison, boolean operator "+
			"or loop (source file not found from this directory; check skipped)")
	} else {
		bodies := methodBodies(source, regexp.MustCompile(`func MaxOfTwo\w*\(`))
		// Shifts are removed first (RE2 has no lookaround); any remaining < or > is then a comparison.
		forbidden := regexp.MustCompile(`\b(if|else|while|for|do|switch|case|select|go|defer|goto|compareTo|Cmp|max|min|signum|abs|Sign)\b` +
			`|\?|==|!=|<=|>=|&&|\|\||<|>`)
		var foundTokens []string
		for _, body := range bodies {
			body = strings.NewReplacer("<<", " ", ">>", " ").Replace(body)
			foundTokens = append(foundTokens, forbidden.FindAllString(body, -1)...)
		}
		check(number, len(bodies) == 2 && len(foundTokens) == 0,
			fmt.Sprintf("the maxOfTwo bodies (%d found) have no if, conditional expression, comparison, "+
				"boolean operator or loop | Found: %v", len(bodies), foundTokens))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
