//go:build ignore

// This problem was asked by Dropbox.
//
// Create a data structure that performs all the following operations in O(1)
// time:
//
// plus: Add a key with value 1. If the key already exists, increment its value
// by one.
// minus: Decrement the value of a key. If the key's value is currently 1, remove
// it.
// getMax: Return a key with the highest value.
// getMin: Return a key with the lowest value.
package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
)

// ErrKeyNotFound is returned by Minus when the key is absent.
var ErrKeyNotFound = errors.New("key not found")

type entry[K comparable] struct {
	key    K
	bucket *bucket[K]
	prev   *entry[K]
	next   *entry[K]
}

type bucket[K comparable] struct {
	count int
	head  *entry[K] // one entry of a circular list of the keys with this count
	prev  *bucket[K]
	next  *bucket[K]
}

// AllOneCounter is a hash map from key to its entry, plus a doubly linked list of buckets kept in strictly
// increasing order of count. Each bucket owns a circular doubly linked list of the keys that currently have
// that count. The lowest bucket holds the minimum keys and the highest bucket the maximum ones, so GetMax and
// GetMin just read the end buckets.
//
// Plus: the key moves from its bucket (count c) to the neighbouring bucket with count c + 1, which is created
// right after it if it does not exist. Minus: symmetric, to c - 1 (a key at 1 is deleted). Empty buckets are
// unlinked immediately, so the list never contains one. Every step is a constant number of pointer changes: no
// sets or maps are iterated, so the O(1) bound is genuine, not just amortised (hash map operations are
// expected O(1)).
//
// A missing key reads as 0; Minus on a missing key returns ErrKeyNotFound; GetMax and GetMin return ok=false
// when the structure is empty.
//
// Time Complexity: O(1) per operation
// Space Complexity: O(k) for k distinct keys
type AllOneCounter[K comparable] struct {
	entries map[K]*entry[K]
	low     *bucket[K] // sentinels; real counts start at 1
	high    *bucket[K]
}

// NewAllOneCounter creates an empty counter.
func NewAllOneCounter[K comparable]() *AllOneCounter[K] {
	c := &AllOneCounter[K]{
		entries: make(map[K]*entry[K]),
		low:     &bucket[K]{count: 0},
		high:    &bucket[K]{count: 0},
	}
	c.low.next = c.high
	c.high.prev = c.low
	return c
}

// --- linked-list plumbing ---

func (c *AllOneCounter[K]) insertBucketAfter(b *bucket[K], count int) *bucket[K] {
	created := &bucket[K]{count: count}
	created.prev = b
	created.next = b.next
	b.next.prev = created
	b.next = created
	return created
}

func (c *AllOneCounter[K]) attach(e *entry[K], b *bucket[K]) {
	e.bucket = b
	if b.head == nil {
		e.prev = e
		e.next = e
		b.head = e
	} else {
		tail := b.head.prev
		e.next = b.head
		e.prev = tail
		tail.next = e
		b.head.prev = e
	}
}

func (c *AllOneCounter[K]) detach(e *entry[K]) {
	b := e.bucket
	if e.next == e { // the only key: the bucket disappears
		b.head = nil
		b.prev.next = b.next
		b.next.prev = b.prev
	} else {
		e.prev.next = e.next
		e.next.prev = e.prev
		if b.head == e {
			b.head = e.next
		}
	}
	e.bucket = nil
	e.prev = nil
	e.next = nil
}

// --- public operations ---

// Plus adds the key with value 1, or increments its value by one if it already exists.
func (c *AllOneCounter[K]) Plus(key K) {
	e, found := c.entries[key]
	if !found {
		e = &entry[K]{key: key}
		c.entries[key] = e
		b := c.low.next
		if b.count != 1 { // also true when that is the high sentinel (count 0)
			b = c.insertBucketAfter(c.low, 1)
		}
		c.attach(e, b)
		return
	}
	old := e.bucket
	target := old.next
	if target.count != old.count+1 { // the high sentinel has count 0, so it never matches
		target = c.insertBucketAfter(old, old.count+1)
	}
	c.detach(e)
	c.attach(e, target)
}

// Minus decrements the value of the key, removing it if its value is currently 1. Returns ErrKeyNotFound if
// the key is absent.
func (c *AllOneCounter[K]) Minus(key K) error {
	e, found := c.entries[key]
	if !found {
		return fmt.Errorf("%w: %v", ErrKeyNotFound, key)
	}
	old := e.bucket
	if old.count == 1 {
		c.detach(e)
		delete(c.entries, key)
		return nil
	}
	target := old.prev
	if target.count != old.count-1 { // the low sentinel has count 0, never equal to count - 1 >= 1
		target = c.insertBucketAfter(old.prev, old.count-1)
	}
	c.detach(e)
	c.attach(e, target)
	return nil
}

// GetMax returns a key with the highest value, or ok=false if the structure is empty.
func (c *AllOneCounter[K]) GetMax() (key K, ok bool) {
	b := c.high.prev
	if b == c.low {
		return key, false
	}
	return b.head.key, true
}

// GetMin returns a key with the lowest value, or ok=false if the structure is empty.
func (c *AllOneCounter[K]) GetMin() (key K, ok bool) {
	b := c.low.next
	if b == c.high {
		return key, false
	}
	return b.head.key, true
}

// Count returns the key's value; a missing key reads as 0.
func (c *AllOneCounter[K]) Count(key K) int {
	e, found := c.entries[key]
	if !found {
		return 0
	}
	return e.bucket.count
}

// Size returns the number of distinct keys.
func (c *AllOneCounter[K]) Size() int {
	return len(c.entries)
}

