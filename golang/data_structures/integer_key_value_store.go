//go:build ignore

// This problem was asked by Google.
//
// Implement a key value store, where keys and values are integers, with the following methods:
//
// Update(key, val): updates the value at key to val, or sets it if doesn't exist
// Get(key): returns the value with key, or nil/ok=false if no such value exists
// MaxKey(val): returns the largest key with value val, or nil/ok=false if no key with that value exists
// For example, if we ran the following calls:
//
// kv.Update(1, 1)
// kv.Update(2, 1)
// And then called kv.MaxKey(1), it should return 2, since it's the largest key with value 1

package main

import (
	"container/heap"
	"fmt"
	"math"
	"math/rand"
	"os"
)

// keyMaxHeap is a max-heap of keys (container/heap.Interface). Keys are not
// negated, so math.MinInt64 is safe.
type keyMaxHeap []int64

func (h keyMaxHeap) Len() int           { return len(h) }
func (h keyMaxHeap) Less(i, j int) bool { return h[i] > h[j] }
func (h keyMaxHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *keyMaxHeap) Push(x any)        { *h = append(*h, x.(int64)) }
func (h *keyMaxHeap) Pop() any {
	old := *h
	n := len(old)
	x := old[n-1]
	*h = old[:n-1]
	return x
}

// IntegerKeyValueStore: a hash map key -> value answers Get in O(1). For MaxKey
// we also keep, for every value, a max-heap of the keys that have been given
// that value.
//
// Update(key, v) writes the map and, if the value changed, pushes the key onto
// v's heap. It does NOT remove the key from its old value's heap (that would be
// O(n)); instead stale entries are discarded lazily: when MaxKey(v) looks at
// the top of v's heap, it pops entries whose key no longer holds value v until
// the top is genuine. Each pushed entry is popped at most once, so the cost is
// amortised O(log n) per operation.
//
// Keys and values are int64 (a superset of the int range); Get and MaxKey
// return ok=false for "no such value".
//
// Time Complexity: Get O(1); Update and MaxKey O(log n) amortised
// Space Complexity: O(number of updates) because stale entries wait to be purged
type IntegerKeyValueStore struct {
	values      map[int64]int64
	keysByValue map[int64]*keyMaxHeap
}

// NewIntegerKeyValueStore creates an empty store.
func NewIntegerKeyValueStore() *IntegerKeyValueStore {
	return &IntegerKeyValueStore{
		values:      make(map[int64]int64),
		keysByValue: make(map[int64]*keyMaxHeap),
	}
}

// Update updates the value at key to val, or sets it if it does not exist.
func (s *IntegerKeyValueStore) Update(key, val int64) {
	if current, ok := s.values[key]; ok && current == val {
		return
	}
	s.values[key] = val
	h, ok := s.keysByValue[val]
	if !ok {
		h = &keyMaxHeap{}
		s.keysByValue[val] = h
	}
	heap.Push(h, key)
}

// Get returns the value stored at key, or ok=false if no such key exists (a stored 0 is a real value).
func (s *IntegerKeyValueStore) Get(key int64) (int64, bool) {
	v, ok := s.values[key]
	return v, ok
}

