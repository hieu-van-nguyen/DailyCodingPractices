//go:build ignore

// This problem was asked by Google.
//
// PageRank is an algorithm used by Google to rank the importance of different
// websites. While there have been changes over the years, the central idea is
// to assign each site a score based on the importance of other pages that
// link to that page.
//
// More mathematically, suppose there are N sites, and each site i has a
// certain count Ci of outgoing links. Then the score for a particular site Sj
// is defined as :
//
// score(Sj) = (1 - d) / N + d * (score(Sx) / Cx+ score(Sy) / Cy+ ... +
// score(Sz) / Cz))
//
// Here, Sx, Sy, ..., Sz denote the scores of all the other sites that have
// outgoing links to Sj, and d is a damping factor, usually set to around
// 0.85, used to model the probability that a user will stop searching.
//
// Given a directed graph of links between various websites, write a program
// that calculates each site's page rank.

package main

import (
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"sort"
	"strings"
)

// Pagerank runs power iteration on the prompt's formula, with defaults damping 0.85, tolerance 1e-12 and at
// most 100000 iterations.
func Pagerank[T comparable](links map[T][]T) (map[T]float64, error) {
	return PagerankWith(links, 0.85, 1e-12, 100_000)
}

// PagerankDamped is Pagerank with an explicit damping factor.
func PagerankDamped[T comparable](links map[T][]T, damping float64) (map[T]float64, error) {
	return PagerankWith(links, damping, 1e-12, 100_000)
}

// PagerankWith runs power iteration on the prompt's formula. Start every site at 1 / N and repeatedly recompute
//
//	score(j) = (1 - d) / N + d * sum(score(i) / C_i  for each i linking to j)
//
// until no score changes by more than tolerance. For d < 1 the update is a contraction, so it converges to the
// unique fixed point.
//
// links maps a site to the sites it links to. Sites that appear only as targets are included.
// Repeated links count once, and a link from a site to itself is ignored (the prompt sums over OTHER sites).
// A "dangling" site with no outgoing links would otherwise leak its score away; the standard convention,
// used here, is to treat it as linking to every site equally, so scores always add up to 1.
//
// Returns {site: score} (computed in the order of the site's string form, like Python's sort by repr; Go maps
// are unordered, so use SortedSites for an ordered view). The damping d must be in [0, 1), otherwise an error
// is returned.
//
// Time Complexity: O(iterations * (N + E))
// Space Complexity: O(N + E)
func PagerankWith[T comparable](links map[T][]T, damping, tolerance float64, maxIterations int) (map[T]float64, error) {
	if !(0 <= damping && damping < 1) {
		return nil, errors.New("damping must be in [0, 1)")
	}
	sites := SortedSites(links)
	n := len(sites)
	if n == 0 {
		return map[T]float64{}, nil
	}
	outgoing := outgoingIndices(links, sites)
	scores := make([]float64, n)
	for i := range scores {
		scores[i] = 1.0 / float64(n)
	}
	for iteration := 0; iteration < maxIterations; iteration++ {
		dangling := 0.0
		for s := 0; s < n; s++ {
			if len(outgoing[s]) == 0 {
				dangling += scores[s]
			}
		}
		base := (1-damping)/float64(n) + damping*dangling/float64(n)
		next := make([]float64, n)
		for i := range next {
			next[i] = base
		}
		for s := 0; s < n; s++ {
			if len(outgoing[s]) > 0 {
				share := damping * scores[s] / float64(len(outgoing[s]))
				for _, target := range outgoing[s] {
					next[target] += share
				}
			}
		}
		change := 0.0
		for s := 0; s < n; s++ {
			change = math.Max(change, math.Abs(next[s]-scores[s]))
		}
		scores = next
		if change < tolerance {
			break
		}
	}
	return toMap(sites, scores), nil
}

