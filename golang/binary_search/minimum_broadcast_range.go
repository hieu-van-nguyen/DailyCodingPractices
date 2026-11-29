//go:build ignore

// This problem was asked by Spotify.
//
// You are the technical director of WSPT radio, serving listeners nationwide.
// For simplicity's sake we can consider each listener to live along a
// horizontal line stretching from 0 (west) to 1000 (east).
//
// Given a list of N listeners, and a list of M radio towers, each placed at
// various locations along this line, determine what the minimum broadcast
// range would have to be in order for each listener's home to be covered.
//
// For example, suppose listeners = [1, 5, 11, 20], and towers = [4, 8, 15]. In
// this case the minimum range would be 5, since that would be required for
// the tower at position 15 to reach the listener at position 20

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// position is a listener/tower coordinate: integers (int64) or floating point (float64).
type position interface {
	int64 | float64
}

// errNoTowers is returned when there are listeners but no towers at all.
var errNoTowers = errors.New("there are no towers to cover the listeners")

func absDiff[T position](a, b T) T {
	if a > b {
		return a - b
	}
	return b - a
}

// MinimumRange: every tower has the same range R, so a listener is covered exactly when their NEAREST tower is
// within R. The smallest R that covers everyone is therefore the largest "distance to the nearest tower" over
// all listeners. Sort the towers once; for each listener a binary search finds the two towers on either side of
// them (the nearest tower must be one of those two).
//
// No listeners need no range (0). Listeners with no towers at all cannot be covered by any range: an error
// (errNoTowers) is returned. The inputs are not modified. Positions may be integers (int64) or floats (float64,
// the Java double overload); the 0..1000 limit in the prompt is not enforced.
//
// Time Complexity: O((N + M) log M)
// Space Complexity: O(M)
func MinimumRange[T position](listeners, towers []T) (T, error) {
	if len(listeners) == 0 {
		return 0, nil
	}
	if len(towers) == 0 {
		return 0, errNoTowers
	}
	ordered := slices.Clone(towers)
	slices.Sort(ordered)
	var farthest T
	for _, listener := range listeners {
		index := bisectLeft(ordered, listener)
		var nearest T
		have := false
		for j := index - 1; j <= index; j++ {
			if 0 <= j && j < len(ordered) {
				d := absDiff(listener, ordered[j])
				if !have || d < nearest {
					nearest = d
					have = true
				}
			}
		}
		if nearest > farthest {
			farthest = nearest
		}
	}
	return farthest, nil
}

// bisectLeft returns the index of the first element of the sorted slice that is not less than value (the length
// if none).
func bisectLeft[T position](ordered []T, value T) int {
	low := 0
	high := len(ordered)
	for low < high {
		mid := low + (high-low)/2
		if ordered[mid] < value {
			low = mid + 1
		} else {
			high = mid
		}
	}
	return low
}

// MinimumRangeBySearchOnAnswer is an independent oracle: binary search on the range itself. "Everyone is covered
// with range R" is false for small R and true for large R, so find the smallest integer R for which it is true.
// (Integer positions only; the towers must not be empty unless there are no listeners.)
func MinimumRangeBySearchOnAnswer(listeners, towers []int64) int64 {
	if len(listeners) == 0 {
		return 0
	}
	maxPosition := listeners[0]
	minPosition := listeners[0]
	for _, v := range listeners {
		maxPosition = max(maxPosition, v)
		minPosition = min(minPosition, v)
	}
	for _, v := range towers {
		maxPosition = max(maxPosition, v)
		minPosition = min(minPosition, v)
	}
	var low int64
	high := maxPosition - minPosition
	for low < high {
		mid := low + (high-low)/2
		if covered(listeners, towers, mid) {
			high = mid
		} else {
			low = mid + 1
		}
	}
	return low
}

