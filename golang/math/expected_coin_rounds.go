//go:build ignore

// This problem was asked by Microsoft.
//
// You have n fair coins and you flip them all at the same time. Any that
// come up tails you set aside.
//
// The ones that come up heads you flip again. How many rounds do you
// expect to play before only one coin remains?
//
// Write a function that, given n, returns the number of rounds you'd
// expect to play until one coin remains.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
)

// ExpectedRounds computes the exact expectation by recursion on the number of
// coins left.
//
// Interpretation: play stops as soon as at most one coin remains. (A round can
// knock out every remaining coin, e.g. two coins both landing tails; the
// prompt doesn't say what happens then, and "stop when no more than one coin
// is left" is the simplest consistent reading.) So E(0) = E(1) = 0.
//
// For m >= 2 coins, each round leaves k of them with probability C(m, k) / 2^m,
// so E(m) = 1 + sum_k C(m, k) / 2^m * E(k). The k = m term is E(m) itself (no
// coin was removed), so solving for E(m) gives
// E(m) = (1 + sum_{k=1}^{m-1} C(m, k) / 2^m * E(k)) / (1 - 2^-m). Binomial
// weights are computed with logarithms of factorials (a table of ln(i!) built
// by summation is used) so large n doesn't overflow. The result grows like
// log2(n), matching the intuition that each round roughly halves the coins.
//
// Returns an error if n is negative.
//
// Time Complexity: O(n^2)
// Space Complexity: O(n)
func ExpectedRounds(n int) (float64, error) {
	if n < 0 {
		return 0, errors.New("n must be non-negative")
	}
	logFactorial := make([]float64, n+2) // logFactorial[i] = ln(i!)
	for i := 2; i <= n+1; i++ {
		logFactorial[i] = logFactorial[i-1] + math.Log(float64(i))
	}

	expected := make([]float64, n+1)
	ln2 := math.Log(2)
	for m := 2; m <= n; m++ {
		total := 0.0
		for k := 1; k < m; k++ {
			weight := math.Exp(logFactorial[m] - logFactorial[k] - logFactorial[m-k] - float64(m)*ln2)
			total += weight * expected[k]
		}
		expected[m] = (1 + total) / (1 - math.Pow(2.0, float64(-m)))
	}
	return expected[n], nil
}

// SimulateRounds is a direct simulation, used only as an independent cross-check.
func SimulateRounds(n int, rng *rand.Rand) int {
	rounds := 0
	for n > 1 {
		heads := 0
		for i := 0; i < n; i++ {
			if rng.Float64() < 0.5 {
				heads++
			}
		}
		n = heads
		rounds++
	}
	return rounds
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

func close(a, b float64) bool {
	return math.Abs(a-b) <= 1e-9
}

func main() {
	result, _ := ExpectedRounds(1)
	check(1, result == 0, fmt.Sprintf("one coin needs no rounds | Expected: 0, Got: %v", result))

	result, _ = ExpectedRounds(0)
	check(2, result == 0, fmt.Sprintf("no coins | Expected: 0, Got: %v", result))

	// Two coins: play ends unless both land heads (prob 1/4), so the expected number of rounds is 1 / (3/4) = 4/3.
	result, _ = ExpectedRounds(2)
	check(3, close(result, 4.0/3), fmt.Sprintf("n=2 | Expected: %v, Got: %v", 4.0/3, result))

	// Hand-derived: E(3) = (1 + 3 * (4/3) / 8) / (7/8) = 12/7.
	result, _ = ExpectedRounds(3)
	check(4, close(result, 12.0/7), fmt.Sprintf("n=3 | Expected: %v, Got: %v", 12.0/7, result))

	if _, err := ExpectedRounds(-1); err != nil {
		check(5, true, "n=-1 returns an error")
	} else {
		check(5, false, "n=-1 | Expected: error, Got: no error")
	}

	result, _ = ExpectedRounds(1024)
	check(6, 9.5 < result && result < 10.5, fmt.Sprintf("n=1024 is about log2(1024)=10 | Expected: 9.5 < E < 10.5, Got: %v", result))

	// Cross-check the recursion against an independent Monte Carlo simulation. The generator is seeded, so this
	// is deterministic.
	rng := rand.New(rand.NewSource(12345))
	trials := 20000
	var totalRounds int64
	for t := 0; t < trials; t++ {
		totalRounds += int64(SimulateRounds(8, rng))
	}
	simulated := float64(totalRounds) / float64(trials)
	exact, _ := ExpectedRounds(8)
	check(7, math.Abs(simulated-exact) < 0.05, fmt.Sprintf("n=8 simulation (seeded) vs recursion | Exact: %.4f, Simulated: %.4f",
		exact, simulated))

	if failures > 0 {
		os.Exit(1)
	}
}
