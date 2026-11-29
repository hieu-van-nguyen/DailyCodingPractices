//go:build ignore

// This problem was asked by Google.
//
// Implement an LFU (Least Frequently Used) cache. It should be able to be
// initialized with a cache size n, and contain the following methods:
//
// Set(key, value): sets key to value. If there are already n items in the
// cache and we are adding a new item, then it should also remove the least
// frequently used item. If there is a tie, then the least recently used
// key should be removed.
// Get(key): gets the value at key. If no such key exists, return nil
// (ok=false).
// Each operation should run in O(1) time.

package main

import (
	"container/list"
	"fmt"
	"os"
)

// lfuEntry is what each list element in a frequency bucket holds.
type lfuEntry[K comparable, V any] struct {
	key   K
	value V
	freq  int
}

// LfuCache is a least-frequently-used cache (ties broken by least recently used).
//
// Three structures work together to keep every operation O(1):
//   - entries: key -> its list element (which holds value and current use count)
//   - buckets: freq -> the keys currently at that frequency, in least-to-most-recently-used order (a doubly
//     linked list: front is the oldest, so list order doubles as recency order within a bucket, giving the
//     LRU tie-break for free)
//   - minFreq: the smallest frequency that currently has any keys, so eviction never has to scan for the
//     minimum
//
// Bumping a key's frequency means: remove it from buckets[oldFreq] (and if that empties the bucket that
// happened to be minFreq, advance minFreq by 1), then insert it at the back of buckets[oldFreq + 1].
// Eviction just removes the front (oldest) entry of buckets[minFreq].
//
// Time Complexity: O(1) for both Get and Set
// Space Complexity: O(n)
type LfuCache[K comparable, V any] struct {
	capacity int
	entries  map[K]*list.Element
	buckets  map[int]*list.List
	minFreq  int
}

// NewLfuCache creates a cache holding at most n entries.
func NewLfuCache[K comparable, V any](n int) *LfuCache[K, V] {
	return &LfuCache[K, V]{
		capacity: n,
		entries:  make(map[K]*list.Element),
		buckets:  make(map[int]*list.List),
	}
}

func (c *LfuCache[K, V]) bucket(frequency int) *list.List {
	l, ok := c.buckets[frequency]
	if !ok {
		l = list.New()
		c.buckets[frequency] = l
	}
	return l
}

func (c *LfuCache[K, V]) bump(elem *list.Element) {
	entry := elem.Value.(*lfuEntry[K, V])
	oldFreq := entry.freq
	old := c.bucket(oldFreq)
	old.Remove(elem)
	if old.Len() == 0 && c.minFreq == oldFreq {
		c.minFreq++
	}

	entry.freq = oldFreq + 1
	c.entries[entry.key] = c.bucket(entry.freq).PushBack(entry)
}

// Get returns the value for the key (counting as a use), or ok=false if there is no such key.
func (c *LfuCache[K, V]) Get(key K) (value V, ok bool) {
	elem, found := c.entries[key]
	if !found {
		return value, false
	}
	entry := elem.Value.(*lfuEntry[K, V])
	c.bump(elem)
	return entry.value, true
}

