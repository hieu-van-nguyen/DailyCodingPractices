//go:build ignore

// This problem was asked by Google.
//
// Given a set of points (x, y) on a 2D cartesian plane, find the two closest
// points. For example, given the points [(1, 1), (-1, -1), (3, 4), (6, 1),
// (-1, -6), (-4, -3)], return [(-1, -1), (1, 1)]

package main

import (
	"cmp"
	"errors"
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"strings"
)

var (
	errTooFewPoints = errors.New("need at least two points")
	errOverflow     = errors.New("int64 overflow")
)

// Point is a point with integer coordinates; natural order is by x, then by y (like Python tuples).
type Point struct {
	X, Y int64
}

func (p Point) String() string {
	return fmt.Sprintf("(%d, %d)", p.X, p.Y)
}

func comparePoints(a, b Point) int {
	if c := cmp.Compare(a.X, b.X); c != 0 {
		return c
	}
	return cmp.Compare(a.Y, b.Y)
}

func compareByYThenX(a, b Point) int {
	if c := cmp.Compare(a.Y, b.Y); c != 0 {
		return c
	}
	return cmp.Compare(a.X, b.X)
}

// Exact int64 arithmetic (Java's Math.*Exact): overflow returns errOverflow.

func subExact(a, b int64) (int64, error) {
	c := a - b
	if (a >= 0) != (b >= 0) && (c >= 0) != (a >= 0) {
		return 0, errOverflow
	}
	return c, nil
}

func addExact(a, b int64) (int64, error) {
	c := a + b
	if (a >= 0) == (b >= 0) && (c >= 0) != (a >= 0) {
		return 0, errOverflow
	}
	return c, nil
}

func mulExact(a, b int64) (int64, error) {
	if a == 0 || b == 0 {
		return 0, nil
	}
	c := a * b
	if (a == math.MinInt64 && b == -1) || (b == math.MinInt64 && a == -1) || c/b != a {
		return 0, errOverflow
	}
	return c, nil
}

// squared is the squared distance, computed with exact arithmetic (overflow returns an error).
func squared(p, q Point) (int64, error) {
	dx, err := subExact(p.X, q.X)
	if err != nil {
		return 0, err
	}
	dy, err := subExact(p.Y, q.Y)
	if err != nil {
		return 0, err
	}
	dx2, err := mulExact(dx, dx)
	if err != nil {
		return 0, err
	}
	dy2, err := mulExact(dy, dy)
	if err != nil {
		return 0, err
	}
	return addExact(dx2, dy2)
}

// solution is the result of solving a range: best squared distance, the pair, and the range's points
// sorted by y.
type solution struct {
	best int64
	p, q Point
	byY  []Point
}

// ClosestPair finds the closest two points by divide and conquer. Sort by x, split into a left and
// right half, and find the closest pair inside each half recursively. The best pair could still
// straddle the dividing line, but only points within delta (the best distance so far) of the line can
// take part, and when those are listed by y, each only needs comparing with the next few (at most 7)
// points above it, since that many points fit in a delta x 2*delta box with all pairwise distances at
// least delta. So the merge step is linear and the whole algorithm O(n log n), against O(n^2) for
// trying every pair.
//
// Distances are compared squared, so integer coordinates stay exact (computed with overflow-checked
// arithmetic: coordinates within +-1.5e9 are always safe in an int64). Returns the pair as [p, q] with
// p <= q (the prompt's example gives [(-1, -1), (1, 1)]); when several pairs tie, one of them is
// returned. Duplicate points are distance 0 apart and are returned if present. At least two points
// are needed (an error otherwise). The input slice is not modified.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func ClosestPair(points []Point) ([2]Point, error) {
	if len(points) < 2 {
		return [2]Point{}, errTooFewPoints
	}
	byX := slices.Clone(points)
	slices.SortFunc(byX, comparePoints)
	result, err := solve(byX, 0, len(byX))
	if err != nil {
		return [2]Point{}, err
	}
	pair := [2]Point{result.p, result.q}
	if comparePoints(pair[0], pair[1]) > 0 {
		pair[0], pair[1] = pair[1], pair[0]
	}
	return pair, nil
}

