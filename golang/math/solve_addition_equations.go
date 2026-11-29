//go:build ignore

// This problem was asked by Google.
//
// You are given a series of arithmetic equations as a string, such as:
//
// ```
// y = x + 1
// 5 = x + 3
// 10 = z + y + 2
// ```
//
// The equations use addition only and are separated by newlines. Return a mapping of all variables to their values. If it's not possible, then return nil.
//
// In this example, you should return:
//
// ```
// {
//   x: 2,
//   y: 3,
//   z: 5
// }
// ```

package main

import (
	"errors"
	"fmt"
	"math/big"
	"math/rand"
	"os"
	"sort"
	"strings"
	"unicode"
)

// Fraction is an exact rational number (always in lowest terms); it plays the role of Python's
// fractions.Fraction. A whole value prints as a plain integer ("3"), others as "3/2". (Python returned
// an int for whole values and a Fraction otherwise; here every value is a Fraction, and IsInteger tells
// the two apart.) Values are immutable: every operation returns a new Fraction.
type Fraction struct {
	r *big.Rat
}

// FractionOfBig returns the whole value v.
func FractionOfBig(v *big.Int) Fraction {
	return Fraction{new(big.Rat).SetInt(v)}
}

// FractionOf returns the whole value v.
func FractionOf(v int64) Fraction {
	return Fraction{new(big.Rat).SetInt64(v)}
}

// FractionRatio builds numerator / denominator; a zero denominator returns an error.
func FractionRatio(numerator, denominator int64) (Fraction, error) {
	if denominator == 0 {
		return Fraction{}, errors.New("zero denominator")
	}
	return Fraction{big.NewRat(numerator, denominator)}, nil
}

// Minus returns f - other.
func (f Fraction) Minus(other Fraction) Fraction {
	return Fraction{new(big.Rat).Sub(f.r, other.r)}
}

// Times returns f * other.
func (f Fraction) Times(other Fraction) Fraction {
	return Fraction{new(big.Rat).Mul(f.r, other.r)}
}

// Divide returns f / other; division by zero returns an error.
func (f Fraction) Divide(other Fraction) (Fraction, error) {
	if other.r.Sign() == 0 {
		return Fraction{}, errors.New("division by zero")
	}
	return Fraction{new(big.Rat).Quo(f.r, other.r)}, nil
}

// IsZero reports whether f == 0.
func (f Fraction) IsZero() bool {
	return f.r.Sign() == 0
}

// IsInteger reports whether f is a whole number.
func (f Fraction) IsInteger() bool {
	return f.r.IsInt()
}

// Equal reports whether the two fractions have the same value.
func (f Fraction) Equal(other Fraction) bool {
	return f.r.Cmp(other.r) == 0
}

// String prints a whole value as an integer and others as "num/den".
func (f Fraction) String() string {
	if f.IsInteger() {
		return f.r.Num().String()
	}
	return f.r.Num().String() + "/" + f.r.Denom().String()
}

// side is one parsed side of an equation: variable coefficients plus a constant.
type side struct {
	coefficients map[string]int64
	constant     *big.Int
}

func isIdentifier(term string) bool {
	runes := []rune(term)
	if len(runes) == 0 || !(unicode.IsLetter(runes[0]) || runes[0] == '_') {
		return false
	}
	for _, c := range runes[1:] {
		if !(unicode.IsLetter(c) || unicode.IsDigit(c) || c == '_') {
			return false
		}
	}
	return true
}

func isIntegerTerm(term string) bool {
	start := 0
	if strings.HasPrefix(term, "-") || strings.HasPrefix(term, "+") {
		start = 1
	}
	if len(term) == start {
		return false
	}
	for i := start; i < len(term); i++ {
		if term[i] < '0' || term[i] > '9' {
			return false
		}
	}
	return true
}

// parseSide parses 'a + b + 3' into coefficients and a constant.
func parseSide(text string) (side, error) {
	coefficients := map[string]int64{}
	constant := big.NewInt(0)
	for _, raw := range strings.Split(text, "+") {
		term := strings.TrimSpace(raw)
		if term == "" {
			return side{}, errors.New("empty term")
		}
		if isIntegerTerm(term) {
			value, ok := new(big.Int).SetString(strings.TrimPrefix(term, "+"), 10)
			if !ok {
				return side{}, fmt.Errorf("invalid term '%s'", term)
			}
			constant.Add(constant, value)
		} else if isIdentifier(term) {
			coefficients[term]++
		} else {
			return side{}, fmt.Errorf("invalid term '%s'", term)
		}
	}
	return side{coefficients, constant}, nil
}

