//go:build ignore

// This problem was asked by Square.
//
// The Sieve of Eratosthenes is an algorithm used to generate all prime
// numbers smaller than N. The method is to take increasingly larger prime
// numbers, and mark their multiples as composite.
//
// For example, to find all primes less than 100, we would first mark
// [4, 6, 8, ...] (multiples of two), then [6, 9, 12, ...] (multiples of
// three), and so on. Once we have done this for all primes less than N, the
// unmarked numbers that remain will be prime.
//
// Implement this algorithm.
//
// Bonus: Create a generator that produces primes indefinitely (that is,
// without taking N as an input)

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
	"slices"
)

// Sieve returns every prime below n, in increasing order. A table marks each number as possibly prime;
// for every prime p with p * p < n, all of its multiples from p * p upward are crossed off (smaller
// multiples have a smaller prime factor and were already crossed off). What is left unmarked is prime.
// For n <= 2 the result is empty.
//
// Time Complexity: O(n log log n)
// Space Complexity: O(n)
func Sieve(n int) []int {
	if n <= 2 {
		return []int{}
	}

	composite := make([]bool, n)
	composite[0] = true
	composite[1] = true
	for p := 2; p*p < n; p++ {
		if !composite[p] {
			for multiple := p * p; multiple < n; multiple += p {
				composite[multiple] = true
			}
		}
	}
	count := 0
	for _, flag := range composite {
		if !flag {
			count++
		}
	}
	primes := make([]int, 0, count)
	for i := 0; i < n; i++ {
		if !composite[i] {
			primes = append(primes, i)
		}
	}
	return primes
}

var errOverflow = errors.New("prime square overflows int64")

// PrimeGenerator is the bonus: an unbounded generator (HasNext() is always true). Instead of a fixed
// table, keep a map from each upcoming composite number to the primes that will hit it. When the
// counter n is not in the map it is prime: yield it and schedule its square (smaller multiples were
// scheduled by smaller primes). When n is in the map it is composite: move each recorded prime on to
// its next multiple, n + p. Values are int64; an error is returned once a prime's square would
// overflow an int64 (primes beyond about 3 billion).
//
// Time Complexity: O(log log n) amortised per number
// Space Complexity: O(number of primes below sqrt(n)) in the map
type PrimeGenerator struct {
	upcoming map[int64][]int64
	n        int64
}

// NewPrimeGenerator returns a generator positioned before the first prime, 2.
func NewPrimeGenerator() *PrimeGenerator {
	return &PrimeGenerator{upcoming: map[int64][]int64{}, n: 2}
}

// HasNext is always true: the sequence of primes never ends.
func (g *PrimeGenerator) HasNext() bool {
	return true
}

// Next returns the next prime.
func (g *PrimeGenerator) Next() (int64, error) {
	for {
		current := g.n
		g.n++
		factors, composite := g.upcoming[current]
		if !composite {
			if current > math.MaxInt64/current {
				return 0, errOverflow
			}
			g.upcoming[current*current] = []int64{current}
			return current, nil
		}
		delete(g.upcoming, current)
		for _, p := range factors {
			g.upcoming[current+p] = append(g.upcoming[current+p], p)
		}
	}
}

// IsPrimeByTrialDivision is an independent oracle.
func IsPrimeByTrialDivision(n int64) bool {
	if n < 2 {
		return false
	}
	for d := int64(2); d*d <= n; d++ {
		if n%d == 0 {
			return false
		}
	}
	return true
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

func take(generator *PrimeGenerator, count int) []int64 {
	result := make([]int64, count)
	for i := 0; i < count; i++ {
		v, err := generator.Next()
		if err != nil {
			panic(err)
		}
		result[i] = v
	}
	return result
}

func widen(values []int) []int64 {
	result := make([]int64, len(values))
	for i, v := range values {
		result[i] = int64(v)
	}
	return result
}

func main() {
	below100 := []int64{2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97}
	result := Sieve(100)
	check(1, slices.Equal(widen(result), below100), fmt.Sprintf("primes below 100 (25 of them) | Got %d primes", len(result)))

	ok := len(Sieve(0)) == 0 && len(Sieve(1)) == 0 && len(Sieve(2)) == 0 && slices.Equal(Sieve(3), []int{2}) &&
		len(Sieve(-7)) == 0
	check(2, ok, "tiny limits; the bound itself is excluded")

	ok = slices.Equal(Sieve(11), []int{2, 3, 5, 7}) && slices.Equal(Sieve(12), []int{2, 3, 5, 7, 11})
	check(3, ok, "n is exclusive: Sieve(11) leaves out 11")

	result = Sieve(1000000)
	check(4, len(result) == 78498 && result[len(result)-1] == 999983,
		fmt.Sprintf("78498 primes below a million, the last is 999983 | Got: %d, %d", len(result), result[len(result)-1]))

	primeSet := map[int]bool{}
	for _, p := range Sieve(2000) {
		primeSet[p] = true
	}
	var bad []int
	for n := 0; n < 2000; n++ {
		if primeSet[n] != IsPrimeByTrialDivision(int64(n)) {
			bad = append(bad, n)
		}
	}
	check(5, len(bad) == 0, fmt.Sprintf("every n below 2000 agrees with trial division | Bad: %v", bad[:min(3, len(bad))]))

	check(6, slices.Equal(take(NewPrimeGenerator(), 25), below100), "the generator's first 25 values are the primes below 100")

	tenThousand := take(NewPrimeGenerator(), 10000)
	ok = slices.Equal(tenThousand, widen(Sieve(104730))) && tenThousand[len(tenThousand)-1] == 104729
	check(7, ok, "the generator's first 10000 primes equal the sieve's; the 10000th is 104729")

	generator := NewPrimeGenerator()
	taken := take(generator, 5)
	resumed := take(generator, 5)
	both := append(slices.Clone(taken), resumed...)
	check(8, slices.Equal(both, below100[:10]), fmt.Sprintf("the generator resumes where it left off | Got: %v", both))

	if failures > 0 {
		os.Exit(1)
	}
}