func solve(byX []Point, lo, hi int) (solution, error) {
	if hi-lo <= 3 {
		chunk := slices.Clone(byX[lo:hi])
		best := int64(math.MaxInt64)
		var bp, bq Point
		found := false
		for i := 0; i < len(chunk); i++ {
			for j := i + 1; j < len(chunk); j++ {
				d, err := squared(chunk[i], chunk[j])
				if err != nil {
					return solution{}, err
				}
				if !found || d < best {
					best = d
					bp = chunk[i]
					bq = chunk[j]
					found = true
				}
			}
		}
		slices.SortFunc(chunk, compareByYThenX)
		return solution{best, bp, bq, chunk}, nil
	}
	mid := int(uint(lo+hi) >> 1)
	line := byX[mid].X
	left, err := solve(byX, lo, mid)
	if err != nil {
		return solution{}, err
	}
	right, err := solve(byX, mid, hi)
	if err != nil {
		return solution{}, err
	}
	best, p, q := left.best, left.p, left.q
	if left.best > right.best {
		best, p, q = right.best, right.p, right.q
	}
	yLeft, yRight := left.byY, right.byY
	merged := make([]Point, 0, len(yLeft)+len(yRight)) // merge the two halves by y
	i, j := 0, 0
	for i < len(yLeft) && j < len(yRight) {
		if compareByYThenX(yLeft[i], yRight[j]) <= 0 {
			merged = append(merged, yLeft[i])
			i++
		} else {
			merged = append(merged, yRight[j])
			j++
		}
	}
	merged = append(merged, yLeft[i:]...)
	merged = append(merged, yRight[j:]...)

	var strip []Point
	for _, point := range merged {
		dx := point.X - line
		dx2, err := mulExact(dx, dx)
		if err != nil {
			return solution{}, err
		}
		if dx2 < best {
			strip = append(strip, point)
		}
	}
	for a := 0; a < len(strip); a++ {
		for b := a + 1; b < len(strip); b++ {
			dy := strip[b].Y - strip[a].Y
			dy2, err := mulExact(dy, dy)
			if err != nil {
				return solution{}, err
			}
			if dy2 >= best {
				break
			}
			d, err := squared(strip[a], strip[b])
			if err != nil {
				return solution{}, err
			}
			if d < best {
				best = d
				p = strip[a]
				q = strip[b]
			}
		}
	}
	return solution{best, p, q, merged}, nil
}

