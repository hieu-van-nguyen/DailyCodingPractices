//go:build ignore

// This problem was asked by Jane Street.
//
// Suppose you are given a table of currency exchange rates, represented as
// a 2D array. Determine whether there is a possible arbitrage: that is,
// whether there is some sequence of trades you can make, starting with some
// amount A of any currency, so that you can end up with some amount greater
// than A of that currency.
//
// There are no transaction costs and you can trade fractional quantities.

package main

import (
	"fmt"
	"math"
	"os"
)

// weight is -log(rate); a rate that is not a positive number has no logarithm (the Python math.log raises
// ValueError).
func weight(rate float64) (float64, error) {
	if !(rate > 0) {
		return 0, fmt.Errorf("exchange rates must be positive, got %v", rate)
	}
	return -math.Log(rate), nil
}

// HasArbitrage: converting currency i to currency j multiplies your amount by rates[i][j]. A profitable cycle
// exists iff the product of rates around it exceeds 1, i.e. iff the sum of -log(rate) around it is negative --
// a negative cycle. Build that weighted graph and run Bellman-Ford from node 0; since the rate matrix is
// complete (every pair of currencies has a direct rate), every node is reachable from node 0, so a single run
// finds any negative cycle in the graph. The diagonal is ignored. A tolerance of 1e-9 absorbs floating-point
// noise in the final check.
//
// Time Complexity: O(V^3) (V-1 relaxation rounds over O(V^2) edges)
// Space Complexity: O(V)
func HasArbitrage(rates [][]float64) (bool, error) {
	n := len(rates)
	if n == 0 {
		return false, nil
	}

	inf := math.Inf(1)
	dist := make([]float64, n)
	for i := range dist {
		dist[i] = inf
	}
	dist[0] = 0.0

	for round := 0; round < n-1; round++ {
		for u := 0; u < n; u++ {
			if dist[u] == inf {
				continue
			}
			for v := 0; v < n; v++ {
				if u == v {
					continue
				}
				w, err := weight(rates[u][v])
				if err != nil {
					return false, err
				}
				if dist[u]+w < dist[v] {
					dist[v] = dist[u] + w
				}
			}
		}
	}

	for u := 0; u < n; u++ {
		if dist[u] == inf {
			continue
		}
		for v := 0; v < n; v++ {
			if u == v {
				continue
			}
			w, err := weight(rates[u][v])
			if err != nil {
				return false, err
			}
			if dist[u]+w < dist[v]-1e-9 {
				return true, nil
			}
		}
	}

	return false, nil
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

// arbitrage wraps HasArbitrage for inputs that are known to be valid.
func arbitrage(rates [][]float64) bool {
	result, err := HasArbitrage(rates)
	if err != nil {
		panic(err)
	}
	return result
}

func main() {
	noArbitrage := [][]float64{
		{1.0, 0.5, 0.25},
		{2.0, 1.0, 0.5},
		{4.0, 2.0, 1.0},
	}

	withArbitrage := [][]float64{
		{1.0, 0.8, 0.57},
		{1.25, 1.0, 0.7},
		{1.9, 1.5, 1.0},
	}

	tables := [][][]float64{noArbitrage, withArbitrage, {{1.0}}, {}}
	expected := []bool{false, true, false, false}
	notes := []string{"consistent rates", "profitable cycle exists", "single currency, trivially no arbitrage", "empty table"}
	number := 0
	for i := range tables {
		number++
		result := arbitrage(tables[i])
		check(number, result == expected[i], fmt.Sprintf("%s | Expected: %v, Got: %v", notes[i], expected[i], result))
	}

	// Extra checks.
	number++
	check(number, arbitrage([][]float64{{1.0, 2.0}, {0.6, 1.0}}) && !arbitrage([][]float64{{1.0, 2.0}, {0.5, 1.0}}),
		"two currencies: 2 * 0.6 = 1.2 is a profit, 2 * 0.5 = 1 is not")

	number++
	_, err := HasArbitrage([][]float64{{1.0, 0.0}, {1.0, 1.0}})
	check(number, err != nil, "a zero exchange rate has no logarithm: error")

	if failures > 0 {
		os.Exit(1)
	}
}
