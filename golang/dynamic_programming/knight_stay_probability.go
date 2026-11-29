//go:build ignore

// This problem was asked by Two Sigma.
//
// A knight is placed on a given square on an 8 x 8 chessboard. It is then
// moved randomly several times, where each move is a standard knight move. If
// the knight jumps off the board at any point, however, it is not allowed to
// jump back on.
//
// After k moves, what is the probability that the knight remains on the
// board?

package main

import (
	"errors"
	"fmt"
	"math/big"
	"os"
)

var knightMoves = [8][2]int{{-2, -1}, {-2, 1}, {-1, -2}, {-1, 2}, {1, -2}, {1, 2}, {2, -1}, {2, 1}}

// Fraction is an exact rational number (big integer numerator / positive denominator, always in lowest
// terms); it plays the role of Python's fractions.Fraction. Values are immutable: every operation returns a
// new Fraction.
type Fraction struct {
	r *big.Rat
}

// FractionOf builds numerator / denominator; a zero denominator returns an error.
func FractionOf(numerator, denominator *big.Int) (Fraction, error) {
	if denominator.Sign() == 0 {
		return Fraction{}, errors.New("zero denominator")
	}
	return Fraction{new(big.Rat).SetFrac(numerator, denominator)}, nil
}

// FractionOfInts builds numerator / denominator from int64 values (denominator must be non-zero).
func FractionOfInts(numerator, denominator int64) (Fraction, error) {
	return FractionOf(big.NewInt(numerator), big.NewInt(denominator))
}

// mustFraction is a test helper for fractions with a known non-zero denominator.
func mustFraction(numerator, denominator int64) Fraction {
	f, err := FractionOfInts(numerator, denominator)
	if err != nil {
		panic(err)
	}
	return f
}

var (
	fractionZero = Fraction{new(big.Rat)}
	fractionOne  = Fraction{big.NewRat(1, 1)}
)

// Plus returns f + other.
func (f Fraction) Plus(other Fraction) Fraction {
	return Fraction{new(big.Rat).Add(f.r, other.r)}
}

// DividedBy returns f / divisor; a zero divisor returns an error.
func (f Fraction) DividedBy(divisor int64) (Fraction, error) {
	if divisor == 0 {
		return Fraction{}, errors.New("division by zero")
	}
	return Fraction{new(big.Rat).Quo(f.r, new(big.Rat).SetInt64(divisor))}, nil
}

// IsZero reports whether f is zero.
func (f Fraction) IsZero() bool {
	return f.r.Sign() == 0
}

// Denominator returns the (positive) denominator in lowest terms.
func (f Fraction) Denominator() *big.Int {
	return new(big.Int).Set(f.r.Denom())
}

// Compare returns -1, 0 or +1 as f is less than, equal to or greater than other.
func (f Fraction) Compare(other Fraction) int {
	return f.r.Cmp(other.r)
}

// Equals reports whether f and other are the same number.
func (f Fraction) Equals(other Fraction) bool {
	return f.r.Cmp(other.r) == 0
}

// Float64 returns the nearest float64 value.
func (f Fraction) Float64() float64 {
	v, _ := f.r.Float64()
	return v
}

// String renders "n" for integers and "n/d" otherwise.
func (f Fraction) String() string {
	if f.r.IsInt() {
		return f.r.Num().String()
	}
	return f.r.Num().String() + "/" + f.r.Denom().String()
}

// KnightStayProbability8 is the same as KnightStayProbabilityOn for an 8 x 8 board and the corner start (0, 0).
func KnightStayProbability8(k int) (Fraction, error) {
	return KnightStayProbabilityOn(k, 0, 0, 8)
}

// KnightStayProbabilityAt is the same as KnightStayProbabilityOn for an 8 x 8 board.
func KnightStayProbabilityAt(k, row, col int) (Fraction, error) {
	return KnightStayProbabilityOn(k, row, col, 8)
}