// PagerankByLinearSolve is an independent oracle: the scores are the solution of the linear system
// (I - d * M) s = (1 - d) / N * 1, with M the column-stochastic link matrix (dangling columns uniform). Solved by
// Gaussian elimination with partial pivoting, no iteration.
func PagerankByLinearSolve[T comparable](links map[T][]T, damping float64) map[T]float64 {
	sites := SortedSites(links)
	n := len(sites)
	outgoing := outgoingIndices(links, sites)
	matrix := make([][]float64, n)
	for i := range matrix {
		matrix[i] = make([]float64, n)
	}
	for column := 0; column < n; column++ {
		if len(outgoing[column]) > 0 {
			for _, target := range outgoing[column] {
				matrix[target][column] += 1.0 / float64(len(outgoing[column]))
			}
		} else {
			for row := 0; row < n; row++ {
				matrix[row][column] += 1.0 / float64(n)
			}
		}
	}
	system := make([][]float64, n)
	for r := 0; r < n; r++ {
		system[r] = make([]float64, n+1)
		for c := 0; c < n; c++ {
			diagonal := 0.0
			if r == c {
				diagonal = 1.0
			}
			system[r][c] = diagonal - damping*matrix[r][c]
		}
		system[r][n] = (1 - damping) / float64(n)
	}
	for col := 0; col < n; col++ {
		pivot := col
		for r := col + 1; r < n; r++ {
			if math.Abs(system[r][col]) > math.Abs(system[pivot][col]) {
				pivot = r
			}
		}
		system[col], system[pivot] = system[pivot], system[col]
		for row := 0; row < n; row++ {
			if row != col {
				factor := system[row][col] / system[col][col]
				for k := col; k <= n; k++ {
					system[row][k] -= factor * system[col][k]
				}
			}
		}
	}
	scores := make([]float64, n)
	for i := 0; i < n; i++ {
		scores[i] = system[i][n] / system[i][i]
	}
	return toMap(sites, scores)
}

// SortedSites returns all sites (sources and targets), ordered by string form. Go map iteration order is
// random, so ties between distinct sites with identical string forms are not deterministic (unlike Java).
func SortedSites[T comparable](links map[T][]T) []T {
	seen := map[T]bool{}
	var sites []T
	for site, targets := range links {
		if !seen[site] {
			seen[site] = true
			sites = append(sites, site)
		}
		for _, t := range targets {
			if !seen[t] {
				seen[t] = true
				sites = append(sites, t)
			}
		}
	}
	sort.SliceStable(sites, func(i, j int) bool {
		return fmt.Sprint(sites[i]) < fmt.Sprint(sites[j])
	})
	return sites
}

// outgoingIndices returns, for each site index, the distinct other sites (as indices) it links to.
func outgoingIndices[T comparable](links map[T][]T, sites []T) [][]int {
	index := make(map[T]int, len(sites))
	for i, s := range sites {
		index[s] = i
	}
	outgoing := make([][]int, len(sites))
	for i, s := range sites {
		distinct := map[int]bool{}
		outgoing[i] = []int{}
		for _, target := range links[s] {
			j := index[target]
			if i != j && !distinct[j] {
				distinct[j] = true
				outgoing[i] = append(outgoing[i], j)
			}
		}
	}
	return outgoing
}