// HasNoBuckets is for tests: true if no bucket exists (walks nothing, just looks at the sentinels).
func (c *AllOneCounter[K]) HasNoBuckets() bool {
	return c.low.next == c.high
}

// CheckInvariants is for tests: bucket counts strictly increase, no bucket is empty, every key sits in the
// right bucket.
func (c *AllOneCounter[K]) CheckInvariants() bool {
	seen := 0
	previous := 0
	b := c.low.next
	for b != c.high {
		if b.count <= previous || b.head == nil || b.next.prev != b {
			return false
		}
		e := b.head
		for {
			if e.bucket != b || c.entries[e.key] != e {
				return false
			}
			seen++
			e = e.next
			if e == b.head {
				break
			}
		}
		previous = b.count
		b = b.next
	}
	return seen == len(c.entries)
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

func isOneOf(value string, found bool, a, b string) bool {
	return found && (value == a || value == b)
}

// maxOf and minOf return the key plus found flag as a (string, ok) pair for compact checks.
func maxOf(c *AllOneCounter[string]) (string, bool) { return c.GetMax() }
func minOf(c *AllOneCounter[string]) (string, bool) { return c.GetMin() }

func main() {
	counter := NewAllOneCounter[string]()
	_, hasMax := counter.GetMax()
	_, hasMin := counter.GetMin()
	ok := !hasMax && !hasMin && counter.Size() == 0
	check(1, ok, "an empty structure has no max or min")

	counter.Plus("a")
	mx, _ := maxOf(counter)
	mn, _ := minOf(counter)
	ok = mx == "a" && mn == "a" && counter.Count("a") == 1
	check(2, ok, "one key: it is both the max and the min with value 1")

	for _, key := range []string{"a", "a", "b"} {
		counter.Plus(key) // a=3, b=1
	}
	mx, _ = maxOf(counter)
	mn, _ = minOf(counter)
	ok = mx == "a" && mn == "b" && counter.Count("a") == 3
	check(3, ok, "a=3, b=1: max a, min b")

	_ = counter.Minus("a")
	_ = counter.Minus("a") // a=1, b=1
	mx, mxOk := maxOf(counter)
	mn, mnOk := minOf(counter)
	ok = isOneOf(mx, mxOk, "a", "b") && isOneOf(mn, mnOk, "a", "b") && counter.Count("a") == 1
	check(4, ok, "both at 1: any key may be returned, and both are")

	_ = counter.Minus("a") // a removed
	mx, _ = maxOf(counter)
	mn, _ = minOf(counter)
	ok = mx == "b" && mn == "b" && counter.Count("a") == 0 && counter.Size() == 1
	check(5, ok, "minus at value 1 removes the key (reads as 0 afterwards)")

	ok = errors.Is(counter.Minus("zzz"), ErrKeyNotFound)
	check(6, ok, "minus on a missing key returns ErrKeyNotFound")

	_ = counter.Minus("b")
	_, hasMax = counter.GetMax()
	ok = !hasMax && counter.Size() == 0 && counter.CheckInvariants() && counter.HasNoBuckets()
	check(7, ok, "removing the last key leaves no buckets behind")

	testNumber := 7
	configs := [][2]int{{3, 4000}, {12, 6000}, {200, 6000}}
	for _, config := range configs {
		alphabetSize := config[0]
		steps := config[1]
		testNumber++
		rng := rand.New(rand.NewSource(int64(162 + alphabetSize)))
		subject := NewAllOneCounter[int]()
		oracle := make(map[int]int)
		bad := ""
		for step := 0; step < steps; step++ {
			key := rng.Intn(alphabetSize)
			if oracle[key] > 0 && rng.Float64() < 0.45 {
				_ = subject.Minus(key)
				remaining := oracle[key] - 1
				if remaining == 0 {
					delete(oracle, key)
				} else {
					oracle[key] = remaining
				}
			} else {
				subject.Plus(key)
				oracle[key]++
			}
			highest, lowest := 0, 0
			haveOracle := false
			for _, value := range oracle {
				if !haveOracle {
					highest, lowest = value, value
					haveOracle = true
					continue
				}
				highest = max(highest, value)
				lowest = min(lowest, value)
			}
			gotHigh, okHigh := subject.GetMax()
			gotLow, okLow := subject.GetMin()
			mismatch := okHigh != haveOracle || okLow != haveOracle ||
				(haveOracle && (oracle[gotHigh] != highest || oracle[gotLow] != lowest)) ||
				subject.Size() != len(oracle) ||
				(step%25 == 0 && !subject.CheckInvariants())
			if mismatch {
				bad = fmt.Sprintf("mismatch at step %d", step)
				break
			}
		}
		same := bad == ""
		if same {
			for k, v := range oracle {
				same = same && subject.Count(k) == v
			}
		}
		check(testNumber, same, fmt.Sprintf("%d seeded random plus/minus on %d keys: max and min values match a Map oracle after every step, invariants hold | %s",
			steps, alphabetSize, bad))
	}

	testNumber++
	big := NewAllOneCounter[any]()
	n := 100_000
	for i := 0; i < n; i++ {
		big.Plus(i)
	}
	for i := 0; i < 50; i++ {
		big.Plus("hot")
	}
	for i := 0; i < n; i++ {
		_ = big.Minus(i)
	}
	bigMax, _ := big.GetMax()
	bigMin, _ := big.GetMin()
	ok = bigMax == "hot" && bigMin == "hot" && big.Size() == 1 && big.Count("hot") == 50 && big.CheckInvariants()
	check(testNumber, ok, "100000 keys added then removed (constant-time operations, no leftover buckets)")

	if failures > 0 {
		os.Exit(1)
	}
}