// KnightStayProbabilityOn: each move picks one of the 8 knight jumps with probability 1/8 (jumps that leave
// the board are still chosen, they just end the knight's time on the board for good, since it may not
// return). So the probability of still being on the board after k moves is the probability mass that has
// never left.
//
// DP over moves: mass[r][c] is the probability that after j moves the knight is on the board AND
// standing on (r, c). One more move sends 1/8 of each square's mass to every jump that lands on the board;
// the mass sent off the board is dropped. The answer is the total mass left after k moves. Fractions keep it
// exact (the answer is always a multiple of 1/8^k).
//
// The start is a (row, col) on the size x size board, and k >= 0 (an error is returned otherwise). With
// k = 0 the answer is 1.
//
// Time Complexity: O(k * size^2 * 8)
// Space Complexity: O(size^2)
func KnightStayProbabilityOn(k, row, col, size int) (Fraction, error) {
	if k < 0 {
		return Fraction{}, errors.New("k must not be negative")
	}
	if !(0 <= row && row < size && 0 <= col && col < size) {
		return Fraction{}, errors.New("the start square must be on the board")
	}

	mass := zeros(size)
	mass[row][col] = fractionOne
	for move := 0; move < k; move++ {
		after := zeros(size)
		for r := 0; r < size; r++ {
			for c := 0; c < size; c++ {
				if !mass[r][c].IsZero() {
					share, _ := mass[r][c].DividedBy(8)
					for _, d := range knightMoves {
						nr := r + d[0]
						nc := c + d[1]
						if 0 <= nr && nr < size && 0 <= nc && nc < size {
							after[nr][nc] = after[nr][nc].Plus(share)
						}
					}
				}
			}
		}
		mass = after
	}
	total := fractionZero
	for _, line := range mass {
		for _, value := range line {
			total = total.Plus(value)
		}
	}
	return total, nil
}

func zeros(size int) [][]Fraction {
	grid := make([][]Fraction, size)
	for i := range grid {
		grid[i] = make([]Fraction, size)
		for j := range grid[i] {
			grid[i][j] = fractionZero
		}
	}
	return grid
}

// KnightStayProbabilityByPaths is an independent oracle: count the move sequences (out of 8^k) that never
// leave the board.
func KnightStayProbabilityByPaths(k, row, col, size int) Fraction {
	denominator := new(big.Int).Exp(big.NewInt(8), big.NewInt(int64(k)), nil)
	f, _ := FractionOf(big.NewInt(count(row, col, k, size)), denominator)
	return f
}

// KnightStayProbabilityByPaths8 is KnightStayProbabilityByPaths for an 8 x 8 board.
func KnightStayProbabilityByPaths8(k, row, col int) Fraction {
	return KnightStayProbabilityByPaths(k, row, col, 8)
}

