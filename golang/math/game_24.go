//go:build ignore

// This problem was asked by Twitter.
//
// The 24 game is played as follows. You are given a list of four integers,
// each between 1 and 9, in a fixed order. By placing the operators +, -, *,
// and / between the numbers, and grouping them with parentheses, determine
// whether it is possible to reach the value 24.
//
// For example, given the input [5, 2, 7, 8], you should return true, since (5
// * 2 - 7) * 8 = 24.
//
// Write a function that plays the 24 game

package main

import (
	"errors"
	"fmt"
	"math/big"
	"os"
	"strconv"
	"strings"
)

// Fraction is an exact rational number (always in lowest terms), playing the
// role of Python's fractions.Fraction. It is immutable; Key gives a
// value-based string so it can be used as a map key.
type Fraction struct {
	r *big.Rat
}

// FractionOf builds the integer value as a Fraction.
func FractionOf(value int64) Fraction {
	return Fraction{new(big.Rat).SetInt64(value)}
}

func (f Fraction) Plus(o Fraction) Fraction {
	return Fraction{new(big.Rat).Add(f.r, o.r)}
}

func (f Fraction) Minus(o Fraction) Fraction {
	return Fraction{new(big.Rat).Sub(f.r, o.r)}
}

func (f Fraction) Times(o Fraction) Fraction {
	return Fraction{new(big.Rat).Mul(f.r, o.r)}
}

// DividedBy is division; a zero divisor returns an error (Java: ArithmeticException).
func (f Fraction) DividedBy(o Fraction) (Fraction, error) {
	if o.IsZero() {
		return Fraction{}, errors.New("zero denominator")
	}
	return Fraction{new(big.Rat).Quo(f.r, o.r)}, nil
}

func (f Fraction) IsZero() bool {
	return f.r.Sign() == 0
}

func (f Fraction) Equals(o Fraction) bool {
	return f.r.Cmp(o.r) == 0
}

func (f Fraction) String() string {
	return f.r.RatString()
}

// Key is the canonical (lowest terms) text form, equal exactly for equal values.
func (f Fraction) Key() string {
	return f.r.RatString()
}

// valueSet is an insertion-ordered map from a reachable value to an
// expression string producing it (Java LinkedHashMap).
type valueSet struct {
	keys  []Fraction
	exprs map[string]string
}

func newValueSet() *valueSet {
	return &valueSet{exprs: map[string]string{}}
}

// putIfAbsent keeps the first expression found for a value.
func (s *valueSet) putIfAbsent(value Fraction, expr string) {
	key := value.Key()
	if _, exists := s.exprs[key]; !exists {
		s.keys = append(s.keys, value)
		s.exprs[key] = expr
	}
}

func (s *valueSet) get(value Fraction) (string, bool) {
	expr, ok := s.exprs[value.Key()]
	return expr, ok
}

// Solve24 treats the numbers as keeping their order, so every expression is a
// way of cutting the sequence into a left part and a right part, combining
// each into a value, and applying one operator to the pair: an interval DP.
// For each run numbers[i..j] collect the SET of values it can produce; the
// values of a run are {l op r} for every split k, every l in values(i..k),
// every r in values(k+1..j), and every operator. All arithmetic uses exact
// Fractions (so 8 / (3 - 8 / 3) = 24 works with no rounding), and a division
// by zero is skipped.
//
// Works for any length (not just four) and any target. Returns a fully
// parenthesised string such as '(((5 * 2) - 7) * 8)' for one solution, with
// ok=false if impossible. The solution found is the one reached first, not
// necessarily the simplest.
//
// Time Complexity: grows quickly with n (Catalan-many groupings); fine for n = 4
// Space Complexity: O(number of distinct values)
func Solve24(numbers []int, target int) (string, bool) {
	n := len(numbers)
	if n == 0 {
		return "", false
	}
	// values[i][j] maps a reachable value to an expression string producing it (insertion-ordered)
	values := make([][]*valueSet, n)
	for i := range values {
		values[i] = make([]*valueSet, n)
	}
	for i := 0; i < n; i++ {
		single := newValueSet()
		single.putIfAbsent(FractionOf(int64(numbers[i])), strconv.Itoa(numbers[i]))
		values[i][i] = single
	}
	for length := 2; length <= n; length++ {
		for i := 0; i+length <= n; i++ {
			j := i + length - 1
			found := newValueSet()
			for k := i; k < j; k++ {
				leftSet := values[i][k]
				rightSet := values[k+1][j]
				for _, l := range leftSet.keys {
					leftExpr := leftSet.exprs[l.Key()]
					for _, r := range rightSet.keys {
						rightExpr := rightSet.exprs[r.Key()]
						found.putIfAbsent(l.Plus(r), "("+leftExpr+" + "+rightExpr+")")
						found.putIfAbsent(l.Minus(r), "("+leftExpr+" - "+rightExpr+")")
						found.putIfAbsent(l.Times(r), "("+leftExpr+" * "+rightExpr+")")
						if !r.IsZero() {
							quotient, _ := l.DividedBy(r)
							found.putIfAbsent(quotient, "("+leftExpr+" / "+rightExpr+")")
						}
					}
				}
			}
			values[i][j] = found
		}
	}
	return values[0][n-1].get(FractionOf(int64(target)))
}

// Solve24Default is Solve24 with the classic target of 24.
func Solve24Default(numbers []int) (string, bool) {
	return Solve24(numbers, 24)
}

// CanMake24 is the yes/no answer the prompt asks for.
func CanMake24(numbers []int) bool {
	_, ok := Solve24Default(numbers)
	return ok
}

