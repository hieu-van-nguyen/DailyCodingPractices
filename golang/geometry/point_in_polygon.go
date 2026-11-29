//go:build ignore

// This problem was asked by Nvidia.
//
// You are given a list of N points (x1, y1), (x2, y2), ..., (xN, yN)
// representing a polygon. You can assume these points are given in order;
// that is, you can construct the polygon by connecting point 1 to point 2,
// point 2 to point 3, and so on, finally looping around to connect point N
// to point 1.
//
// Determine if a new point p lies inside this polygon. (If p is on the
// boundary of the polygon, you should return False)
//
// (In Go a point is a []float64{x, y} and a polygon is a [][]float64 of such points; "False" is false.)

package main

import (
	"errors"
	"fmt"
	"math"
	"math/big"
	"math/rand"
	"os"
	"sort"
)

// PointStrictlyInside uses ray casting. Shoot a horizontal ray from p towards +x and count the polygon edges it
// crosses; an odd count means inside. Two details make it robust:
//   - Half-open rule: an edge counts only when exactly one of its ends is strictly above the ray's height
//     ((a.y > p.y) != (b.y > p.y)). A vertex lying exactly on the ray is then counted once or twice
//     consistently, and horizontal edges are never counted.
//   - Exact arithmetic: "is the crossing to the right of p?" is decided by the sign of a cross product, with
//     no division. Python used exact ints/Fractions; here every float64 is converted exactly with
//     big.Rat.SetFloat64 and all products and differences are exact, so the answers are exact for
//     any finite float64 coordinates (no rounding in the cross product).
//
// The boundary is checked first and returns false, as the prompt asks (vertices and edge points are on the
// boundary).
//
// The polygon may be concave and given clockwise or counter-clockwise. At least 3 points are required
// (an error is returned otherwise, as for any non-finite coordinate).
//
// Time Complexity: O(n)
// Space Complexity: O(n) for the exact copies of the coordinates (O(1) beyond that)
func PointStrictlyInside(polygon [][]float64, p []float64) (bool, error) {
	if len(polygon) < 3 {
		return false, errors.New("a polygon needs at least 3 points")
	}
	poly, err := exactPoints(polygon)
	if err != nil {
		return false, err
	}
	pt, err := exactPoint(p)
	if err != nil {
		return false, err
	}
	n := len(poly)

	for i := 0; i < n; i++ {
		if onSegment(poly[i], poly[(i+1)%n], pt) {
			return false, nil
		}
	}

	inside := false
	for i := 0; i < n; i++ {
		a := poly[i]
		b := poly[(i+1)%n]
		aAbove := a[1].Cmp(pt[1]) > 0
		bAbove := b[1].Cmp(pt[1]) > 0
		if aAbove != bAbove {
			cross := crossProduct(a, b, pt)
			crossPositive := cross.Sign() > 0
			goesUp := b[1].Cmp(a[1]) > 0
			if crossPositive == goesUp { // the crossing lies to the right of p
				inside = !inside
			}
		}
	}
	return inside, nil
}

// crossProduct returns (b.x-a.x)*(p.y-a.y) - (b.y-a.y)*(p.x-a.x), exactly.
func crossProduct(a, b, p []*big.Rat) *big.Rat {
	left := new(big.Rat).Mul(new(big.Rat).Sub(b[0], a[0]), new(big.Rat).Sub(p[1], a[1]))
	right := new(big.Rat).Mul(new(big.Rat).Sub(b[1], a[1]), new(big.Rat).Sub(p[0], a[0]))
	return left.Sub(left, right)
}

func minRat(a, b *big.Rat) *big.Rat {
	if a.Cmp(b) <= 0 {
		return a
	}
	return b
}

func maxRat(a, b *big.Rat) *big.Rat {
	if a.Cmp(b) >= 0 {
		return a
	}
	return b
}