func covered(listeners, towers []int64, radius int64) bool {
	for _, listener := range listeners {
		anyTower := false
		for _, tower := range towers {
			if absDiff(listener, tower) <= radius {
				anyTower = true
				break
			}
		}
		if !anyTower {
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

// listString formats a slice like Java's Arrays.toString ("[1, 2]").
func listString[T position](values []T) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	result, _ := MinimumRange([]int64{1, 5, 11, 20}, []int64{4, 8, 15})
	check(1, result == 5, fmt.Sprintf("prompt example: the listener at 20 is 5 from the tower at 15 | Expected: 5, Got: %d", result))

	inputs := [][2][]int64{
		{{}, {4}},
		{{7}, {7}},
		{{7}, {3, 100}},
		{{0, 1000}, {500}},
		{{10}, {4, 12}},
		{{1, 2, 3}, {2}},
		{{5, 5, 5}, {1, 9}},
		{{0, 10, 20, 30}, {0, 10, 20, 30}},
	}
	expecteds := []int64{0, 0, 4, 500, 2, 1, 4, 0}
	testNumber := 1
	for i := range inputs {
		testNumber++
		r, _ := MinimumRange(inputs[i][0], inputs[i][1])
		check(testNumber, r == expecteds[i], fmt.Sprintf("listeners=%s, towers=%s | Expected: %d, Got: %d",
			listString(inputs[i][0]), listString(inputs[i][1]), expecteds[i], r))
	}

	testNumber++
	floatListeners := []float64{2.5}
	floatTowers := []float64{1, 4}
	floatResult, _ := MinimumRange(floatListeners, floatTowers)
	check(testNumber, floatResult == 1.5, fmt.Sprintf("listeners=[2.5], towers=[1.0, 4.0] (floating-point positions) | "+
		"Expected: 1.5, Got: %.1f", floatResult))

	testNumber++
	_, err := MinimumRange([]int64{1, 2}, []int64{})
	check(testNumber, err != nil, "listeners but no towers returns an error")

	testNumber++
	listeners := []int64{11, 1, 20, 5}
	towers := []int64{15, 4, 8}
	_, _ = MinimumRange(listeners, towers)
	check(testNumber, slices.Equal(listeners, []int64{11, 1, 20, 5}) && slices.Equal(towers, []int64{15, 4, 8}),
		"the input arrays are not reordered")

	testNumber++
	rng := rand.New(rand.NewSource(127))
	bad := 0
	for round := 0; round < 1000; round++ {
		ls := make([]int64, rng.Intn(13))
		for i := range ls {
			ls[i] = int64(rng.Intn(1001))
		}
		ts := make([]int64, 1+rng.Intn(6))
		for i := range ts {
			ts[i] = int64(rng.Intn(1001))
		}
		var brute int64
		for _, l := range ls {
			nearest := absDiff(l, ts[0])
			for _, t := range ts {
				nearest = min(nearest, absDiff(l, t))
			}
			brute = max(brute, nearest)
		}
		r, _ := MinimumRange(ls, ts)
		if r != brute || r != MinimumRangeBySearchOnAnswer(ls, ts) {
			bad++
		}
	}
	check(testNumber, bad == 0, fmt.Sprintf("1000 seeded random layouts match both the brute-force nearest tower and a "+
		"binary search on the range | Bad: %d", bad))

	testNumber++
	bigListeners := make([]int64, 100_000)
	for i := range bigListeners {
		bigListeners[i] = int64(rng.Intn(1_000_000_001))
	}
	bigTowers := make([]int64, 50_000)
	for i := range bigTowers {
		bigTowers[i] = int64(rng.Intn(1_000_000_001))
	}
	bigResult, _ := MinimumRange(bigListeners, bigTowers)
	// Every listener must be covered by the returned range, and some listener must need exactly it.
	sortedTowers := slices.Clone(bigTowers)
	slices.Sort(sortedTowers)
	var maxDistance int64
	needingExactly := 0
	distances := make([]int64, len(bigListeners))
	for i := range bigListeners {
		at := bisectLeft(sortedTowers, bigListeners[i])
		below := absDiff(bigListeners[i], sortedTowers[max(0, at-1)])
		above := absDiff(bigListeners[i], sortedTowers[min(len(sortedTowers)-1, at)])
		distances[i] = min(below, above)
		maxDistance = max(maxDistance, distances[i])
	}
	for _, d := range distances {
		if d == bigResult {
			needingExactly++
		}
	}
	check(testNumber, bigResult == maxDistance && needingExactly >= 1,
		fmt.Sprintf("100000 listeners and 50000 towers (range %d)", bigResult))

	if failures > 0 {
		os.Exit(1)
	}
}
