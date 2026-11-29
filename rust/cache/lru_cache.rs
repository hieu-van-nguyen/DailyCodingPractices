// This problem was asked by Google.
//
// Implement an LRU (Least Recently Used) cache. It should be able to be
// initialized with a cache size n, and contain the following methods:
//
// set(key, value): sets key to value. If there are already n items in the
// cache and we are adding a new item, then it should also remove the least
// recently used item.
// get(key): gets the value at key. If no such key exists, return None (null).
// Each operation should run in O(1) time.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::hash::Hash;

const NIL: usize = usize::MAX;

/// One cached entry, stored in an arena (`Vec`) and linked into the recency list.
struct Node<K, V> {
    key: K,
    value: V,
    prev: usize,
    next: usize,
}

pub struct LruCache<K, V> {
    capacity: i32,
    nodes: Vec<Node<K, V>>,
    free: Vec<usize>,
    index: HashMap<K, usize>,
    head: usize, // least recently used
    tail: usize, // most recently used
}

impl<K: Clone + Eq + Hash, V: Clone> LruCache<K, V> {
    /// Java used a LinkedHashMap (insertion order plus O(1) move-to-end and O(1) removal of the front entry).
    /// std has no such map, so the same thing is built from a HashMap (key -> arena slot) and a doubly linked
    /// list threaded through an arena `Vec` of nodes: head is the least recently used, tail the most recent.
    ///
    /// get(key): O(1) -- move the accessed node to the "most recent" end.
    /// set(key, value): O(1) -- update/insert, then evict the front (least recently used) entry if the cache is
    /// over capacity.
    ///
    /// Time Complexity: O(1) for both get and set
    /// Space Complexity: O(n)
    pub fn new(n: i32) -> LruCache<K, V> {
        LruCache {
            capacity: n,
            nodes: Vec::new(),
            free: Vec::new(),
            index: HashMap::new(),
            head: NIL,
            tail: NIL,
        }
    }

    fn unlink(&mut self, idx: usize) {
        let prev: usize = self.nodes[idx].prev;
        let next: usize = self.nodes[idx].next;
        if prev != NIL {
            self.nodes[prev].next = next;
        } else {
            self.head = next;
        }
        if next != NIL {
            self.nodes[next].prev = prev;
        } else {
            self.tail = prev;
        }
        self.nodes[idx].prev = NIL;
        self.nodes[idx].next = NIL;
    }

    fn push_back(&mut self, idx: usize) {
        self.nodes[idx].prev = self.tail;
        self.nodes[idx].next = NIL;
        if self.tail != NIL {
            let old_tail: usize = self.tail;
            self.nodes[old_tail].next = idx;
        } else {
            self.head = idx;
        }
        self.tail = idx;
    }

    /// Returns the value for the key (marking it most recently used), or None if there is no such key.
    pub fn get(&mut self, key: &K) -> Option<V> {
        let found: Option<usize> = self.index.get(key).copied();
        match found {
            None => None,
            Some(idx) => {
                self.unlink(idx);
                self.push_back(idx);
                Some(self.nodes[idx].value.clone())
            }
        }
    }

    /// Sets key to value (marking it most recently used), evicting the least recently used entry if over capacity.
    pub fn set(&mut self, key: K, value: V) {
        let existing: Option<usize> = self.index.get(&key).copied();
        if let Some(idx) = existing {
            self.nodes[idx].value = value;
            self.unlink(idx);
            self.push_back(idx);
        } else {
            let node: Node<K, V> = Node {
                key: key.clone(),
                value: value,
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
            self.push_back(idx);
        }

        if (self.index.len() as i64) > (self.capacity as i64) {
            let oldest: usize = self.head;
            if oldest != NIL {
                self.unlink(oldest);
                let evict_key: K = self.nodes[oldest].key.clone();
                self.index.remove(&evict_key);
                self.free.push(oldest);
            }
        }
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

    let mut cache: LruCache<i32, String> = LruCache::new(2);
    cache.set(1, "a".to_string());
    cache.set(2, "b".to_string());
    let result1: Option<String> = cache.get(&1);
    t.check(
        1,
        result1 == Some("a".to_string()),
        &format!("get(1) | Expected: a, Got: {:?}", result1),
    );

    // Test 1's get(1) above already made 2 the LRU; inserting 3 should evict 2, not 1.
    cache.set(3, "c".to_string());
    let mut result: Option<String> = cache.get(&2);
    t.check(
        2,
        result.is_none(),
        &format!("get(2) after eviction | Expected: None, Got: {:?}", result),
    );

    result = cache.get(&1);
    t.check(
        3,
        result == Some("a".to_string()),
        &format!("get(1) survives | Expected: a, Got: {:?}", result),
    );

    result = cache.get(&3);
    t.check(
        4,
        result == Some("c".to_string()),
        &format!("get(3) | Expected: c, Got: {:?}", result),
    );

    // Missing key.
    result = cache.get(&99);
    t.check(
        5,
        result.is_none(),
        &format!("get(missing) | Expected: None, Got: {:?}", result),
    );

    // Overwriting an existing key updates its value and refreshes recency.
    let mut cache2: LruCache<&'static str, i32> = LruCache::new(2);
    cache2.set("x", 1);
    cache2.set("y", 2);
    cache2.set("x", 100); // 'x' now most recent
    cache2.set("z", 3); // evicts 'y', not 'x'
    let y_gone: bool = cache2.get(&"y").is_none();
    let x_ok: bool = cache2.get(&"x") == Some(100);
    let z_ok: bool = cache2.get(&"z") == Some(3);
    t.check(6, y_gone && x_ok && z_ok, "Overwrite refreshes recency");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