func onSegment(a, b, p []*big.Rat) bool {
	if crossProduct(a, b, p).Sign() != 0 {
		return false // not on the line through a and b
	}
	return minRat(a[0], b[0]).Cmp(p[0]) <= 0 && p[0].Cmp(maxRat(a[0], b[0])) <= 0 &&
		minRat(a[1], b[1]).Cmp(p[1]) <= 0 && p[1].Cmp(maxRat(a[1], b[1])) <= 0
}

// WindingNumberInside is an independent oracle: the winding number (Sunday's version). Walk the edges and add +1
// for each upward edge with p on its left, -1 for each downward edge with p on its right; a non-zero total is
// inside. Boundary points are screened out the same way as above.
func WindingNumberInside(polygon [][]float64, p []float64) (bool, error) {
	poly, err := exactPoints(polygon)
	if err != nil {
		return false, err
	}
	pt, err := exactPoint(p)
	if err != nil {
		return false, err
	}
	n := len(poly)
	for i := 0; i < n; i++ {
		if onSegment(poly[i], poly[(i+1)%n], pt) {
			return false, nil
		}
	}
	winding := 0
	for i := 0; i < n; i++ {
		a := poly[i]
		b := poly[(i+1)%n]
		left := new(big.Rat).Mul(new(big.Rat).Sub(b[0], a[0]), new(big.Rat).Sub(pt[1], a[1]))
		right := new(big.Rat).Mul(new(big.Rat).Sub(pt[0], a[0]), new(big.Rat).Sub(b[1], a[1]))
		side := left.Sub(left, right)
		if a[1].Cmp(pt[1]) <= 0 && pt[1].Cmp(b[1]) < 0 && side.Sign() > 0 {
			winding++
		} else if b[1].Cmp(pt[1]) <= 0 && pt[1].Cmp(a[1]) < 0 && side.Sign() < 0 {
			winding--
		}
	}
	return winding != 0, nil
}

func exactPoints(points [][]float64) ([][]*big.Rat, error) {
	result := make([][]*big.Rat, len(points))
	for i, point := range points {
		exact, err := exactPoint(point)
		if err != nil {
			return nil, err
		}
		result[i] = exact
	}
	return result, nil
}

