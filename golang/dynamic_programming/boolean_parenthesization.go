//go:build ignore

// This problem was asked by Quantcast.
//
// You are presented with an array representing a Boolean expression. The
// elements are of two kinds:
//
// T and F, representing the values True and False.
// &, |, and ^, representing the bitwise operators for AND, OR, and XOR.
// Determine the number of ways to group the array elements using parentheses
// so that the entire expression evaluates to True.
//
// For example, suppose the input is ["F", "|", "T", "&", "T"]. In this case,
// there are two acceptable groupings: (F | T) & T and F | (T & T)

package main

import (
	"errors"
	"fmt"
	"math/big"
	"math/rand"
	"os"
	"strings"
)

var errMalformed = errors.New("expected operands T/F alternating with operators &, |, ^")

// split validates the token slice and returns (operands, operators).
func split(tokens []string) ([]string, []string, error) {
	if len(tokens)%2 == 0 {
		return nil, nil, errMalformed
	}
	operandCount := len(tokens)/2 + 1
	operands := make([]string, operandCount)
	operators := make([]string, operandCount-1)
	for i, t := range tokens {
		if i%2 == 0 {
			if t != "T" && t != "F" {
				return nil, nil, errMalformed
			}
			operands[i/2] = t
		} else {
			if t != "&" && t != "|" && t != "^" {
				return nil, nil, errMalformed
			}
			operators[i/2] = t
		}
	}
	return operands, operators, nil
}

// CountTrueGroupings is an interval DP. For the operands i..j (a contiguous
// part of the expression) let true[i][j] and false[i][j] be the number of ways
// to parenthesise just that part so it evaluates to True / to False. The LAST
// operator applied in any grouping of i..j is some operator k splitting it
// into i..k and k+1..j, each grouped independently. With (lt, lf) and
// (rt, rf) the counts of the two halves and total = (lt + lf) * (rt + rf) the
// number of combined groupings:
//   - & is True when both sides are True: lt * rt
//   - | is True unless both are False: total - lf * rf
//   - ^ is True when exactly one side is True: lt * rf + lf * rt
//
// and the rest of total evaluate to False. A single operand has exactly one
// way: T counts as (1 true, 0 false) and F as (0, 1).
//
// tokens is a slice like {"F", "|", "T", "&", "T"} of operands and operators
// alternating, starting and ending with an operand (otherwise an error is
// returned; so an empty slice is also an error). Counts can be huge (the
// number of groupings is a Catalan number), so they are *big.Int.
//
// Time Complexity: O(n^3), n = number of operands
// Space Complexity: O(n^2)
func CountTrueGroupings(tokens []string) (*big.Int, error) {
	operands, operators, err := split(tokens)
	if err != nil {
		return nil, err
	}
	n := len(operands)
	trueWays := make([][]*big.Int, n)
	falseWays := make([][]*big.Int, n)
	for i := 0; i < n; i++ {
		trueWays[i] = make([]*big.Int, n)
		falseWays[i] = make([]*big.Int, n)
		for j := 0; j < n; j++ {
			trueWays[i][j] = big.NewInt(0)
			falseWays[i][j] = big.NewInt(0)
		}
		if operands[i] == "T" {
			trueWays[i][i] = big.NewInt(1)
		} else {
			falseWays[i][i] = big.NewInt(1)
		}
	}

	for length := 2; length <= n; length++ {
		for i := 0; i+length-1 < n; i++ {
			j := i + length - 1
			for k := i; k < j; k++ {
				lt, lf := trueWays[i][k], falseWays[i][k]
				rt, rf := trueWays[k+1][j], falseWays[k+1][j]
				total := new(big.Int).Mul(new(big.Int).Add(lt, lf), new(big.Int).Add(rt, rf))
				var waysTrue *big.Int
				switch operators[k] {
				case "&":
					waysTrue = new(big.Int).Mul(lt, rt)
				case "|":
					waysTrue = new(big.Int).Sub(total, new(big.Int).Mul(lf, rf))
				default:
					waysTrue = new(big.Int).Add(new(big.Int).Mul(lt, rf), new(big.Int).Mul(lf, rt))
				}
				trueWays[i][j] = new(big.Int).Add(trueWays[i][j], waysTrue)
				falseWays[i][j] = new(big.Int).Add(falseWays[i][j], new(big.Int).Sub(total, waysTrue))
			}
		}
	}
	return trueWays[0][n-1], nil
}

// ValuesOfAllGroupings is an independent oracle: literally build every
// grouping, evaluate it with Go's own boolean operators, and return the list
// of results (one entry per grouping, so its length is a Catalan number).
func ValuesOfAllGroupings(tokens []string) ([]bool, error) {
	operandTokens, operators, err := split(tokens)
	if err != nil {
		return nil, err
	}
	values := make([]bool, len(operandTokens))
	for i := range values {
		values[i] = operandTokens[i] == "T"
	}
	return evaluate(values, operators, 0, len(values)-1), nil
}