// ClosestDistanceByBruteForce is an independent oracle: the smallest squared distance over every pair.
func ClosestDistanceByBruteForce(points []Point) (int64, error) {
	best := int64(math.MaxInt64)
	for i := 0; i < len(points); i++ {
		for j := i + 1; j < len(points); j++ {
			d, err := squared(points[i], points[j])
			if err != nil {
				return 0, err
			}
			best = min(best, d)
		}
	}
	return best, nil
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

func pts(coordinates ...int64) []Point {
	var list []Point
	for i := 0; i < len(coordinates); i += 2 {
		list = append(list, Point{coordinates[i], coordinates[i+1]})
	}
	return list
}

func count(list []Point, p Point) int {
	n := 0
	for _, q := range list {
		if q == p {
			n++
		}
	}
	return n
}

func pairStr(pair [2]Point) string {
	return "[" + pair[0].String() + ", " + pair[1].String() + "]"
}

// mustPair runs ClosestPair; none of the tests' inputs may fail except the explicit error test.
func mustPair(points []Point) [2]Point {
	pair, err := ClosestPair(points)
	if err != nil {
		panic(err)
	}
	return pair
}

func mustSquared(p, q Point) int64 {
	d, err := squared(p, q)
	if err != nil {
		panic(err)
	}
	return d
}

func main() {
	points := pts(1, 1, -1, -1, 3, 4, 6, 1, -1, -6, -4, -3)
	result := mustPair(points)
	check(1, result == [2]Point{{-1, -1}, {1, 1}},
		"prompt example | Expected: [(-1, -1), (1, 1)], Got: "+pairStr(result))

	check(2, mustPair(pts(0, 0, 3, 4)) == [2]Point{{0, 0}, {3, 4}}, "exactly two points")
	check(3, mustPair(pts(2, 2, 9, 9, 2, 2, 0, 5)) == [2]Point{{2, 2}, {2, 2}}, "duplicate points are at distance 0")

	result = mustPair(pts(0, 0, 10, 0, 5, 1, 5, -1, 20, 20))
	check(4, result == [2]Point{{5, -1}, {5, 1}},
		"a close pair that straddles the middle | Got: "+pairStr(result))

	errCount := 0
	for _, bad := range [][]Point{pts(), pts(1, 1)} {
		if _, err := ClosestPair(bad); !errors.Is(err, errTooFewPoints) {
			errCount++
		}
	}
	check(5, errCount == 0, "fewer than two points returns an error (Java: IllegalArgumentException)")

	original := slices.Clone(points)
	mustPair(points)
	mustPair(points[:len(points):len(points)]) // Java also passed an unmodifiable view; Go slices are read through the same path
	check(6, slices.Equal(points, original), "the input list is not reordered (an unmodifiable list works too)")

	rng := rand.New(rand.NewSource(147))
	bad := 0
	spans := []int{3, 10, 1000}
	for round := 0; round < 1500; round++ {
		span := spans[rng.Intn(len(spans))]
		var list []Point
		size := 2 + rng.Intn(39)
		for i := 0; i < size; i++ {
			list = append(list, Point{int64(rng.Intn(2*span+1) - span), int64(rng.Intn(2*span+1) - span)})
		}
		pair := mustPair(list)
		p, q := pair[0], pair[1]
		dx := p.X - q.X
		dy := p.Y - q.Y
		oracle, err := ClosestDistanceByBruteForce(list)
		if err != nil || dx*dx+dy*dy != oracle || count(list, p) < 1 || count(list, q) < 1 ||
			(p == q && count(list, p) < 2) {
			bad++
		}
	}
	check(7, bad == 0, fmt.Sprintf("1500 seeded random point sets: the pair returned is at the true minimum distance and "+
		"really comes from the input (dense and sparse sets) | Bad: %d", bad))

	n := 50_000
	big := make([]Point, 0, n)
	for i := 0; i < n; i++ {
		big = append(big, Point{int64(rng.Intn(2_000_000_001) - 1_000_000_000), int64(rng.Intn(2_000_000_001) - 1_000_000_000)})
	}
	pair := mustPair(big)
	sample := slices.Clone(big)
	slices.SortFunc(sample, comparePoints)
	neighbourBest := int64(math.MaxInt64)
	for i := 0; i+1 < len(sample); i++ {
		neighbourBest = min(neighbourBest, mustSquared(sample[i], sample[i+1]))
	}
	check(8, mustSquared(pair[0], pair[1]) <= neighbourBest,
		"50000 points in O(n log n): never worse than the best of the x-sorted neighbours")

	var line []Point
	for i := int64(0); i < 30_000; i++ {
		line = append(line, Point{i * 7919 % 100_003, 5})
	}
	pair = mustPair(line)
	xs := make([]int64, 0, len(line))
	for _, p := range line {
		xs = append(xs, p.X)
	}
	slices.Sort(xs)
	smallestGap := int64(math.MaxInt64) // on a line the closest pair is adjacent in order
	for i := 0; i+1 < len(xs); i++ {
		smallestGap = min(smallestGap, xs[i+1]-xs[i])
	}
	absDiff := pair[0].X - pair[1].X
	if absDiff < 0 {
		absDiff = -absDiff
	}
	check(9, absDiff == smallestGap,
		fmt.Sprintf("30000 collinear points (every strip point shares a y): the smallest gap %d is found", smallestGap))

	_ = strings.TrimSpace
	if failures > 0 {
		os.Exit(1)
	}
}
