// This problem was asked by Google.
//
// Implement an LFU (Least Frequently Used) cache. It should be able to be
// initialized with a cache size n, and contain the following methods:
//
// set(key, value): sets key to value. If there are already n items in the
// cache and we are adding a new item, then it should also remove the least
// frequently used item. If there is a tie, then the least recently used
// key should be removed.
// get(key): gets the value at key. If no such key exists, return None (null).
// Each operation should run in O(1) time.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::hash::Hash;

const NIL: usize = usize::MAX;

/// One cached entry, stored in an arena (`Vec`) and linked into the doubly linked list of its frequency bucket.
struct Node<K, V> {
    key: K,
    value: V,
    freq: u64,
    prev: usize,
    next: usize,
}

pub struct LfuCache<K, V> {
    capacity: i32,
    nodes: Vec<Node<K, V>>,
    free: Vec<usize>,
    index: HashMap<K, usize>,
    // freq -> (head, tail) of the list of nodes at that frequency; head is the least recently used.
    lists: HashMap<u64, (usize, usize)>,
    min_freq: u64,
}

impl<K: Clone + Eq + Hash, V: Clone> LfuCache<K, V> {
    /// Four structures work together to keep every operation O(1):
    /// - `index`: key -> arena slot of its node (the node holds the value and its current use count);
    /// - `nodes`: the arena; each node is linked into the list for its frequency;
    /// - `lists`: freq -> the keys currently at that frequency, in least-to-most-recently-used order
    ///   (the doubly linked list order doubles as recency order within a bucket, giving the LRU tie-break
    ///   for free; Java used a LinkedHashSet for this);
    /// - `min_freq`: the smallest frequency that currently has any keys, so eviction never has to scan for
    ///   the minimum.
    ///
    /// Bumping a key's frequency means: unlink it from lists[old_freq] (and if that empties the bucket that
    /// happened to be min_freq, advance min_freq by 1), then append it at the end of lists[old_freq + 1].
    /// Eviction just removes the front (oldest) entry of lists[min_freq].
    ///
    /// Time Complexity: O(1) for both get and set
    /// Space Complexity: O(n)
    pub fn new(n: i32) -> LfuCache<K, V> {
        LfuCache {
            capacity: n,
            nodes: Vec::new(),
            free: Vec::new(),
            index: HashMap::new(),
            lists: HashMap::new(),
            min_freq: 0,
        }
    }

    /// Removes the node from the list of its current frequency (the node stays in the arena).
    fn unlink(&mut self, idx: usize) {
        let freq: u64 = self.nodes[idx].freq;
        let prev: usize = self.nodes[idx].prev;
        let next: usize = self.nodes[idx].next;
        if prev != NIL {
            self.nodes[prev].next = next;
        }
        if next != NIL {
            self.nodes[next].prev = prev;
        }
        let mut now_empty: bool = false;
        if let Some(entry) = self.lists.get_mut(&freq) {
            if prev == NIL {
                entry.0 = next;
            }
            if next == NIL {
                entry.1 = prev;
            }
            if entry.0 == NIL {
                now_empty = true;
            }
        }
        if now_empty {
            self.lists.remove(&freq);
        }
        self.nodes[idx].prev = NIL;
        self.nodes[idx].next = NIL;
    }

    /// Appends the node to the (most recent) end of the list for `freq` and records that frequency on it.
    fn push_back(&mut self, idx: usize, freq: u64) {
        self.nodes[idx].freq = freq;
        self.nodes[idx].next = NIL;
        let tail: usize = match self.lists.get(&freq) {
            Some(entry) => entry.1,
            None => NIL,
        };
        self.nodes[idx].prev = tail;
        if tail != NIL {
            self.nodes[tail].next = idx;
        }
        if self.lists.contains_key(&freq) {
            self.lists.get_mut(&freq).unwrap().1 = idx;
        } else {
            self.lists.insert(freq, (idx, idx));
        }
    }

    fn bump(&mut self, idx: usize) {
        let old_freq: u64 = self.nodes[idx].freq;
        self.unlink(idx);
        if !self.lists.contains_key(&old_freq) && self.min_freq == old_freq {
            self.min_freq += 1;
        }
        self.push_back(idx, old_freq + 1);
    }

    /// Returns the value for the key (counting as a use), or None if there is no such key.
    pub fn get(&mut self, key: &K) -> Option<V> {
        let found: Option<usize> = self.index.get(key).copied();
        match found {
            None => None,
            Some(idx) => {
                self.bump(idx);
                Some(self.nodes[idx].value.clone())
            }
        }
    }