func evaluate(values []bool, operators []string, i, j int) []bool {
	var results []bool
	if i == j {
		return append(results, values[i])
	}
	for k := i; k < j; k++ {
		lefts := evaluate(values, operators, i, k)
		rights := evaluate(values, operators, k+1, j)
		for _, left := range lefts {
			for _, right := range rights {
				switch operators[k] {
				case "&":
					results = append(results, left && right)
				case "|":
					results = append(results, left || right)
				default:
					results = append(results, left != right)
				}
			}
		}
	}
	return results
}

func countTrue(values []bool) int64 {
	var count int64
	for _, v := range values {
		if v {
			count++
		}
	}
	return count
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

// groupings returns the count, ignoring the error (inputs are known to be well formed).
func groupings(tokens []string) *big.Int {
	r, _ := CountTrueGroupings(tokens)
	return r
}

// oracleCount returns the number of True groupings by enumeration.
func oracleCount(tokens []string) int64 {
	v, _ := ValuesOfAllGroupings(tokens)
	return countTrue(v)
}

func main() {
	result := groupings([]string{"F", "|", "T", "&", "T"})
	check(1, result.Cmp(big64(2)) == 0,
		fmt.Sprintf("prompt example: (F | T) & T and F | (T & T) | Expected: 2, Got: %s", result))

	check(2, groupings([]string{"T"}).Cmp(big64(1)) == 0 && groupings([]string{"F"}).Cmp(big64(0)) == 0,
		"a single operand")

	testTokens := [][]string{
		{"T", "&", "F"},
		{"T", "|", "F"},
		{"T", "^", "T"},
		{"T", "^", "F"},
		{"T", "^", "T", "^", "T"},
		{"F", "^", "F", "^", "F"},
		{"T", "|", "T", "|", "T"},
		{"F", "&", "T", "^", "T"},
	}
	testExpected := []int64{0, 1, 0, 1, 2, 0, 2, 1}
	testNumber := 2
	for c := range testTokens {
		testNumber++
		got := groupings(testTokens[c])
		oracle := oracleCount(testTokens[c])
		check(testNumber, got.Cmp(big64(testExpected[c])) == 0 && oracle == testExpected[c],
			fmt.Sprintf("%s | Expected: %d, Got: %s, enumeration: %d",
				strings.Join(testTokens[c], " "), testExpected[c], got, oracle))
	}

	testNumber++
	// Java's null tokens have no Go string equivalent; the empty string stands in for them (also invalid).
	malformed := [][]string{
		{}, {"T", "&"}, {"&", "T"}, {"T", "T"}, {"T", "+", "F"}, {"T", "&", "X"}, {"T", "&", "F", "|"},
		{""}, {"T", "", "F"},
	}
	var accepted []string
	for _, bad := range malformed {
		if _, err := CountTrueGroupings(bad); err == nil {
			accepted = append(accepted, "["+strings.Join(bad, ", ")+"]")
		}
	}
	check(testNumber, len(accepted) == 0,
		"malformed expressions return an error | Accepted: ["+strings.Join(accepted, ", ")+"]")

	testNumber++
	rng := rand.New(rand.NewSource(123))
	badCount := 0
	for round := 0; round < 600; round++ {
		operandCount := 1 + rng.Intn(8)
		tokens := make([]string, 2*operandCount-1)
		pick := func() string {
			if rng.Intn(2) == 0 {
				return "T"
			}
			return "F"
		}
		tokens[0] = pick()
		for i := 1; i < operandCount; i++ {
			tokens[2*i-1] = string("&|^"[rng.Intn(3)])
			tokens[2*i] = pick()
		}
		if groupings(tokens).Cmp(big64(oracleCount(tokens))) != 0 {
			badCount++
		}
	}
	check(testNumber, badCount == 0,
		fmt.Sprintf("600 seeded random expressions of up to 8 operands match the enumeration of every grouping | Bad: %d", badCount))

	testNumber++
	const catalan5 = 42 // C(10, 5) / 6
	sixOperands := []string{"T", "|", "T", "&", "F", "^", "T", "|", "F", "&", "T"}
	trueBig := groupings(sixOperands)
	trueWays := trueBig.Int64()
	all, _ := ValuesOfAllGroupings(sixOperands)
	allGroupings := int64(len(all))
	falseWays := allGroupings - trueWays
	check(testNumber, trueBig.IsInt64() && trueWays+falseWays == catalan5 && allGroupings == catalan5,
		fmt.Sprintf("a 6-operand expression has Catalan(5) = %d groupings in total, split into %d true and %d false",
			catalan5, trueWays, falseWays))

	testNumber++
	longExpression := make([]string, 81)
	longExpression[0] = "T"
	for i := 0; i < 40; i++ {
		longExpression[1+2*i] = "^"
		longExpression[2+2*i] = "T"
	}
	longCount := groupings(longExpression)
	limit := new(big.Int).Exp(big.NewInt(10), big.NewInt(20), nil)
	check(testNumber, longCount.Cmp(limit) > 0,
		fmt.Sprintf("41 operands: the count is an exact big integer (%s)", longCount))

	if failures > 0 {
		os.Exit(1)
	}
}