func exactPoint(point []float64) ([]*big.Rat, error) {
	if len(point) != 2 {
		return nil, errors.New("a point needs exactly two coordinates")
	}
	result := make([]*big.Rat, 2)
	for i := 0; i < 2; i++ {
		if math.IsNaN(point[i]) || math.IsInf(point[i], 0) {
			return nil, errors.New("coordinates must be finite numbers")
		}
		result[i] = new(big.Rat).SetFloat64(point[i])
	}
	return result, nil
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

// num formats a float64 like Java's Double.toString for the values used here (always with a fractional part).
func num(v float64) string {
	if v == math.Trunc(v) && math.Abs(v) < 1e7 {
		return fmt.Sprintf("%.1f", v)
	}
	return fmt.Sprint(v)
}

func main() {
	square := [][]float64{{0, 0}, {4, 0}, {4, 4}, {0, 4}}
	// A concave "L": the notch is the square from (2, 2) to (4, 4).
	lShape := [][]float64{{0, 0}, {4, 0}, {4, 2}, {2, 2}, {2, 4}, {0, 4}}
	reversedSquare := [][]float64{{0, 4}, {4, 4}, {4, 0}, {0, 0}}
	triangle := [][]float64{{0, 0}, {6, 0}, {3, 6}}
	unitSquare := [][]float64{{0, 0}, {1, 0}, {1, 1}, {0, 1}}

	names := []string{
		"square: centre", "square: outside", "square: on an edge", "square: on the left edge", "square: on a vertex",
		"square: just inside a corner", "square: level with the top edge but outside",
		"square: below the polygon, ray misses",
		"L-shape: inside the vertical arm", "L-shape: inside the horizontal arm", "L-shape: in the notch, outside",
		"L-shape: ray runs along the notch's horizontal edge", "L-shape: on the inner corner",
		"L-shape: ray passes through vertices, outside to the left", "clockwise square: centre", "triangle: inside",
		"triangle: outside, same height as the apex", "rational coordinates",
	}
	polygons := [][][]float64{
		square, square, square, square, square, square, square, square,
		lShape, lShape, lShape, lShape, lShape, lShape, reversedSquare, triangle, triangle, unitSquare,
	}
	points := [][]float64{
		{2, 2}, {5, 2}, {4, 2}, {0, 3}, {0, 0}, {1, 1}, {6, 4}, {2, -1},
		{1, 3}, {3, 1}, {3, 3}, {1, 2}, {2, 2}, {-1, 2}, {2, 2}, {3, 2}, {7, 6}, {0.5, 0.5},
	}
	expected := []bool{
		true, false, false, false, false, true, false, false,
		true, true, false, true, false, false, true, true, false, true,
	}

	number := 0
	for i := range names {
		number++
		result, err := PointStrictlyInside(polygons[i], points[i])
		check(number, err == nil && result == expected[i], fmt.Sprintf("%s (%s, %s) | Expected: %v, Got: %v",
			names[i], num(points[i][0]), num(points[i][1]), expected[i], result))
	}

	number++
	_, err := PointStrictlyInside([][]float64{{0, 0}, {1, 1}}, []float64{0, 0})
	check(number, err != nil, "fewer than 3 points returns an error")

	number++
	rng := rand.New(rand.NewSource(55))
	bad := 0
	insideSeen := 0
	outsideSeen := 0
	for round := 0; round < 300; round++ {
		// A star-shaped (hence simple) polygon: points at increasing angles, random radii.
		count := rng.Intn(7) + 3
		angles := make([]float64, count)
		for i := 0; i < count; i++ {
			angles[i] = rng.Float64() * 2 * math.Pi
		}
		sort.Float64s(angles)
		polygon := make([][]float64, count)
		distinct := map[[2]float64]bool{}
		for i := 0; i < count; i++ {
			r := float64(rng.Intn(8) + 2)
			polygon[i] = []float64{math.Round(math.Cos(angles[i]) * r), math.Round(math.Sin(angles[i]) * r)}
			distinct[[2]float64{polygon[i][0], polygon[i][1]}] = true
		}
		if len(distinct) < 3 {
			continue
		}
		for j := 0; j < 20; j++ {
			point := []float64{float64(rng.Intn(21) - 10), float64(rng.Intn(21) - 10)}
			result, err1 := PointStrictlyInside(polygon, point)
			oracle, err2 := WindingNumberInside(polygon, point)
			if result {
				insideSeen++
			} else {
				outsideSeen++
			}
			if err1 != nil || err2 != nil || result != oracle {
				bad++
			}
		}
	}
	ok := bad == 0 && insideSeen > 100 && outsideSeen > 100
	check(number, ok, fmt.Sprintf("random polygons: ray casting equals the winding-number oracle (%d inside, %d outside) | Bad: %d",
		insideSeen, outsideSeen, bad))

	number++
	big18 := 1e18
	huge := [][]float64{{0, 0}, {big18, 0}, {big18, big18}, {0, big18}}
	in := func(polygon [][]float64, p []float64) bool {
		result, err := PointStrictlyInside(polygon, p)
		return err == nil && result
	}
	hugeOk := in(huge, []float64{big18 / 2, big18 / 2}) &&
		!in(huge, []float64{big18, big18 / 2}) &&
		!in(huge, []float64{big18 + 128, big18 / 2})
	// A long, nearly flat edge: (5e17, 0.5) lies exactly on it, (1, 0.9) is inside the sliver.
	sliver := [][]float64{{0, 0}, {big18, 1}, {0, 1}}
	hugeOk = hugeOk && !in(sliver, []float64{big18 / 2, 0.5}) && in(sliver, []float64{1, 0.9})
	check(number, hugeOk, "very large coordinates are handled exactly")

	number++
	_, err = PointStrictlyInside(square, []float64{math.NaN(), 1})
	check(number, err != nil, "a NaN coordinate returns an error")

	if failures > 0 {
		os.Exit(1)
	}
}