// nonBlankLines splits on any line terminator and drops blank lines.
func nonBlankLines(text string) []string {
	var lines []string
	pieces := strings.FieldsFunc(text, func(r rune) bool {
		return r == '\n' || r == '\r' || r == '\u000B' || r == '\u000C' || r == '\u0085' || r == '\u2028' || r == '\u2029'
	})
	for _, line := range pieces {
		if strings.TrimSpace(line) != "" {
			lines = append(lines, line)
		}
	}
	return lines
}

func sortedKeys(set map[string]bool) []string {
	keys := make([]string, 0, len(set))
	for k := range set {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return keys
}

// SolveEquations treats every line 'left = right' as a linear equation. Moving all variables to the
// left and constants to the right gives a row of coefficients and a right-hand side; a variable
// repeated in a line (x + x) gets coefficient 2 and one on both sides cancels. The rows are reduced
// with exact Gaussian elimination over Fractions (no rounding):
//   - a row 0 = nonzero means the equations contradict each other: nil;
//   - after elimination every variable needs its own pivot, otherwise its value is not determined
//     (x + y = 3 alone): nil.
//
// Otherwise return {variable: value}; a value is a Fraction that prints as an integer when whole
// (2x = 3 gives 3/2). Blank lines are ignored; a line that is not 'sum = sum' returns an error. An
// input with no equations has no variables and returns an empty (non-nil) map.
//
// Time Complexity: O(E * V^2) for E equations and V variables
// Space Complexity: O(E * V)
func SolveEquations(text string) (map[string]Fraction, error) {
	var rowCoefficients []map[string]int64
	var rowConstants []*big.Int
	names := map[string]bool{}
	for _, line := range nonBlankLines(text) {
		if strings.Count(line, "=") != 1 {
			return nil, fmt.Errorf("expected exactly one '=' in '%s'", line)
		}
		at := strings.Index(line, "=")
		left, err := parseSide(line[:at])
		if err != nil {
			return nil, err
		}
		right, err := parseSide(line[at+1:])
		if err != nil {
			return nil, err
		}
		coefficients := map[string]int64{}
		for k, v := range left.coefficients {
			coefficients[k] += v
		}
		for k, v := range right.coefficients {
			coefficients[k] -= v
		}
		rowCoefficients = append(rowCoefficients, coefficients)
		rowConstants = append(rowConstants, new(big.Int).Sub(right.constant, left.constant))
		for k := range left.coefficients {
			names[k] = true
		}
		for k := range right.coefficients {
			names[k] = true
		}
	}

	order := sortedKeys(names)
	width := len(order)
	rowCount := len(rowCoefficients)
	matrix := make([][]Fraction, rowCount)
	for r := 0; r < rowCount; r++ {
		matrix[r] = make([]Fraction, width+1)
		for c := 0; c < width; c++ {
			matrix[r][c] = FractionOf(rowCoefficients[r][order[c]])
		}
		matrix[r][width] = FractionOfBig(rowConstants[r])
	}

	pivotRow := 0
	var pivotColumns []int
	for column := 0; column < width; column++ {
		pivot := -1
		for r := pivotRow; r < rowCount; r++ {
			if !matrix[r][column].IsZero() {
				pivot = r
				break
			}
		}
		if pivot < 0 {
			continue
		}
		matrix[pivotRow], matrix[pivot] = matrix[pivot], matrix[pivotRow]
		divisor := matrix[pivotRow][column]
		for c := 0; c <= width; c++ {
			v, err := matrix[pivotRow][c].Divide(divisor)
			if err != nil {
				return nil, err
			}
			matrix[pivotRow][c] = v
		}
		for r := 0; r < rowCount; r++ {
			if r != pivotRow && !matrix[r][column].IsZero() {
				factor := matrix[r][column]
				for c := 0; c <= width; c++ {
					matrix[r][c] = matrix[r][c].Minus(factor.Times(matrix[pivotRow][c]))
				}
			}
		}
		pivotColumns = append(pivotColumns, column)
		pivotRow++
	}
	for r := pivotRow; r < rowCount; r++ {
		if !matrix[r][width].IsZero() {
			return nil, nil // 0 = nonzero: contradiction
		}
	}
	if len(pivotColumns) < width {
		return nil, nil // some variable is not determined
	}
	result := map[string]Fraction{}
	for index, column := range pivotColumns {
		result[order[column]] = matrix[index][width]
	}
	return result, nil
}

// SolveByBruteForce is an independent oracle for small systems: try every assignment of integers in
// [low, high] and return the mapping if exactly one satisfies every equation, nil if none or several do.
func SolveByBruteForce(text string, low, high int) (map[string]Fraction, error) {
	var equations [][2]side
	names := map[string]bool{}
	for _, line := range nonBlankLines(text) {
		at := strings.Index(line, "=")
		if at < 0 {
			return nil, errors.New("missing '='")
		}
		left, err := parseSide(line[:at])
		if err != nil {
			return nil, err
		}
		right, err := parseSide(line[at+1:])
		if err != nil {
			return nil, err
		}
		equations = append(equations, [2]side{left, right})
		for k := range left.coefficients {
			names[k] = true
		}
		for k := range right.coefficients {
			names[k] = true
		}
	}
	order := sortedKeys(names)
	values := make([]int, len(order))
	for i := range values {
		values[i] = low
	}
	var found map[string]Fraction
	for {
		assignment := map[string]int64{}
		for i, v := range values {
			assignment[order[i]] = int64(v)
		}
		all := true
		for _, equation := range equations {
			if evaluate(equation[0], assignment).Cmp(evaluate(equation[1], assignment)) != 0 {
				all = false
				break
			}
		}
		if all {
			if found != nil {
				return nil, nil
			}
			found = map[string]Fraction{}
			for i, v := range values {
				found[order[i]] = FractionOf(int64(v))
			}
		}
		position := len(values) - 1 // odometer increment, last variable fastest
		for position >= 0 && values[position] == high {
			values[position] = low
			position--
		}
		if position < 0 {
			return found, nil
		}
		values[position]++
	}
}

// SolveByBruteForceDefault searches -8..8.
func SolveByBruteForceDefault(text string) (map[string]Fraction, error) {
	return SolveByBruteForce(text, -8, 8)
}

func evaluate(s side, assignment map[string]int64) *big.Int {
	total := new(big.Int).Set(s.constant)
	for name, coefficient := range s.coefficients {
		total.Add(total, new(big.Int).Mul(big.NewInt(coefficient), big.NewInt(assignment[name])))
	}
	return total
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

// sameSolution compares two results, where nil means "no solution".
func sameSolution(a, b map[string]Fraction) bool {
	if a == nil || b == nil {
		return a == nil && b == nil
	}
	if len(a) != len(b) {
		return false
	}
	for k, v := range a {
		w, ok := b[k]
		if !ok || !v.Equal(w) {
			return false
		}
	}
	return true
}

// showMap prints a result like Java's TreeMap: sorted by name, "null" for no solution.
func showMap(m map[string]Fraction) string {
	if m == nil {
		return "null"
	}
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	parts := make([]string, len(keys))
	for i, k := range keys {
		parts[i] = k + "=" + m[k].String()
	}
	return "{" + strings.Join(parts, ", ") + "}"
}

// expect builds an expected map from alternating name, value pairs (int or Fraction values).
func expect(pairs ...any) map[string]Fraction {
	m := map[string]Fraction{}
	for i := 0; i < len(pairs); i += 2 {
		switch v := pairs[i+1].(type) {
		case Fraction:
			m[pairs[i].(string)] = v
		case int:
			m[pairs[i].(string)] = FractionOf(int64(v))
		}
	}
	return m
}

func show(text string) string {
	return "'" + strings.ReplaceAll(text, "\n", "\\n") + "'"
}

func main() {
	prompt := "y = x + 1\n5 = x + 3\n10 = z + y + 2"
	result, _ := SolveEquations(prompt)
	check(1, sameSolution(expect("x", 2, "y", 3, "z", 5), result),
		"prompt example | Expected: {x=2, y=3, z=5}, Got: "+showMap(result))

	texts := []string{
		"x = 4",
		"4 = x",
		"x + x = 6",
		"2 = x + x + x",
		"x + 3 = x + 5", // contradiction
		"x = 1\nx = 2",
		"x + y = 3", // undetermined
		"x = y + 1\ny = x + 1",
		"x + y = 10\nx = y + 2",
		"a = b + c\nb = 1\nc = 2\n\n",
		"x = x", // x never constrained
		"5 = 5",
		"5 = 6",
		"",
		"x + 1 = 1",
	}
	twoThirds, _ := FractionRatio(2, 3)
	expecteds := []map[string]Fraction{
		expect("x", 4),
		expect("x", 4),
		expect("x", 3),
		expect("x", twoThirds),
		nil,
		nil,
		nil,
		nil,
		expect("x", 6, "y", 4),
		expect("a", 3, "b", 1, "c", 2),
		nil,
		expect(),
		nil,
		expect(),
		expect("x", 0),
	}
	number := 1
	for i, text := range texts {
		number++
		result, _ = SolveEquations(text)
		check(number, sameSolution(expecteds[i], result),
			fmt.Sprintf("%s | Expected: %s, Got: %s", show(text), showMap(expecteds[i]), showMap(result)))
	}

	number++
	malformed := []string{"x", "x = ", " = 3", "x == 3", "x = 3 = 4", "x + = 3", "x * 2 = 4", "3x = 6", "x = -", "x y = 3"}
	var accepted []string
	for _, text := range malformed {
		if _, err := SolveEquations(text); err == nil {
			accepted = append(accepted, text)
		}
	}
	check(number, len(accepted) == 0, fmt.Sprintf("malformed lines return an error | Accepted: %q", accepted))

	number++
	// Go's math/rand stream differs from Java's Random; seed 180 gives the same kind of mix.
	rng := rand.New(rand.NewSource(180))
	var bad []string
	solved, unsolved := 0, 0
	for round := 0; round < 300; round++ {
		pool := []string{"a", "b", "c", "d"}
		rng.Shuffle(len(pool), func(i, j int) { pool[i], pool[j] = pool[j], pool[i] })
		names := pool[:1+rng.Intn(3)]
		hidden := map[string]int{}
		for _, name := range names {
			hidden[name] = rng.Intn(7)
		}
		var lines []string
		equationCount := 1 + rng.Intn(4)
		for e := 0; e < equationCount; e++ {
			termCount := 1 + rng.Intn(3)
			var terms []string
			total := 0
			for t := 0; t < termCount; t++ {
				term := names[rng.Intn(len(names))]
				terms = append(terms, term)
				total += hidden[term]
			}
			extra := rng.Intn(4)
			sum := strings.Join(terms, " + ")
			if rng.Float64() < 0.5 {
				lines = append(lines, fmt.Sprintf("%d = %s + %d", total+extra, sum, extra))
			} else {
				lines = append(lines, fmt.Sprintf("%s + %d = %d", sum, extra, total+extra))
			}
		}
		text := strings.Join(lines, "\n")
		ours, _ := SolveEquations(text)
		theirs, _ := SolveByBruteForceDefault(text)
		mentioned := map[string]bool{}
		for _, name := range names {
			if strings.Contains(text, name) {
				mentioned[name] = true
			}
		}
		if ours == nil {
			unsolved++
		} else {
			solved++
			truth := map[string]Fraction{}
			for name := range mentioned {
				truth[name] = FractionOf(int64(hidden[name]))
			}
			if !sameSolution(ours, truth) {
				bad = append(bad, text)
			}
		}
		if !sameSolution(ours, theirs) { // unique-in-range search must agree with the exact solver
			bad = append(bad, text)
		}
	}
	badText := "[]"
	if len(bad) > 0 {
		badText = show(bad[0])
	}
	check(number, len(bad) == 0 && solved > 30 && unsolved > 30,
		fmt.Sprintf("300 seeded random systems built from a hidden solution (%d determined, %d not): the exact solver returns the hidden solution (or nil) and agrees with the unique-solution search over -8..8 | Bad: %s",
			solved, unsolved, badText))

	if failures > 0 {
		os.Exit(1)
	}
}
