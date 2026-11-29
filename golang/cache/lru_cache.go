//go:build ignore

// This problem was asked by Google.
//
// Implement an LRU (Least Recently Used) cache. It should be able to be
// initialized with a cache size n, and contain the following methods:
//
// Set(key, value): sets key to value. If there are already n items in the
// cache and we are adding a new item, then it should also remove the least
// recently used item.
// Get(key): gets the value at key. If no such key exists, return nil
// (ok=false).
// Each operation should run in O(1) time.

package main

import (
	"container/list"
	"fmt"
	"os"
)

type lruEntry[K comparable, V any] struct {
	key   K
	value V
}

// LruCache is a least-recently-used cache.
//
// Backed by a map plus a doubly linked list (container/list), standing in for Java's LinkedHashMap: the list
// keeps recency order (front = least recently used, back = most recently used) and supports O(1) move-to-back
// and O(1) removal of the front entry -- exactly what is needed to track recency.
//
// Get(key): O(1) -- move the accessed key to the "most recent" end.
// Set(key, value): O(1) -- update/insert, then evict the front (least recently used) entry if the cache is
// over capacity.
//
// Time Complexity: O(1) for both Get and Set
// Space Complexity: O(n)
type LruCache[K comparable, V any] struct {
	capacity int
	items    map[K]*list.Element
	order    *list.List
}

// NewLruCache creates a cache holding at most n entries.
func NewLruCache[K comparable, V any](n int) *LruCache[K, V] {
	return &LruCache[K, V]{capacity: n, items: make(map[K]*list.Element), order: list.New()}
}

// Get returns the value for the key (marking it most recently used), or ok=false if there is no such key.
func (c *LruCache[K, V]) Get(key K) (value V, ok bool) {
	elem, found := c.items[key]
	if !found {
		return value, false
	}
	c.order.MoveToBack(elem)
	return elem.Value.(*lruEntry[K, V]).value, true
}

// Set sets key to value (marking it most recently used), evicting the least recently used entry if over
// capacity.
func (c *LruCache[K, V]) Set(key K, value V) {
	if elem, found := c.items[key]; found {
		c.order.Remove(elem)
	}
	c.items[key] = c.order.PushBack(&lruEntry[K, V]{key: key, value: value})
	if len(c.items) > c.capacity {
		oldest := c.order.Front()
		c.order.Remove(oldest)
		delete(c.items, oldest.Value.(*lruEntry[K, V]).key)
	}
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

// show renders a Get result the way Java prints it (null when missing).
func show[V any](value V, ok bool) string {
	if !ok {
		return "null"
	}
	return fmt.Sprint(value)
}

// is reports whether a Get found the key with exactly the expected value.
func is[V comparable](value V, ok bool, expected V) bool {
	return ok && value == expected
}

func main() {
	cache := NewLruCache[int, string](2)
	cache.Set(1, "a")
	cache.Set(2, "b")
	result, ok := cache.Get(1)
	check(1, is(result, ok, "a"), "get(1) | Expected: a, Got: "+show(result, ok))

	// Test 1's get(1) above already made 2 the LRU; inserting 3 should evict 2, not 1.
	cache.Set(3, "c")
	result, ok = cache.Get(2)
	check(2, !ok, "get(2) after eviction | Expected: null, Got: "+show(result, ok))

	result, ok = cache.Get(1)
	check(3, is(result, ok, "a"), "get(1) survives | Expected: a, Got: "+show(result, ok))

	result, ok = cache.Get(3)
	check(4, is(result, ok, "c"), "get(3) | Expected: c, Got: "+show(result, ok))

	// Missing key.
	result, ok = cache.Get(99)
	check(5, !ok, "get(missing) | Expected: null, Got: "+show(result, ok))

	// Overwriting an existing key updates its value and refreshes recency.
	cache2 := NewLruCache[string, int](2)
	cache2.Set("x", 1)
	cache2.Set("y", 2)
	cache2.Set("x", 100) // 'x' now most recent
	cache2.Set("z", 3)   // evicts 'y', not 'x'
	_, foundY := cache2.Get("y")
	vx, okx := cache2.Get("x")
	vz, okz := cache2.Get("z")
	check(6, !foundY && is(vx, okx, 100) && is(vz, okz, 3), "Overwrite refreshes recency")

	if failures > 0 {
		os.Exit(1)
	}
}
