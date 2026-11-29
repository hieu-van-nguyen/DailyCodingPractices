//go:build ignore

// This problem was asked by Two Sigma.
//
// Alice wants to join her school's Probability Student Club. Membership
// dues are computed via one of two simple probabilistic games.
//
// The first game: roll a die repeatedly. Stop rolling once you get a five
// followed by a six. Your number of rolls is the amount you pay, in
// dollars.
//
// The second game: same, except that the stopping condition is a five
// followed by a five.
//
// Which of the two games should Alice elect to play? Does it even matter?
// Write a program to simulate the two games and calculate their expected
// value.
//
// Answer: it matters. Game 1 (five then six) costs 36 dollars on average;
// game 2 (five then five) costs 42. Alice should choose the first game.
// Both patterns occur at the same long-run rate (one position in 36), but
// "55" can overlap itself (555 contains it twice) so its matches arrive in
// clumps and the first one takes longer. Concretely, after rolling a 5, a
// miss in game 1 can still be a 5, which keeps the partial match alive; a
// miss in game 2 is never a 5, so progress always resets to zero.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"math/rand"
	"os"
	"slices"
	"sort"
)

// Fraction is an exact rational number (always in lowest terms), playing the
// role of Python's fractions.Fraction for the Gaussian elimination below.
// It is immutable: every operation returns a new Fraction.
type Fraction struct {
	r *big.Rat
}

// FractionOf builds numerator/denominator. The denominator must be non-zero
// (big.NewRat panics otherwise, like Java's ArithmeticException).
func FractionOf(numerator, denominator int64) Fraction {
	return Fraction{big.NewRat(numerator, denominator)}
}

var (
	fractionZero = FractionOf(0, 1)
	fractionOne  = FractionOf(1, 1)
)

func (f Fraction) Plus(o Fraction) Fraction {
	return Fraction{new(big.Rat).Add(f.r, o.r)}
}

func (f Fraction) Minus(o Fraction) Fraction {
	return Fraction{new(big.Rat).Sub(f.r, o.r)}
}

func (f Fraction) Times(o Fraction) Fraction {
	return Fraction{new(big.Rat).Mul(f.r, o.r)}
}

// DividedBy returns an error (Java: ArithmeticException) for a zero divisor.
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

// ExpectedRollsFormula is the closed form for the expected number of rolls
// until pattern first appears as a consecutive run: the sum of faces^k over
// every k for which the pattern's first k symbols equal its last k symbols
// (including k = len(pattern) itself). Self-overlap adds terms, which is
// exactly why "55" takes longer than "56". The result is an int64; an error
// is returned if it would overflow.
//
// Time Complexity: O(len(pattern)^2)
// Space Complexity: O(1)
func ExpectedRollsFormula(pattern []int, faces int) (int64, error) {
	n := len(pattern)
	var total int64
	var power int64 = 1
	for k := 1; k <= n; k++ {
		if faces > 0 && power > math.MaxInt64/int64(faces) {
			return 0, errors.New("long overflow")
		}
		power *= int64(faces)
		if slices.Equal(pattern[:k], pattern[n-k:]) {
			if total > math.MaxInt64-power {
				return 0, errors.New("long overflow")
			}
			total += power
		}
	}
	return total, nil
}

// ExpectedRollsFormulaDefault is ExpectedRollsFormula for a six-sided die.
func ExpectedRollsFormulaDefault(pattern ...int) (int64, error) {
	return ExpectedRollsFormula(pattern, 6)
}

// ExpectedRollsExact is an independent exact computation, by solving the
// linear equations of the pattern-matching automaton: state i means "the last
// i rolls match the first i symbols of the pattern".
// E[i] = 1 + sum over each face of (1/faces) * E[next state], with
// E[len(pattern)] = 0. The system is solved with Gaussian elimination in exact
// fractions. All faces that do not occur in the pattern behave identically and
// are lumped into one "other" symbol that always resets the state to 0.
func ExpectedRollsExact(pattern []int, faces int) (Fraction, error) {
	n := len(pattern)
	if n == 0 {
		return Fraction{}, errors.New("pattern must not be empty")
	}
	seen := map[int]struct{}{}
	for _, symbol := range pattern {
		seen[symbol] = struct{}{}
	}
	distinct := make([]int, 0, len(seen))
	for symbol := range seen {
		distinct = append(distinct, symbol)
	}
	sort.Ints(distinct)
	otherFaces := faces - len(distinct)

	// Equations: E[i] - sum_s w[s] * E[next(i, s)] = 1 for i < n; E[n] = 0.
	matrix := make([][]Fraction, n)
	for i := range matrix {
		matrix[i] = make([]Fraction, n+1)
		for j := range matrix[i] {
			matrix[i][j] = fractionZero
		}
	}
	for i := 0; i < n; i++ {
		matrix[i][i] = matrix[i][i].Plus(fractionOne)
		for _, symbol := range distinct {
			j := nextState(pattern, i, symbol)
			if j < n {
				matrix[i][j] = matrix[i][j].Minus(FractionOf(1, int64(faces)))
			}
		}
		// the "other" symbol always resets to state 0
		matrix[i][0] = matrix[i][0].Minus(FractionOf(int64(otherFaces), int64(faces)))
		matrix[i][n] = fractionOne
	}

	for col := 0; col < n; col++ {
		pivot := -1
		for r := col; r < n; r++ {
			if !matrix[r][col].IsZero() {
				pivot = r
				break
			}
		}
		if pivot < 0 {
			return Fraction{}, errors.New("singular system")
		}
		matrix[col], matrix[pivot] = matrix[pivot], matrix[col]
		scale := matrix[col][col]
		for c := 0; c <= n; c++ {
			v, err := matrix[col][c].DividedBy(scale)
			if err != nil {
				return Fraction{}, err
			}
			matrix[col][c] = v
		}
		for r := 0; r < n; r++ {
			if r != col && !matrix[r][col].IsZero() {
				factor := matrix[r][col]
				for c := 0; c <= n; c++ {
					matrix[r][c] = matrix[r][c].Minus(factor.Times(matrix[col][c]))
				}
			}
		}
	}
	return matrix[0][n], nil
}