// Set sets key to value (counting as a use). If the cache is full and the key is new, first evicts the least
// frequently used key, breaking ties by evicting the least recently used. A capacity of zero or less stores
// nothing.
func (c *LfuCache[K, V]) Set(key K, value V) {
	if c.capacity <= 0 {
		return
	}

	if elem, found := c.entries[key]; found {
		elem.Value.(*lfuEntry[K, V]).value = value
		c.bump(elem)
		return
	}

	if len(c.entries) >= c.capacity {
		oldest := c.bucket(c.minFreq).Front()
		c.bucket(c.minFreq).Remove(oldest)
		delete(c.entries, oldest.Value.(*lfuEntry[K, V]).key)
	}

	c.entries[key] = c.bucket(1).PushBack(&lfuEntry[K, V]{key: key, value: value, freq: 1})
	c.minFreq = 1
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
	cache := NewLfuCache[int, string](2)
	cache.Set(1, "a")
	cache.Set(2, "b")
	v1, ok1 := cache.Get(1) // freq(1) -> 2
	check(1, is(v1, ok1, "a"), "get(1) | Expected: a, Got: "+show(v1, ok1))

	// 1 has freq 2, 2 has freq 1 -> 2 is LFU and should be evicted.
	cache.Set(3, "c")
	v2, ok2 := cache.Get(2)
	check(2, !ok2, "get(2) after LFU eviction | Expected: null, Got: "+show(v2, ok2))

	v3, ok3 := cache.Get(1)
	v4, ok4 := cache.Get(3)
	check(3, is(v3, ok3, "a"), "get(1) survives | Expected: a, Got: "+show(v3, ok3))
	check(4, is(v4, ok4, "c"), "get(3) survives | Expected: c, Got: "+show(v4, ok4))

	// Explicit frequency-tie test: a, b both at freq 1; get(a) bumps a to freq 2, leaving b as the sole
	// freq-1 (and thus LRU-among-ties) entry.
	tieCache := NewLfuCache[string, int](2)
	tieCache.Set("a", 1)
	tieCache.Set("b", 2)
	tieCache.Get("a")    // freq(a)=2, freq(b)=1
	tieCache.Set("d", 4) // evicts 'b' (b is the only freq-1 entry here)
	_, found := tieCache.Get("b")
	evictedB := !found
	va, oka := tieCache.Get("a")
	keptA := is(va, oka, 1)
	vd, okd := tieCache.Get("d")
	keptD := is(vd, okd, 4)
	check(5, evictedB && keptA && keptD, "Frequency-based eviction | b evicted, a and d retained")

	// Frequency-based eviction with a single min-freq bucket: a and b both land at freq 2 while bucket[1] is
	// empty, so eviction falls to whichever key is in that min-freq bucket -- this does NOT yet distinguish
	// LRU-within-a-tie from plain insertion order, since there is nothing else in bucket[2] to disambiguate
	// against.
	tie2 := NewLfuCache[string, int](2)
	tie2.Set("a", 1)
	tie2.Set("b", 2)
	tie2.Get("a")    // a: freq 2
	tie2.Get("b")    // b: freq 2 -- bucket[2] order is [a, b]
	tie2.Set("c", 3) // cap full -> evict from minFreq=2 -> a (front of bucket[2])
	_, found = tie2.Get("a")
	evictedA := !found
	vb, okb := tie2.Get("b")
	keptB2 := is(vb, okb, 2)
	vc, okc := tie2.Get("c")
	keptC := is(vc, okc, 3)
	check(6, evictedA && keptB2 && keptC,
		"Frequency-based eviction with a single min-freq bucket | a evicted, b and c retained")

	// Real LRU-within-a-tie discriminator: three keys all reach the SAME frequency (so bucket[2] holds all
	// three, in touch order a,b,x), then the first one is re-touched -- re-ordering recency away from
	// insertion order. The next eviction must follow the new recency order (b, the now-oldest-touched of the
	// tie), not original insertion order (which would have evicted a).
	tie3 := NewLfuCache[string, int](3)
	tie3.Set("a", 1)
	tie3.Set("b", 2)
	tie3.Set("x", 3)
	tie3.Get("a")
	tie3.Get("b")
	tie3.Get("x")    // all three now at freq 2, bucket[2] order: a, b, x
	tie3.Get("a")    // a -> freq 3; bucket[2] order is now: b, x
	tie3.Set("d", 4) // cap full -> evict from minFreq=2 -> b (LRU of the tie)
	_, found = tie3.Get("b")
	evictedB = !found
	vx, okx := tie3.Get("x")
	keptX := is(vx, okx, 3)
	va, oka = tie3.Get("a")
	keptA3 := is(va, oka, 1)
	vd, okd = tie3.Get("d")
	keptD = is(vd, okd, 4)
	check(7, evictedB && keptX && keptA3 && keptD,
		"LRU tie-break within equal frequency | b evicted (re-touched a survives), x and d retained")

	// Missing key.
	missing, okMissing := cache.Get(99)
	check(8, !okMissing, "get(missing) | Expected: null, Got: "+show(missing, okMissing))

	if failures > 0 {
		os.Exit(1)
	}
}
