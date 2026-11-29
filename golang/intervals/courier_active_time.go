//go:build ignore

// This problem was asked by Postmates.
//
// The "active time" of a courier is the time between the pickup and dropoff of a delivery. Given a set of data formatted like the following:
//
// (delivery id, timestamp, pickup/dropoff)
// Calculate the total active time in seconds. A courier can pick up multiple orders before dropping them off. The timestamp is in unix epoch seconds.
//
// For example, if the input is the following:
//
// (1, 1573280047, 'pickup')
// (1, 1570320725, 'dropoff')
// (2, 1570321092, 'pickup')
// (3, 1570321212, 'pickup')
// (3, 1570322352, 'dropoff')
// (2, 1570323012, 'dropoff')
// The total active time would be 1260 seconds.
//
// (In Go each tuple is an Event struct: DeliveryID, Timestamp, Kind with Kind "pickup" or "dropoff".)

package main

import (
	"cmp"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// Event is one event: a delivery id (any comparable type), a unix timestamp and "pickup"/"dropoff".
type Event[T comparable] struct {
	DeliveryID T
	Timestamp  int64
	Kind       string
}

var errOverflow = errors.New("integer overflow")

// addExact returns a + b, or an error if the int64 sum overflows (Java: Math.addExact).
func addExact(a, b int64) (int64, error) {
	sum := a + b
	if (a >= 0 && b >= 0 && sum < 0) || (a < 0 && b < 0 && sum >= 0) {
		return 0, errOverflow
	}
	return sum, nil
}

// subExact returns a - b, or an error if the int64 difference overflows (Java: Math.subtractExact).
func subExact(a, b int64) (int64, error) {
	diff := a - b
	if (a >= 0 && b < 0 && diff < 0) || (a < 0 && b >= 0 && diff >= 0) {
		return 0, errOverflow
	}
	return diff, nil
}

// TotalActiveTime computes the courier's active time.
//
// The courier is "active" at any moment when at least one picked-up order has not yet been dropped off;
// overlapping deliveries are counted once (picking up three orders and dropping them all at once is one
// stretch of time, not three). Sweep the events in time order, keeping the number of orders on board, and add
// up the time spent with that number above zero. Equal timestamps are processed pickups first, so back-to-back
// orders (a dropoff at the instant of the next pickup) do not matter either way.
//
// Events may come in any order. Returns an error (Java: IllegalArgumentException, Python: ValueError) for an
// unknown kind, a delivery picked up twice, a dropoff without a pickup, a dropoff earlier than its pickup, or a
// delivery never dropped off.
//
// Erratum: the prompt's example cannot be reproduced. Delivery 1 is dropped off (1570320725) long before
// its listed pickup (1573280047), which is invalid input and returns an error here, and the
// remaining deliveries 2 and 3 overlap for 1920 seconds in total (1570321092 to 1570323012), not 1260. The
// documented behaviour is the one above.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func TotalActiveTime[T comparable](events []Event[T]) (int64, error) {
	pickups := map[T]int64{}
	dropped := map[T]struct{}{}
	ordered := slices.Clone(events)
	// Stable sort by (timestamp, not-a-pickup): pickups first at equal timestamps.
	slices.SortStableFunc(ordered, func(a, b Event[T]) int {
		return cmp.Or(cmp.Compare(a.Timestamp, b.Timestamp), compareBool(a.Kind != "pickup", b.Kind != "pickup"))
	})
	for _, e := range ordered {
		switch e.Kind {
		case "pickup":
			if _, seen := pickups[e.DeliveryID]; seen {
				return 0, fmt.Errorf("delivery %v picked up twice", e.DeliveryID)
			}
			pickups[e.DeliveryID] = e.Timestamp
		case "dropoff":
			if _, seen := pickups[e.DeliveryID]; !seen {
				return 0, fmt.Errorf("delivery %v dropped off before it was picked up", e.DeliveryID)
			}
			if _, done := dropped[e.DeliveryID]; done {
				return 0, fmt.Errorf("delivery %v dropped off twice", e.DeliveryID)
			}
			dropped[e.DeliveryID] = struct{}{}
		default:
			return 0, fmt.Errorf("unknown event kind '%s'", e.Kind)
		}
	}
	if len(dropped) != len(pickups) {
		var missing []string
		for id := range pickups {
			if _, done := dropped[id]; !done {
				missing = append(missing, fmt.Sprint(id))
			}
		}
		slices.Sort(missing)
		return 0, fmt.Errorf("deliveries never dropped off: [%s]", strings.Join(missing, ", "))
	}

	var total int64
	onBoard := 0
	var since int64
	for _, e := range ordered {
		if e.Kind == "pickup" {
			if onBoard == 0 {
				since = e.Timestamp
			}
			onBoard++
		} else {
			onBoard--
			if onBoard == 0 {
				span, err := subExact(e.Timestamp, since)
				if err != nil {
					return 0, err
				}
				if total, err = addExact(total, span); err != nil {
					return 0, err
				}
			}
		}
	}
	return total, nil
}

// compareBool orders false before true.
func compareBool(a, b bool) int {
	switch {
	case a == b:
		return 0
	case !a:
		return -1
	default:
		return 1
	}
}