// ExpectedRollsExactDefault is ExpectedRollsExact for a six-sided die.
func ExpectedRollsExactDefault(pattern ...int) (Fraction, error) {
	return ExpectedRollsExact(pattern, 6)
}

// nextState is the automaton transition: the longest prefix of the pattern
// that is a suffix of (first `state` symbols + symbol).
func nextState(pattern []int, state, symbol int) int {
	n := len(pattern)
	text := make([]int, state+1)
	copy(text, pattern)
	text[state] = symbol
	for length := min(len(text), n); length >= 1; length-- {
		matches := true
		for i := 0; i < length && matches; i++ {
			matches = text[len(text)-length+i] == pattern[i]
		}
		if matches {
			return length
		}
	}
	return 0
}

// SimulateGame plays one game and returns the number of rolls it took.
func SimulateGame(pattern []int, rng *rand.Rand, faces int) int {
	recent := make([]int, len(pattern)) // the last len(pattern) rolls, oldest first
	rolls := 0
	for {
		copy(recent, recent[1:])
		recent[len(recent)-1] = rng.Intn(faces) + 1
		rolls++
		if rolls >= len(pattern) && slices.Equal(recent, pattern) {
			return rolls
		}
	}
}

// SimulateExpectedRolls averages the number of rolls over many games.
func SimulateExpectedRolls(pattern []int, trials int, rng *rand.Rand) float64 {
	var total int64
	for t := 0; t < trials; t++ {
		total += int64(SimulateGame(pattern, rng, 6))
	}
	return float64(total) / float64(trials)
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
	game1 := []int{5, 6}
	game2 := []int{5, 5}

	result1, _ := ExpectedRollsFormulaDefault(game1...)
	result2, _ := ExpectedRollsFormulaDefault(game2...)
	check(1, result1 == 36, fmt.Sprintf("game 1 (five then six), formula | Expected: 36, Got: %d", result1))
	check(2, result2 == 42, fmt.Sprintf("game 2 (five then five), formula | Expected: 42, Got: %d", result2))

	exact1, _ := ExpectedRollsExactDefault(game1...)
	exact2, _ := ExpectedRollsExactDefault(game2...)
	check(3, exact1.Equals(FractionOf(36, 1)) && exact2.Equals(FractionOf(42, 1)),
		fmt.Sprintf("exact automaton solve agrees: 36 and 42 | Got: %v, %v", exact1, exact2))

	others := [][]int{{1}, {1, 2}, {1, 1}, {1, 2, 1}, {3, 3, 3}, {1, 2, 3}, {2, 1, 2, 1}, {4, 4, 5}}
	ok := true
	for _, p := range others {
		formula, _ := ExpectedRollsFormulaDefault(p...)
		exact, _ := ExpectedRollsExactDefault(p...)
		ok = FractionOf(formula, 1).Equals(exact) && ok
	}
	check(4, ok, "formula equals the exact solver on 8 other patterns, incl. overlapping ones")

	check(5, result1 < result2, "game 1 is cheaper, so Alice should pick it")

	// Single-symbol check with a known answer: waiting for one specific face takes 6 rolls on average.
	single, _ := ExpectedRollsFormulaDefault(3)
	check(6, single == 6, "one specific face: 6 rolls")

	// Seeded Monte Carlo: deterministic, loose tolerance against the exact answers.
	rng := rand.New(rand.NewSource(2026))
	sim1 := SimulateExpectedRolls(game1, 30000, rng)
	sim2 := SimulateExpectedRolls(game2, 30000, rng)
	ok = math.Abs(sim1-36) < 1.5 && math.Abs(sim2-42) < 1.5 && sim1 < sim2
	check(7, ok, "seeded simulation (30000 games each) is near 36 and 42 | Got: "+
		fmt.Sprintf("%.2f, %.2f", sim1, sim2))

	if failures > 0 {
		os.Exit(1)
	}
}