    /// Sets key to value (counting as a use). If the cache is full and the key is new, first evicts the least
    /// frequently used key, breaking ties by evicting the least recently used. A capacity of zero or less stores
    /// nothing.
    pub fn set(&mut self, key: K, value: V) {
        if self.capacity <= 0 {
            return;
        }

        let existing: Option<usize> = self.index.get(&key).copied();
        if let Some(idx) = existing {
            self.nodes[idx].value = value;
            self.bump(idx);
            return;
        }

        if self.index.len() >= (self.capacity as usize) {
            let head: usize = match self.lists.get(&self.min_freq) {
                Some(entry) => entry.0,
                None => NIL,
            };
            if head != NIL {
                self.unlink(head);
                let evict_key: K = self.nodes[head].key.clone();
                self.index.remove(&evict_key);
                self.free.push(head);
            }
        }

        let node: Node<K, V> = Node {
            key: key.clone(),
            value: value,
            freq: 1,
            prev: NIL,
            next: NIL,
        };
        let idx: usize = match self.free.pop() {
            Some(slot) => {
                self.nodes[slot] = node;
                slot
            }
            None => {
                self.nodes.push(node);
                self.nodes.len() - 1
            }
        };
        self.index.insert(key, idx);
        self.push_back(idx, 1);
        self.min_freq = 1;
    }
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!("Test {}: {} | {}", number, if ok { "PASS" } else { "FAIL" }, description);
        if !ok {
            self.failures += 1;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut cache: LfuCache<i32, String> = LfuCache::new(2);
    cache.set(1, "a".to_string());
    cache.set(2, "b".to_string());
    let result1: Option<String> = cache.get(&1); // freq(1) -> 2
    t.check(
        1,
        result1 == Some("a".to_string()),
        &format!("get(1) | Expected: a, Got: {:?}", result1),
    );

    // 1 has freq 2, 2 has freq 1 -> 2 is LFU and should be evicted.
    cache.set(3, "c".to_string());
    let result2: Option<String> = cache.get(&2);
    t.check(
        2,
        result2.is_none(),
        &format!("get(2) after LFU eviction | Expected: None, Got: {:?}", result2),
    );

    let result3: Option<String> = cache.get(&1);
    let result4: Option<String> = cache.get(&3);
    t.check(
        3,
        result3 == Some("a".to_string()),
        &format!("get(1) survives | Expected: a, Got: {:?}", result3),
    );
    t.check(
        4,
        result4 == Some("c".to_string()),
        &format!("get(3) survives | Expected: c, Got: {:?}", result4),
    );

    // Explicit frequency-tie test: a, b both at freq 1; get(a) bumps a to freq 2, leaving b as the sole
    // freq-1 (and thus LRU-among-ties) entry.
    let mut tie_cache: LfuCache<&'static str, i32> = LfuCache::new(2);
    tie_cache.set("a", 1);
    tie_cache.set("b", 2);
    tie_cache.get(&"a"); // freq(a)=2, freq(b)=1
    tie_cache.set("d", 4); // evicts 'b' (b is the only freq-1 entry here)
    let evicted_b: bool = tie_cache.get(&"b").is_none();
    let kept_a: bool = tie_cache.get(&"a") == Some(1);
    let kept_d: bool = tie_cache.get(&"d") == Some(4);
    t.check(
        5,
        evicted_b && kept_a && kept_d,
        "Frequency-based eviction | b evicted, a and d retained",
    );

    // Frequency-based eviction with a single min-freq bucket: a and b both land at freq 2 while bucket[1] is
    // empty, so eviction falls to whichever key is in that min-freq bucket -- this does NOT yet distinguish
    // LRU-within-a-tie from plain insertion order, since there is nothing else in bucket[2] to disambiguate
    // against.
    let mut tie2: LfuCache<&'static str, i32> = LfuCache::new(2);
    tie2.set("a", 1);
    tie2.set("b", 2);
    tie2.get(&"a"); // a: freq 2
    tie2.get(&"b"); // b: freq 2 -- bucket[2] order is [a, b]
    tie2.set("c", 3); // cap full -> evict from min_freq=2 -> a (front of bucket[2])
    let evicted_a: bool = tie2.get(&"a").is_none();
    let kept_b2: bool = tie2.get(&"b") == Some(2);
    let kept_c: bool = tie2.get(&"c") == Some(3);
    t.check(
        6,
        evicted_a && kept_b2 && kept_c,
        "Frequency-based eviction with a single min-freq bucket | a evicted, b and c retained",
    );

    // Real LRU-within-a-tie discriminator: three keys all reach the SAME frequency (so bucket[2] holds all
    // three, in touch order a,b,x), then the first one is re-touched -- re-ordering recency away from
    // insertion order. The next eviction must follow the new recency order (b, the now-oldest-touched of the
    // tie), not original insertion order (which would have evicted a).
    let mut tie3: LfuCache<&'static str, i32> = LfuCache::new(3);
    tie3.set("a", 1);
    tie3.set("b", 2);
    tie3.set("x", 3);
    tie3.get(&"a");
    tie3.get(&"b");
    tie3.get(&"x"); // all three now at freq 2, bucket[2] order: a, b, x
    tie3.get(&"a"); // a -> freq 3; bucket[2] order is now: b, x
    tie3.set("d", 4); // cap full -> evict from min_freq=2 -> b (LRU of the tie)
    let evicted_b3: bool = tie3.get(&"b").is_none();
    let kept_x: bool = tie3.get(&"x") == Some(3);
    let kept_a3: bool = tie3.get(&"a") == Some(1);
    let kept_d3: bool = tie3.get(&"d") == Some(4);
    t.check(
        7,
        evicted_b3 && kept_x && kept_a3 && kept_d3,
        "LRU tie-break within equal frequency | b evicted (re-touched a survives), x and d retained",
    );

    // Missing key.
    let missing: Option<String> = cache.get(&99);
    t.check(
        8,
        missing.is_none(),
        &format!("get(missing) | Expected: None, Got: {:?}", missing),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
