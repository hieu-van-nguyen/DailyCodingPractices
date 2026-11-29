//go:build ignore

/*
 * This problem was asked by Square.
 *
 * A competitive runner would like to create a route that starts and ends at
 * his house, with the condition that the route goes entirely uphill at first,
 * and then entirely downhill.
 *
 * Given a dictionary of places of the form {location: elevation}, and a
 * dictionary mapping paths between some of these locations to their
 * corresponding distances, find the length of the shortest route satisfying
 * the condition above. Assume the runner's home is location 0.
 *
 * For example, suppose you are given the following input (in Go, a
 * map[int]int of elevations and a map[Segment]int64 of paths,
 * where Segment{From: a, To: b} is the run from a to b):
 *
 * elevations = {0: 5, 1: 25, 2: 15, 3: 20, 4: 10}
 * paths = {
 *     (0, 1): 10,
 *     (0, 2): 8,
 *     (0, 3): 15,
 *     (1, 3): 12,
 *     (2, 4): 10,
 *     (3, 4): 5,
 *     (3, 0): 17,
 *     (4, 0): 10
 * }
 *
 * In this case, the shortest valid path would be 0 -> 2 -> 4 -> 0, with a
 * distance of 28.
 */

package main

import (
	"container/heap"
	"errors"
	"fmt"
	"math/rand"
	"os"
)

// Segment is a directed path from one place to another: the run from From to To.
type Segment struct {
	From, To int
}

type leg struct {
	to     int
	length int64
}

// Sentinel errors (Java: IllegalArgumentException, NoSuchElementException, ArithmeticException).
var (
	ErrNegativeLength = errors.New("path lengths must not be negative")
	ErrNoElevation    = errors.New("no elevation for place")
	ErrOverflow       = errors.New("long overflow")
)

// addExact adds two int64 values, failing on overflow (Java Math.addExact).
func addExact(a, b int64) (int64, error) {
	s := a + b
	if (a >= 0 && b >= 0 && s < 0) || (a < 0 && b < 0 && s >= 0) {
		return 0, ErrOverflow
	}
	return s, nil
}

// distItem is a (distance, node) pair in the Dijkstra heap, ordered by distance then node.
type distItem struct {
	dist int64
	node int
}

type distHeap []distItem

func (h distHeap) Len() int { return len(h) }
func (h distHeap) Less(i, j int) bool {
	if h[i].dist != h[j].dist {
		return h[i].dist < h[j].dist
	}
	return h[i].node < h[j].node
}
func (h distHeap) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *distHeap) Push(x any)   { *h = append(*h, x.(distItem)) }
func (h *distHeap) Pop() any {
	old := *h
	n := len(old)
	item := old[n-1]
	*h = old[:n-1]
	return item
}

func shortestDistances(source int, adjacency map[int][]leg) (map[int]int64, error) {
	distance := map[int]int64{source: 0}
	h := &distHeap{{0, source}}
	for h.Len() > 0 {
		top := heap.Pop(h).(distItem)
		if top.dist > distance[top.node] {
			continue
		}
		for _, l := range adjacency[top.node] {
			candidate, err := addExact(top.dist, l.length)
			if err != nil {
				return nil, err
			}
			known, seen := distance[l.to]
			if !seen || candidate < known {
				distance[l.to] = candidate
				heap.Push(h, distItem{candidate, l.to})
			}
		}
	}
	return distance, nil
}

func elevation(elevations map[int]int, place int) (int, error) {
	value, ok := elevations[place]
	if !ok {
		return 0, fmt.Errorf("%w %d", ErrNoElevation, place)
	}
	return value, nil
}