// MaxKey returns the largest key with value val, or ok=false if no key holds that value.
func (s *IntegerKeyValueStore) MaxKey(val int64) (int64, bool) {
	h, ok := s.keysByValue[val]
	if !ok {
		return 0, false
	}
	for h.Len() > 0 {
		if v, present := s.values[(*h)[0]]; present && v == val {
			break
		}
		heap.Pop(h)
	}
	if h.Len() == 0 {
		delete(s.keysByValue, val)
		return 0, false
	}
	return (*h)[0], true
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

// opt carries a (value, ok) result so it can be passed to helpers and printed.
type opt struct {
	v  int64
	ok bool
}

func some(v int64, ok bool) opt {
	if !ok {
		return opt{}
	}
	return opt{v, true}
}

func (o opt) String() string {
	if !o.ok {
		return "null"
	}
	return fmt.Sprint(o.v)
}

func is(actual opt, expected int64) bool {
	return actual.ok && actual.v == expected
}

func main() {
	kv := NewIntegerKeyValueStore()
	kv.Update(1, 1)
	kv.Update(2, 1)
	check(1, is(some(kv.MaxKey(1)), 2), fmt.Sprintf("prompt example: keys 1 and 2 hold 1, so MaxKey(1) is 2 | Got: %v", some(kv.MaxKey(1))))

	check(2, is(some(kv.Get(1)), 1) && is(some(kv.Get(2)), 1) && !some(kv.Get(3)).ok,
		"Get returns the value, or null for a missing key")

	check(3, !some(kv.MaxKey(99)).ok && !some(NewIntegerKeyValueStore().MaxKey(0)).ok,
		"MaxKey of a value nobody holds is null")

	kv.Update(2, 5)
	check(4, is(some(kv.MaxKey(1)), 1) && is(some(kv.MaxKey(5)), 2) && is(some(kv.Get(2)), 5),
		fmt.Sprintf("updating a key moves it to its new value (MaxKey(1) falls back to 1) | Got: %v, %v",
			some(kv.MaxKey(1)), some(kv.MaxKey(5))))

	kv.Update(2, 1)
	kv.Update(2, 1)
	check(5, is(some(kv.MaxKey(1)), 2) && !some(kv.MaxKey(5)).ok,
		"a key moving back to a value is found again, and repeating an update changes nothing")

	kv.Update(-4, 1)
	kv.Update(0, 1)
	check(6, is(some(kv.MaxKey(1)), 2) && is(some(kv.Get(-4)), 1), "negative keys and zero are fine; the largest key still wins")

	kv = NewIntegerKeyValueStore()
	kv.Update(7, 0)
	check(7, is(some(kv.Get(7)), 0) && is(some(kv.MaxKey(0)), 7) && !some(kv.Get(8)).ok,
		"a stored value of 0 is a real value, not 'missing'")

	testNumber := 7
	configs := [][3]int{{173, 6, 3}, {174, 40, 5}, {175, 500, 20}}
	for _, config := range configs {
		seed := int64(config[0])
		keyRange := config[1]
		valueRange := config[2]
		testNumber++
		rng := rand.New(rand.NewSource(seed))
		subject := NewIntegerKeyValueStore()
		oracle := make(map[int64]int64)
		bad := ""
		for step := 0; step < 5000; step++ {
			key := int64(rng.Intn(2*keyRange+1) - keyRange)
			val := int64(rng.Intn(valueRange + 1))
			subject.Update(key, val)
			oracle[key] = val
			query := int64(rng.Intn(valueRange + 2))
			var expected opt
			for k, v := range oracle {
				if v == query && (!expected.ok || k > expected.v) {
					expected = opt{k, true}
				}
			}
			got := some(subject.MaxKey(query))
			if got != expected || !is(some(subject.Get(key)), val) || some(subject.Get(1_000_000_000)).ok {
				bad = fmt.Sprintf("mismatch at step %d", step)
				break
			}
		}
		check(testNumber, bad == "", fmt.Sprintf("5000 seeded random updates and queries (%d keys, %d values) match a plain map scan | %s",
			2*keyRange+1, valueRange+1, bad))
	}

	testNumber++
	kv = NewIntegerKeyValueStore()
	n := 100_000
	for k := 0; k < n; k++ {
		kv.Update(int64(k), 1)
	}
	for k := 0; k < n; k++ {
		kv.Update(int64(k), 2)
	}
	check(testNumber, !some(kv.MaxKey(1)).ok && is(some(kv.MaxKey(2)), int64(n-1)),
		fmt.Sprintf("%d keys moved from value 1 to 2: stale entries are purged lazily and the answers stay right", n))

	// Extra Java case: extreme long keys and values (no negation trick, so MinInt64 works).
	testNumber++
	kv = NewIntegerKeyValueStore()
	kv.Update(math.MinInt64, math.MaxInt64)
	kv.Update(math.MaxInt64, math.MaxInt64)
	kv.Update(0, math.MinInt64)
	ok := is(some(kv.MaxKey(math.MaxInt64)), math.MaxInt64) && is(some(kv.MaxKey(math.MinInt64)), 0)
	kv.Update(math.MaxInt64, 0)
	ok = ok && is(some(kv.MaxKey(math.MaxInt64)), math.MinInt64) && is(some(kv.MaxKey(0)), math.MaxInt64)
	check(testNumber, ok, "extreme keys and values (MinInt64 / MaxInt64) are handled")

	if failures > 0 {
		os.Exit(1)
	}
}