func count(r, c, movesLeft, size int) int64 {
	if movesLeft == 0 {
		return 1
	}
	var total int64
	for _, d := range knightMoves {
		nr := r + d[0]
		nc := c + d[1]
		if 0 <= nr && nr < size && 0 <= nc && nc < size {
			total += count(nr, nc, movesLeft-1, size)
		}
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

// at is a test helper for the 8 x 8 board with a known-valid start.
func at(k, row, col int) Fraction {
	f, err := KnightStayProbabilityAt(k, row, col)
	if err != nil {
		panic(err)
	}
	return f
}

// on is a test helper for any board size with a known-valid start.
func on(k, row, col, size int) Fraction {
	f, err := KnightStayProbabilityOn(k, row, col, size)
	if err != nil {
		panic(err)
	}
	return f
}

func main() {
	check(1, at(0, 3, 4).Equals(fractionOne),
		"with no moves the knight is certainly still on the board")
	check(2, at(1, 0, 0).Equals(mustFraction(1, 4)),
		"one move from a corner: only 2 of 8 jumps stay on the board")
	check(3, at(1, 3, 3).Equals(fractionOne),
		"one move from a central square: all 8 jumps stay on")
	check(4, at(1, 0, 3).Equals(mustFraction(1, 2)),
		fmt.Sprintf("one move from the middle of an edge: 4 of 8 stay | Got: %s", at(1, 0, 3)))

	starts := [][2]int{{0, 0}, {0, 3}, {1, 1}, {3, 3}, {2, 5}, {7, 7}}
	bad := []string{}
	for k := 0; k < 6; k++ {
		for _, s := range starts {
			if !at(k, s[0], s[1]).Equals(KnightStayProbabilityByPaths8(k, s[0], s[1])) {
				bad = append(bad, fmt.Sprintf("(%d, %d,%d)", k, s[0], s[1]))
			}
		}
	}
	check(5, len(bad) == 0, fmt.Sprintf("k up to 5 from six different squares: equals counting all 8^k move sequences | Bad: %v", bad))

	values := make([]Fraction, 12)
	for k := 0; k < 12; k++ {
		values[k] = at(k, 0, 0)
	}
	nonIncreasing := true
	for i := 0; i+1 < len(values); i++ {
		nonIncreasing = nonIncreasing && values[i].Compare(values[i+1]) >= 0
	}
	check(6, nonIncreasing && values[11].Compare(values[1]) < 0, "the probability never increases as k grows")

	symmetric := at(4, 0, 0).Equals(at(4, 0, 7)) &&
		at(4, 0, 0).Equals(at(4, 7, 0)) &&
		at(4, 0, 0).Equals(at(4, 7, 7))
	m := at(5, 2, 6)
	mirrored := m.Equals(at(5, 5, 1)) && m.Equals(at(5, 2, 1)) && m.Equals(at(5, 5, 6))
	check(7, symmetric && mirrored, "the four corners (and mirror-image squares) give identical answers")

	result := at(7, 4, 4)
	eightPow7 := new(big.Int).Exp(big.NewInt(8), big.NewInt(7), nil)
	denominatorOk := new(big.Int).Mod(eightPow7, result.Denominator()).Sign() == 0
	check(8, denominatorOk && result.Compare(fractionZero) > 0 && result.Compare(fractionOne) < 0,
		fmt.Sprintf("exact result for k = 7: a fraction with denominator dividing 8^7 | Got: %s", result))

	after100 := at(100, 3, 3).Float64()
	check(9, 0 < after100 && after100 < 1e-6,
		fmt.Sprintf("after 100 moves the knight has almost surely fallen off (%.3e)", after100))

	bad = []string{}
	for size := 3; size <= 5; size++ {
		sizeStarts := [][2]int{{0, 0}, {1, 1}, {size - 1, 1}}
		for k := 0; k < 5; k++ {
			for _, s := range sizeStarts {
				if !on(k, s[0], s[1], size).Equals(KnightStayProbabilityByPaths(k, s[0], s[1], size)) {
					bad = append(bad, fmt.Sprintf("(%d, %d, %d,%d)", size, k, s[0], s[1]))
				}
			}
		}
	}
	ok := len(bad) == 0 && on(1, 1, 1, 3).Equals(fractionZero) &&
		on(1, 0, 0, 5).Equals(mustFraction(1, 4))
	check(10, ok, fmt.Sprintf("other board sizes (3, 4, 5) match path counting; on a 3 x 3 board no jump from the centre stays on | Bad: %v", bad))

	invalid := [][3]int{{-1, 0, 0}, {1, 8, 0}, {1, 0, -1}}
	errs := []string{}
	for _, a := range invalid {
		if _, err := KnightStayProbabilityAt(a[0], a[1], a[2]); err == nil {
			errs = append(errs, fmt.Sprintf("(%d, %d,%d)", a[0], a[1], a[2]))
		}
	}
	check(11, len(errs) == 0, fmt.Sprintf("negative k or an off-board start returns an error | Accepted: %v", errs))

	if failures > 0 {
		os.Exit(1)
	}
}