// CanReachByMerging is an independent oracle: repeatedly replace two ADJACENT
// values by the result of an operation on them (a different search from the
// interval DP), until one value is left.
func CanReachByMerging(values []Fraction, target Fraction) bool {
	if len(values) == 1 {
		return values[0].Equals(target)
	}
	for i := 0; i < len(values)-1; i++ {
		a := values[i]
		b := values[i+1]
		results := []Fraction{a.Plus(b), a.Minus(b), a.Times(b)}
		if !b.IsZero() {
			quotient, _ := a.DividedBy(b)
			results = append(results, quotient)
		}
		for _, result := range results {
			merged := make([]Fraction, 0, len(values)-1)
			merged = append(merged, values[:i]...)
			merged = append(merged, result)
			merged = append(merged, values[i+2:]...)
			if CanReachByMerging(merged, target) {
				return true
			}
		}
	}
	return false
}

// CanReachByMergingDefault is CanReachByMerging with the target 24.
func CanReachByMergingDefault(values []Fraction) bool {
	return CanReachByMerging(values, FractionOf(24))
}

// Evaluate evaluates a fully parenthesised expression string as produced
// above (digits, + - * / and brackets), exactly.
func Evaluate(expression string) (Fraction, error) {
	expression = strings.ReplaceAll(expression, "(", " ( ")
	expression = strings.ReplaceAll(expression, ")", " ) ")
	tokens := strings.Fields(expression)
	position := 0
	return parse(tokens, &position)
}

func parse(tokens []string, position *int) (Fraction, error) {
	token := tokens[*position]
	*position++
	if token != "(" {
		v, err := strconv.ParseInt(token, 10, 64)
		if err != nil {
			return Fraction{}, err
		}
		return FractionOf(v), nil
	}
	left, err := parse(tokens, position)
	if err != nil {
		return Fraction{}, err
	}
	operator := tokens[*position]
	*position++
	right, err := parse(tokens, position)
	if err != nil {
		return Fraction{}, err
	}
	*position++ // the closing bracket
	switch operator {
	case "+":
		return left.Plus(right), nil
	case "-":
		return left.Minus(right), nil
	case "*":
		return left.Times(right), nil
	default:
		return left.DividedBy(right)
	}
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

func fractions(numbers []int) []Fraction {
	result := make([]Fraction, 0, len(numbers))
	for _, x := range numbers {
		result = append(result, FractionOf(int64(x)))
	}
	return result
}

// intsStr formats like Java's Arrays.toString: [5, 2, 7, 8].
func intsStr(values []int) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = strconv.Itoa(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

// evaluatesTo24 reports whether the expression parses and equals 24.
func evaluatesTo24(expression string) bool {
	v, err := Evaluate(expression)
	return err == nil && v.Equals(FractionOf(24))
}

func main() {
	expression, found := Solve24Default([]int{5, 2, 7, 8})
	gotText := "null"
	if found {
		gotText = expression
	}
	check(1, found && evaluatesTo24(expression), "prompt example [5, 2, 7, 8] | Got: "+gotText)

	numberLists := [][]int{
		{8, 8, 3, 3}, {4, 7, 8, 8}, {1, 1, 1, 1}, {6, 6, 6, 6}, {1, 2, 3, 4}, {9, 9, 9, 9},
		{3, 3, 8, 8}, // 8 / (3 - 8 / 3) needs the order 8, 3, 8, 3: the fixed order matters
		{8, 3, 8, 3}, // 8 / (3 - 8 / 3) = 24
		{1, 5, 5, 5}, // (5 - 1/5) * 5 would need 1 in the middle
		{5, 1, 5, 5},
	}
	expecteds := []bool{false, true, false, true, true, false, false, true, false, true}
	number := 1
	for i := range numberLists {
		number++
		result := CanMake24(numberLists[i])
		oracle := CanReachByMergingDefault(fractions(numberLists[i]))
		check(number, result == expecteds[i] && expecteds[i] == oracle, fmt.Sprintf(
			"%s | Expected: %t, Got: %t, adjacent-merge search: %t", intsStr(numberLists[i]), expecteds[i], result, oracle))
	}

	number++
	bad := []string{}
	solvable := 0
	numbers := make([]int, 4)
	for code := 0; code < 6561; code++ {
		c := code
		for p := 3; p >= 0; p-- {
			numbers[p] = c%9 + 1
			c /= 9
		}
		solution, ok := Solve24Default(numbers)
		if ok {
			solvable++
		}
		if ok != CanReachByMergingDefault(fractions(numbers)) {
			bad = append(bad, intsStr(numbers))
		} else if ok && !evaluatesTo24(solution) {
			bad = append(bad, intsStr(numbers)+" "+solution)
		}
	}
	check(number, len(bad) == 0 && 1000 < solvable && solvable < 6561,
		"all 6561 inputs of four digits 1-9: same verdict as the independent search, and every expression "+
			fmt.Sprintf("returned evaluates to 24 (%d solvable) | Bad: [%s]", solvable, strings.Join(bad[:min(2, len(bad))], ", ")))

	number++
	_, ok12 := Solve24Default([]int{12})
	s24, ok24 := Solve24Default([]int{24})
	_, okEmpty := Solve24Default([]int{})
	check(number, !ok12 && ok24 && s24 == "24" && !okEmpty, "one number or none")

	number++
	_, ok25 := Solve24([]int{2, 3, 5}, 25)
	check(number, !CanMake24([]int{2, 3, 5}) && ok25,
		"other lengths and targets work (2, 3, 5 cannot give 24 but can give 25)")

	if failures > 0 {
		os.Exit(1)
	}
}