// ShortestUphillDownhillRoute: a route is an uphill climb from home to a turning point t followed by a descent
// from t back home. The two halves do not interact, so the best route through t costs
// (shortest all-uphill path home to t) + (shortest all-downhill path t to home), and the answer is the
// minimum over every turning point t other than home. Each half is a Dijkstra search:
//   - climb: from home, using only paths that go to a strictly higher place;
//   - descent: from home on the REVERSED downhill paths (an edge u to v that loses height becomes v to u),
//     which gives the distance of every place's descent to home.
//
// Paths are directed, Segment{a, b} meaning the run from a to b, and a path between places at the same
// elevation is neither uphill nor downhill, so it is never used. A route needs at least one climbing leg, so
// home itself is not a valid turning point. Places may be revisited if that is shorter (the prompt does not
// forbid it).
//
// A negative path length returns ErrNegativeLength; a path endpoint without an elevation returns
// ErrNoElevation. Lengths are int64 and sums are overflow-checked (ErrOverflow).
//
// Returns the length of the shortest valid route and ok=true, or ok=false if none exists.
//
// Time Complexity: O(E log V)
// Space Complexity: O(V + E)
func ShortestUphillDownhillRoute(elevations map[int]int, paths map[Segment]int64, home int) (int64, bool, error) {
	uphill := map[int][]leg{}
	downhillReversed := map[int][]leg{}
	for seg, length := range paths {
		a, b := seg.From, seg.To
		if length < 0 {
			return 0, false, ErrNegativeLength
		}
		elevationB, err := elevation(elevations, b)
		if err != nil {
			return 0, false, err
		}
		elevationA, err := elevation(elevations, a)
		if err != nil {
			return 0, false, err
		}
		if elevationB > elevationA {
			uphill[a] = append(uphill[a], leg{b, length})
		} else if elevationB < elevationA {
			downhillReversed[b] = append(downhillReversed[b], leg{a, length})
		}
	}

	climb, err := shortestDistances(home, uphill)
	if err != nil {
		return 0, false, err
	}
	descent, err := shortestDistances(home, downhillReversed)
	if err != nil {
		return 0, false, err
	}
	var best int64
	found := false
	for t, up := range climb {
		down, ok := descent[t]
		if t != home && ok {
			total, err := addExact(up, down)
			if err != nil {
				return 0, false, err
			}
			if !found || total < best {
				best = total
				found = true
			}
		}
	}
	return best, found, nil
}

// ShortestUphillDownhillRouteHome0 is the same as ShortestUphillDownhillRoute with home = location 0.
func ShortestUphillDownhillRouteHome0(elevations map[int]int, paths map[Segment]int64) (int64, bool, error) {
	return ShortestUphillDownhillRoute(elevations, paths, 0)
}

// ShortestUphillDownhillRouteByEnumeration is an independent oracle: depth-first enumeration of every walk that
// climbs and then descends, recording each arrival back home. Elevation strictly changes along every step of a
// phase, so each walk is finite.
func ShortestUphillDownhillRouteByEnumeration(elevations map[int]int, paths map[Segment]int64, home int) (int64, bool, error) {
	outgoing := map[int][]leg{}
	for seg, length := range paths {
		outgoing[seg.From] = append(outgoing[seg.From], leg{seg.To, length})
	}
	var best int64
	found := false
	if err := walk(elevations, outgoing, home, home, 0, true, 0, &best, &found); err != nil {
		return 0, false, err
	}
	return best, found, nil
}

