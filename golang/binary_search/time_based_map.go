//go:build ignore

// This problem was asked by Stripe.
//
// Write a map implementation with a get function that lets you retrieve
// the value of a key at a particular time.
//
// It should contain the following methods:
//
// set(key, value, time): sets key to value for t = time.
// get(key, time): gets the key at t = time.
// The map should work like this. If we set a key at a particular time, it
// will maintain that value forever or until it gets set at a later time.
// In other words, when we get a key at a time, it should return the value
// that was set for that key set at the most recent time.
//
// Consider the following examples:
//
// d.set(1, 1, 0) # set key 1 to value 1 at time 0
// d.set(1, 2, 2) # set key 1 to value 2 at time 2
// d.get(1, 1) # get key 1 at time 1 should be 1
// d.get(1, 3) # get key 1 at time 3 should be 2
// d.set(1, 1, 5) # set key 1 to value 1 at time 5
// d.get(1, 0) # get key 1 at time 0 should be null
// d.get(1, 10) # get key 1 at time 10 should be 1
// d.set(1, 1, 0) # set key 1 to value 1 at time 0
// d.set(1, 2, 0) # set key 1 to value 2 at time 0
// d.get(1, 0) # get key 1 at time 0 should be 2
//
// Erratum: under the rule stated above ("the value set at the most recent
// time <= the query time"), the prompt's own 6th line is inconsistent with
// the rest of its trace -- `d.get(1, 0)` after `d.set(1, 1, 0)` should
// return 1 (a value *was* set for time 0), not null (ok=false), by the very rule the
// prompt just defined. Every other line in the prompt's trace (including
// the last three, which require last-write-wins between two sets made at
// the *same* timestamp) is consistent with the standard rule, so that's
// what's implemented and tested here; the one contradictory line is
// treated as a prompt typo rather than a spec to satisfy.

package main

import (
	"fmt"
	"os"
)

// history holds the two parallel slices kept for one key.
type history[V any] struct {
	times  []int64
	values []V
}

// TimeBasedMap maps keys to values that change over time.
//
// Each key maps to two parallel slices: times (non-decreasing, since Set() calls are appended in time
// order) and values. Get() binary searches times for the rightmost entry <= the query time --
// an upper-bound search (not a lower-bound one) is what makes two Set() calls at the same timestamp
// resolve to the later (last-written) one, since the later append sits to the right of the earlier one in
// equal-time runs.
//
// Time Complexity: O(log k) per Get (k = number of Set() calls for that key), O(1) amortized per Set
// Space Complexity: O(k) per key
type TimeBasedMap[K comparable, V any] struct {
	histories map[K]*history[V]
}

// NewTimeBasedMap creates an empty TimeBasedMap.
func NewTimeBasedMap[K comparable, V any]() *TimeBasedMap[K, V] {
	return &TimeBasedMap[K, V]{histories: make(map[K]*history[V])}
}

// Set sets key to value for t = time.
func (m *TimeBasedMap[K, V]) Set(key K, value V, time int64) {
	h, found := m.histories[key]
	if !found {
		h = &history[V]{}
		m.histories[key] = h
	}
	h.times = append(h.times, time)
	h.values = append(h.values, value)
}

// Get returns the value set for the key at the most recent time <= the given time (the last write wins among
// equal times), or ok=false if the key is unknown or the time precedes its earliest Set().
func (m *TimeBasedMap[K, V]) Get(key K, time int64) (value V, ok bool) {
	h, found := m.histories[key]
	if !found {
		return value, false
	}

	// Upper bound: first index whose time is > the query time.
	lo := 0
	hi := len(h.times)
	for lo < hi {
		mid := lo + (hi-lo)/2
		if h.times[mid] <= time {
			lo = mid + 1
		} else {
			hi = mid
		}
	}
	index := lo - 1
	if index < 0 {
		return value, false
	}

	return h.values[index], true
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

// show renders an optional value the way Java prints an Integer (null when absent).
func show(v int, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprint(v)
}

func main() {
	d := NewTimeBasedMap[int, int]()
	d.Set(1, 1, 0)
	d.Set(1, 2, 2)

	result1, ok1 := d.Get(1, 1)
	check(1, ok1 && result1 == 1, "get(1, 1) | Expected: 1, Got: "+show(result1, ok1))

	result2, ok2 := d.Get(1, 3)
	check(2, ok2 && result2 == 2, "get(1, 3) | Expected: 2, Got: "+show(result2, ok2))

	d.Set(1, 1, 5)
	result3, ok3 := d.Get(1, 10)
	check(3, ok3 && result3 == 1, "get(1, 10) | Expected: 1, Got: "+show(result3, ok3))

	// Querying before the earliest Set() for a key returns null.
	d2 := NewTimeBasedMap[int, int]()
	d2.Set(1, 100, 5)
	result4, ok4 := d2.Get(1, 2)
	check(4, !ok4, "get before earliest set | Expected: null, Got: "+show(result4, ok4))

	// Last-write-wins at an identical timestamp: this is the discriminating case -- an upper-bound search
	// gives 2 (the later set), while a lower-bound search would incorrectly give 1 (the earlier set).
	d3 := NewTimeBasedMap[int, int]()
	d3.Set(1, 1, 0)
	d3.Set(1, 2, 0)
	result5, ok5 := d3.Get(1, 0)
	check(5, ok5 && result5 == 2, "Last-write-wins at same timestamp | Expected: 2, Got: "+show(result5, ok5))

	// Unknown key.
	result6, ok6 := d.Get(999, 0)
	check(6, !ok6, "get(unknown key) | Expected: null, Got: "+show(result6, ok6))

	if failures > 0 {
		os.Exit(1)
	}
}