// totalActiveTimeByMerging is an independent oracle: build each delivery's [pickup, dropoff] interval and merge
// the intervals.
func totalActiveTimeByMerging[T comparable](events []Event[T]) int64 {
	starts := map[T]int64{}
	ends := map[T]int64{}
	for _, e := range events {
		if e.Kind == "pickup" {
			starts[e.DeliveryID] = e.Timestamp
		} else {
			ends[e.DeliveryID] = e.Timestamp
		}
	}
	var intervals [][2]int64
	for delivery, start := range starts {
		intervals = append(intervals, [2]int64{start, ends[delivery]})
	}
	slices.SortFunc(intervals, func(a, b [2]int64) int {
		return cmp.Or(cmp.Compare(a[0], b[0]), cmp.Compare(a[1], b[1]))
	})
	var total int64
	haveEnd := false
	var currentEnd int64
	for _, iv := range intervals {
		if !haveEnd || iv[0] > currentEnd {
			total += iv[1] - iv[0]
			currentEnd = iv[1]
			haveEnd = true
		} else if iv[1] > currentEnd {
			total += iv[1] - currentEnd
			currentEnd = iv[1]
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

func ev(id any, ts int64, kind string) Event[any] {
	return Event[any]{id, ts, kind}
}

// mustTotal runs TotalActiveTime and panics on error.
func mustTotal[T comparable](events []Event[T]) int64 {
	total, err := TotalActiveTime(events)
	if err != nil {
		panic(err)
	}
	return total
}

func main() {
	prompt := []Event[any]{ev(1, 1573280047, "pickup"), ev(1, 1570320725, "dropoff"),
		ev(2, 1570321092, "pickup"), ev(3, 1570321212, "pickup"), ev(3, 1570322352, "dropoff"),
		ev(2, 1570323012, "dropoff")}
	_, err := TotalActiveTime(prompt)
	check(1, err != nil, "the prompt's data as printed is invalid (delivery 1 is dropped off before it is picked up): "+
		"error (Java: IllegalArgumentException)")

	rest := slices.Clone(prompt[2:])
	result := mustTotal(rest)
	check(2, result == 1920 && result == totalActiveTimeByMerging(rest),
		fmt.Sprintf("deliveries 2 and 3 from the prompt: 3 sits inside 2, so the active time is 1570323012 - 1570321092 "+
			"= 1920 (not 1260) | Got: %d", result))

	fixed := []Event[any]{ev(1, 1570320047, "pickup")}
	fixed = append(fixed, prompt[1:]...)
	result = mustTotal(fixed)
	check(3, result == 678+1920 && result == totalActiveTimeByMerging(fixed),
		fmt.Sprintf("with delivery 1 given a pickup before its dropoff (678 s), the total is 678 + 1920 | Got: %d", result))

	caseEvents := [][]Event[any]{
		{},
		{ev(1, 10, "pickup"), ev(1, 25, "dropoff")},
		// a gap in between is idle
		{ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(2, 30, "pickup"), ev(2, 35, "dropoff")},
		// partial overlap
		{ev(1, 10, "pickup"), ev(2, 15, "pickup"), ev(1, 20, "dropoff"), ev(2, 30, "dropoff")},
		// same, shuffled
		{ev(2, 30, "dropoff"), ev(1, 20, "dropoff"), ev(2, 15, "pickup"), ev(1, 10, "pickup")},
		// back to back
		{ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(2, 20, "pickup"), ev(2, 30, "dropoff")},
		// instantaneous
		{ev(1, 5, "pickup"), ev(1, 5, "dropoff")},
		{ev("a", 0, "pickup"), ev("b", 1, "pickup"), ev("c", 2, "pickup"), ev("c", 3, "dropoff"),
			ev("b", 4, "dropoff"), ev("a", 10, "dropoff")},
	}
	expecteds := []int64{0, 15, 15, 20, 20, 20, 0, 10}
	testNumber := 3
	for i, evs := range caseEvents {
		testNumber++
		result = mustTotal(evs)
		check(testNumber, result == expecteds[i] && result == totalActiveTimeByMerging(evs),
			fmt.Sprintf("%d events | Expected: %d, Got: %d", len(evs), expecteds[i], result))
	}

	invalid := [][]Event[any]{
		{ev(1, 10, "pickup")},
		{ev(1, 10, "dropoff")},
		{ev(1, 10, "pickup"), ev(1, 12, "pickup"), ev(1, 20, "dropoff")},
		{ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(1, 30, "dropoff")},
		{ev(1, 10, "pickup"), ev(1, 20, "teleport")},
		{ev(1, 20, "pickup"), ev(1, 10, "dropoff")},
	}
	testNumber++
	var accepted [][]Event[any]
	for _, evs := range invalid {
		if _, err := TotalActiveTime(evs); err == nil {
			accepted = append(accepted, evs)
		}
	}
	check(testNumber, len(accepted) == 0,
		fmt.Sprintf("unmatched, repeated, unknown or out-of-order events return an error (Java: "+
			"IllegalArgumentException) | Accepted: %v", accepted))

	testNumber++
	rng := rand.New(rand.NewSource(179))
	var bad [][]Event[any]
	for round := 0; round < 1000; round++ {
		var evs []Event[any]
		deliveries := rng.Intn(9)
		for delivery := 0; delivery < deliveries; delivery++ {
			start := int64(rng.Intn(101))
			evs = append(evs, ev(delivery, start, "pickup"))
			evs = append(evs, ev(delivery, start+int64(rng.Intn(41)), "dropoff"))
		}
		rng.Shuffle(len(evs), func(a, b int) { evs[a], evs[b] = evs[b], evs[a] })
		if mustTotal(evs) != totalActiveTimeByMerging(evs) {
			bad = append(bad, evs)
		}
	}
	badText := "[]"
	if len(bad) > 0 {
		badText = fmt.Sprint(bad[0])
	}
	check(testNumber, len(bad) == 0,
		"1000 seeded random shuffled courier days equal the merged-intervals total | Bad: "+badText)

	if failures > 0 {
		os.Exit(1)
	}
}