func toMap[T comparable](sites []T, scores []float64) map[T]float64 {
	result := make(map[T]float64, len(sites))
	for i, s := range sites {
		result[s] = scores[i]
	}
	return result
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

func isClose(a, b, tol float64) bool {
	return math.Abs(a-b) <= math.Max(1e-9*math.Max(math.Abs(a), math.Abs(b)), tol)
}

func closeMaps[T comparable](a, b map[T]float64, tol float64) bool {
	if len(a) != len(b) {
		return false
	}
	for k, v := range a {
		w, ok := b[k]
		if !ok || !isClose(v, w, tol) {
			return false
		}
	}
	return true
}

func closeDefault[T comparable](a, b map[T]float64) bool {
	return closeMaps(a, b, 1e-9)
}

func total[T comparable](scores map[T]float64) float64 {
	sum := 0.0
	for _, v := range scores {
		sum += v
	}
	return sum
}

// show formats a score map in sorted-key order with Java-like "{k=v}" text.
func show[T comparable](scores map[T]float64) string {
	parts := []string{}
	keys := make([]T, 0, len(scores))
	for k := range scores {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool { return fmt.Sprint(keys[i]) < fmt.Sprint(keys[j]) })
	for _, k := range keys {
		parts = append(parts, fmt.Sprintf("%v=%.6f", k, scores[k]))
	}
	return "{" + strings.Join(parts, ", ") + "}"
}

func main() {
	twoSites := map[string][]string{"a": {"b"}, "b": {"a"}}
	result, _ := Pagerank(twoSites)
	check(1, closeDefault(result, map[string]float64{"a": 0.5, "b": 0.5}),
		fmt.Sprintf("two sites linking to each other share the rank equally | Got: %s", show(result)))

	links := map[string][]string{"a": {"b", "c"}, "b": {"c"}, "c": {"a"}}
	result, _ = Pagerank(links)
	check(2, isClose(total(result), 1, 1e-9) && result["c"] > result["a"] && result["a"] > result["b"],
		fmt.Sprintf("a 3-site web: scores sum to 1, c (linked from both) first, then a, then b | Got: %s", show(result)))

	first := result
	d := 0.85
	ok := isClose(first["a"], (1-d)/3+d*first["c"], 1e-9) &&
		isClose(first["b"], (1-d)/3+d*first["a"]/2, 1e-9) &&
		isClose(first["c"], (1-d)/3+d*(first["a"]/2+first["b"]), 1e-9)
	check(3, ok, "the scores satisfy the prompt's formula exactly for every site")

	empty, _ := Pagerank(map[string][]string{})
	check(4, len(empty) == 0, "no sites")

	single, _ := Pagerank(map[string][]string{"x": {}})
	check(5, closeDefault(single, map[string]float64{"x": 1.0}), "a single site holds all the rank")

	star := map[string][]string{"hub": {}, "s1": {"hub"}, "s2": {"hub"}, "s3": {"hub"}}
	result, _ = Pagerank(star)
	check(6, isClose(total(result), 1, 1e-9) && result["hub"] > 2*result["s1"] && isClose(result["s1"], result["s2"], 0),
		fmt.Sprintf("a dangling hub (no outgoing links) keeps the total at 1 | Got: %s", show(result)))

	ring := map[int][]int{}
	uniform := map[int]float64{}
	for i := 0; i < 6; i++ {
		ring[i] = []int{(i + 1) % 6}
		uniform[i] = 1.0 / 6
	}
	ringResult, _ := Pagerank(ring)
	check(7, closeDefault(ringResult, uniform), "a symmetric ring gives every site 1/6")

	zero, _ := PagerankDamped(links, 0)
	check(8, closeDefault(zero, map[string]float64{"a": 1.0 / 3, "b": 1.0 / 3, "c": 1.0 / 3}),
		"with damping 0 every site scores exactly 1/N")

	errs := []float64{}
	for _, bad := range []float64{1, 1.5, -0.1} {
		if _, err := PagerankDamped(links, bad); err == nil {
			errs = append(errs, bad)
		}
	}
	check(9, len(errs) == 0, fmt.Sprintf("damping outside [0, 1) returns an error | Accepted: %v", errs))

	rng := rand.New(rand.NewSource(143))
	dampings := []float64{0.5, 0.85, 0.99}
	bad := 0
	for round := 0; round < 200; round++ {
		n := 1 + rng.Intn(8)
		data := map[int][]int{}
		for i := 0; i < n; i++ {
			targets := []int{}
			count := rng.Intn(4)
			for k := 0; k < count; k++ {
				targets = append(targets, rng.Intn(n))
			}
			data[i] = targets
		}
		damping := dampings[rng.Intn(len(dampings))]
		iterated, _ := PagerankDamped(data, damping)
		if !closeMaps(iterated, PagerankByLinearSolve(data, damping), 1e-8) || !isClose(total(iterated), 1, 1e-8) {
			bad++
		}
	}
	check(10, bad == 0,
		fmt.Sprintf("200 seeded random webs (dangling sites, self-links, repeats) match the direct linear-system solution and sum to 1 | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