func walk(elevations map[int]int, outgoing map[int][]leg, home, place int, travelled int64, climbing bool, edges int,
	best *int64, found *bool) error {
	if !climbing && place == home && edges > 0 {
		if !*found || travelled < *best {
			*best = travelled
			*found = true
		}
		return nil
	}
	for _, l := range outgoing[place] {
		here, err := elevation(elevations, place)
		if err != nil {
			return err
		}
		there, err := elevation(elevations, l.to)
		if err != nil {
			return err
		}
		if there > here && climbing {
			if err := walk(elevations, outgoing, home, l.to, travelled+l.length, true, edges+1, best, found); err != nil {
				return err
			}
		} else if there < here && edges > 0 {
			if err := walk(elevations, outgoing, home, l.to, travelled+l.length, false, edges+1, best, found); err != nil {
				return err
			}
		}
	}
	return nil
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

// elev builds the elevations of places 0, 1, 2, ... in order.
func elev(values ...int) map[int]int {
	m := map[int]int{}
	for i, v := range values {
		m[i] = v
	}
	return m
}

// paths builds the path map from triples {from, to, length}.
func paths(triples ...[3]int64) map[Segment]int64 {
	m := map[Segment]int64{}
	for _, t := range triples {
		m[Segment{int(t[0]), int(t[1])}] = t[2]
	}
	return m
}

func p(from, to, length int64) [3]int64 {
	return [3]int64{from, to, length}
}

// show formats an optional result the way Java prints a nullable Long.
func show(v int64, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprint(v)
}

func main() {
	elevations := elev(5, 25, 15, 20, 10)
	prompt := paths(p(0, 1, 10), p(0, 2, 8), p(0, 3, 15), p(1, 3, 12), p(2, 4, 10), p(3, 4, 5),
		p(3, 0, 17), p(4, 0, 10))
	result, ok, _ := ShortestUphillDownhillRouteHome0(elevations, prompt)
	check(1, ok && result == 28, "prompt example: 0 -> 2 -> 4 -> 0 | Expected: 28, Got: "+show(result, ok))

	result, ok, _ = ShortestUphillDownhillRouteHome0(elevations, paths(p(0, 1, 10), p(1, 3, 12), p(3, 0, 17)))
	check(2, ok && result == 39,
		"only the route 0 -> 1 -> 3 -> 0 (up, down, down) exists | Expected: 39, Got: "+show(result, ok))

	result, ok, _ = ShortestUphillDownhillRouteHome0(elev(5, 9), paths(p(0, 1, 4), p(1, 0, 6)))
	check(3, ok && result == 10, "up to one place and straight back | Got: "+show(result, ok))

	result, ok, _ = ShortestUphillDownhillRouteHome0(elev(5, 9), paths(p(0, 1, 4)))
	check(4, !ok, "no way back | Got: "+show(result, ok))

	result, ok, _ = ShortestUphillDownhillRouteHome0(elev(5, 9), paths(p(1, 0, 4)))
	check(5, !ok, "no way up | Got: "+show(result, ok))

	result, ok, _ = ShortestUphillDownhillRouteHome0(elev(5, 5), paths(p(0, 1, 1), p(1, 0, 1)))
	check(6, !ok, "paths between equal elevations are neither up nor down | Got: "+show(result, ok))

	result, ok, _ = ShortestUphillDownhillRouteHome0(elev(5), paths())
	check(7, !ok, "home alone: no route (a route needs a climb) | Got: "+show(result, ok))

	// Up 0 -> 1 -> 2 (cost 1 + 1), down 2 -> 0 directly (cost 10) = 12; or turn at 1: up 1, down 1 -> 0 (cost 3) = 4.
	result, ok, _ = ShortestUphillDownhillRouteHome0(elev(0, 5, 9), paths(p(0, 1, 1), p(1, 2, 1), p(2, 0, 10), p(1, 0, 3)))
	check(8, ok && result == 4, "the best turning point is not the highest place | Got: "+show(result, ok))

	// The climb and the descent may pass through the same middle place.
	result, ok, _ = ShortestUphillDownhillRouteHome0(elev(0, 5, 9), paths(p(0, 1, 1), p(1, 2, 1), p(2, 1, 1), p(1, 0, 1)))
	check(9, ok && result == 2, "up 0 -> 1 and straight back down | Got: "+show(result, ok))

	_, _, err := ShortestUphillDownhillRouteHome0(elev(1, 2), paths(p(0, 1, -1)))
	check(10, errors.Is(err, ErrNegativeLength), "a negative path length returns ErrNegativeLength (IllegalArgumentException)")

	rng := rand.New(rand.NewSource(114))
	bad := 0
	found := 0
	missing := 0
	for round := 0; round < 1500; round++ {
		n := 1 + rng.Intn(7)
		el := map[int]int{}
		for i := 0; i < n; i++ {
			el[i] = rng.Intn(7)
		}
		data := map[Segment]int64{}
		count := rng.Intn(15)
		for i := 0; i < count; i++ {
			a := rng.Intn(n)
			b := rng.Intn(n)
			if a != b {
				data[Segment{a, b}] = int64(1 + rng.Intn(9))
			}
		}
		fast, fastOk, _ := ShortestUphillDownhillRouteHome0(el, data)
		if fastOk {
			found++
		} else {
			missing++
		}
		oracle, oracleOk, _ := ShortestUphillDownhillRouteByEnumeration(el, data, 0)
		if fastOk != oracleOk || (fastOk && fast != oracle) {
			bad++
		}
	}
	check(11, bad == 0 && found > 100 && missing > 100,
		fmt.Sprintf("1500 seeded random maps match enumerating every up-then-down walk (%d with a route, %d without) | Bad: %d",
			found, missing, bad))

	if failures > 0 {
		os.Exit(1)
	}
}
