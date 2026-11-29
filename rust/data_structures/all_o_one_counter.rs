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

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::fmt::Debug;
use std::hash::Hash;

const LOW: usize = 0; // sentinel bucket indices; real counts start at 1
const HIGH: usize = 1;
const NIL: usize = usize::MAX;

struct EntryNode<K> {
    key: K,
    bucket: usize,
    prev: usize,
    next: usize,
}

struct BucketNode {
    count: i32,
    head: usize, // one entry of a circular list of the keys with this count
    prev: usize,
    next: usize,
}

/// A hash map from key to its entry, plus a doubly linked list of buckets kept in strictly increasing order of
/// count. Each bucket owns a circular doubly linked list of the keys that currently have that count. The lowest
/// bucket holds the minimum keys and the highest bucket the maximum ones, so get_min and get_max just read the
/// end buckets. (The Java object graph is stored in two arenas, `Vec`s addressed by `usize` indices, with free
/// lists so that removed entries and buckets are reused.)
///
/// plus: the key moves from its bucket (count c) to the neighbouring bucket with count c + 1, which is created
/// right after it if it does not exist. minus: symmetric, to c - 1 (a key at 1 is deleted). Empty buckets are
/// unlinked immediately, so the list never contains one. Every step is a constant number of pointer changes: no
/// sets or maps are iterated, so the O(1) bound is genuine, not just amortised (hash map operations are expected
/// O(1)).
///
/// A missing key reads as 0; minus on a missing key returns Err; get_max and get_min return None when the
/// structure is empty.
///
/// Time Complexity: O(1) per operation
/// Space Complexity: O(k) for k distinct keys
pub struct AllOneCounter<K> {
    entries: HashMap<K, usize>,
    nodes: Vec<EntryNode<K>>,
    free_nodes: Vec<usize>,
    buckets: Vec<BucketNode>,
    free_buckets: Vec<usize>,
}

impl<K: Clone + Eq + Hash + Debug> AllOneCounter<K> {
    pub fn new() -> AllOneCounter<K> {
        let mut buckets: Vec<BucketNode> = Vec::new();
        buckets.push(BucketNode { count: 0, head: NIL, prev: NIL, next: HIGH });
        buckets.push(BucketNode { count: 0, head: NIL, prev: LOW, next: NIL });
        AllOneCounter {
            entries: HashMap::new(),
            nodes: Vec::new(),
            free_nodes: Vec::new(),
            buckets,
            free_buckets: Vec::new(),
        }
    }

    // --- linked-list plumbing ---

    fn insert_bucket_after(&mut self, bucket: usize, count: i32) -> usize {
        let next: usize = self.buckets[bucket].next;
        let node = BucketNode { count, head: NIL, prev: bucket, next };
        let created: usize = match self.free_buckets.pop() {
            Some(idx) => {
                self.buckets[idx] = node;
                idx
            }
            None => {
                self.buckets.push(node);
                self.buckets.len() - 1
            }
        };
        self.buckets[next].prev = created;
        self.buckets[bucket].next = created;
        created
    }

    fn attach(&mut self, entry: usize, bucket: usize) {
        self.nodes[entry].bucket = bucket;
        let head: usize = self.buckets[bucket].head;
        if head == NIL {
            self.nodes[entry].prev = entry;
            self.nodes[entry].next = entry;
            self.buckets[bucket].head = entry;
        } else {
            let tail: usize = self.nodes[head].prev;
            self.nodes[entry].next = head;
            self.nodes[entry].prev = tail;
            self.nodes[tail].next = entry;
            self.nodes[head].prev = entry;
        }
    }

    fn detach(&mut self, entry: usize) {
        let bucket: usize = self.nodes[entry].bucket;
        if self.nodes[entry].next == entry {
            // the only key: the bucket disappears
            self.buckets[bucket].head = NIL;
            let bucket_prev: usize = self.buckets[bucket].prev;
            let bucket_next: usize = self.buckets[bucket].next;
            self.buckets[bucket_prev].next = bucket_next;
            self.buckets[bucket_next].prev = bucket_prev;
            self.free_buckets.push(bucket);
        } else {
            let p: usize = self.nodes[entry].prev;
            let n: usize = self.nodes[entry].next;
            self.nodes[p].next = n;
            self.nodes[n].prev = p;
            if self.buckets[bucket].head == entry {
                self.buckets[bucket].head = n;
            }
        }
        self.nodes[entry].bucket = NIL;
        self.nodes[entry].prev = NIL;
        self.nodes[entry].next = NIL;
    }

    // --- public operations ---

    /// Adds the key with value 1, or increments its value by one if it already exists.
    pub fn plus(&mut self, key: K) {
        let existing: Option<usize> = self.entries.get(&key).copied();
        match existing {
            None => {
                let node = EntryNode { key: key.clone(), bucket: NIL, prev: NIL, next: NIL };
                let idx: usize = match self.free_nodes.pop() {
                    Some(i) => {
                        self.nodes[i] = node;
                        i
                    }
                    None => {
                        self.nodes.push(node);
                        self.nodes.len() - 1
                    }
                };
                self.entries.insert(key, idx);
                let mut bucket: usize = self.buckets[LOW].next;
                if self.buckets[bucket].count != 1 {
                    // also true when that is the high sentinel (count 0)
                    bucket = self.insert_bucket_after(LOW, 1);
                }
                self.attach(idx, bucket);
            }
            Some(entry) => {
                let old: usize = self.nodes[entry].bucket;
                let old_count: i32 = self.buckets[old].count;
                let mut target: usize = self.buckets[old].next;
                if self.buckets[target].count != old_count + 1 {
                    // the high sentinel has count 0, so it never matches
                    target = self.insert_bucket_after(old, old_count + 1);
                }
                self.detach(entry);
                self.attach(entry, target);
            }
        }
    }

    /// Decrements the value of the key, removing it if its value is currently 1. Returns Err if the key is
    /// absent.
    pub fn minus(&mut self, key: &K) -> Result<(), String> {
        let entry: usize = match self.entries.get(key) {
            Some(&e) => e,
            None => return Err(format!("no such key: {:?}", key)),
        };
        let old: usize = self.nodes[entry].bucket;
        let old_count: i32 = self.buckets[old].count;
        if old_count == 1 {
            self.detach(entry);
            self.entries.remove(key);
            self.free_nodes.push(entry);
            return Ok(());
        }
        let mut target: usize = self.buckets[old].prev;
        if self.buckets[target].count != old_count - 1 {
            // the low sentinel has count 0, never equal to count - 1 >= 1
            let before: usize = self.buckets[old].prev;
            target = self.insert_bucket_after(before, old_count - 1);
        }
        self.detach(entry);
        self.attach(entry, target);
        Ok(())
    }

    /// A key with the highest value, or None if the structure is empty.
    pub fn get_max(&self) -> Option<K> {
        let bucket: usize = self.buckets[HIGH].prev;
        if bucket == LOW {
            None
        } else {
            let head: usize = self.buckets[bucket].head;
            Some(self.nodes[head].key.clone())
        }
    }

    /// A key with the lowest value, or None if the structure is empty.
    pub fn get_min(&self) -> Option<K> {
        let bucket: usize = self.buckets[LOW].next;
        if bucket == HIGH {
            None
        } else {
            let head: usize = self.buckets[bucket].head;
            Some(self.nodes[head].key.clone())
        }
    }

    /// The key's value; a missing key reads as 0.
    pub fn count(&self, key: &K) -> i32 {
        match self.entries.get(key) {
            None => 0,
            Some(&entry) => {
                let bucket: usize = self.nodes[entry].bucket;
                self.buckets[bucket].count
            }
        }
    }

    /// Number of distinct keys.
    pub fn size(&self) -> usize {
        self.entries.len()
    }

    /// For tests: true if no bucket exists (walks nothing, just looks at the sentinels).
    pub fn has_no_buckets(&self) -> bool {
        self.buckets[LOW].next == HIGH
    }

    /// For tests: bucket counts strictly increase, no bucket is empty, every key sits in the right bucket.
    pub fn check_invariants(&self) -> bool {
        let mut seen: usize = 0;
        let mut previous: i32 = 0;
        let mut bucket: usize = self.buckets[LOW].next;
        while bucket != HIGH {
            let b: &BucketNode = &self.buckets[bucket];
            if b.count <= previous || b.head == NIL || self.buckets[b.next].prev != bucket {
                return false;
            }
            let head: usize = b.head;
            let mut entry: usize = head;
            loop {
                if self.nodes[entry].bucket != bucket {
                    return false;
                }
                match self.entries.get(&self.nodes[entry].key) {
                    Some(&index) => {
                        if index != entry {
                            return false;
                        }
                    }
                    None => return false,
                }
                seen += 1;
                entry = self.nodes[entry].next;
                if entry == head {
                    break;
                }
            }
            previous = b.count;
            bucket = b.next;
        }
        seen == self.entries.len()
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

struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> i32 {
        ((self.next_u64() >> 33) % (bound as u64)) as i32
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
    }
}

/// Java used Object keys (Integer and String mixed) in the big test.
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
enum Key {
    Int(i32),
    Text(String),
}

fn is_key(value: Option<String>, expected: &str) -> bool {
    value.as_deref() == Some(expected)
}

fn is_one_of(value: Option<String>, a: &str, b: &str) -> bool {
    match value {
        None => false,
        Some(v) => v == a || v == b,
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut counter: AllOneCounter<String> = AllOneCounter::new();
    let mut ok = counter.get_max().is_none() && counter.get_min().is_none() && counter.size() == 0;
    t.check(1, ok, "an empty structure has no max or min");

    counter.plus("a".to_string());
    ok = is_key(counter.get_max(), "a") && is_key(counter.get_min(), "a") && counter.count(&"a".to_string()) == 1;
    t.check(2, ok, "one key: it is both the max and the min with value 1");

    for key in ["a", "a", "b"] {
        counter.plus(key.to_string()); // a=3, b=1
    }
    ok = is_key(counter.get_max(), "a") && is_key(counter.get_min(), "b") && counter.count(&"a".to_string()) == 3;
    t.check(3, ok, "a=3, b=1: max a, min b");

    let _ = counter.minus(&"a".to_string());
    let _ = counter.minus(&"a".to_string()); // a=1, b=1
    ok = is_one_of(counter.get_max(), "a", "b")
        && is_one_of(counter.get_min(), "a", "b")
        && counter.count(&"a".to_string()) == 1;
    t.check(4, ok, "both at 1: any key may be returned, and both are");

    let _ = counter.minus(&"a".to_string()); // a removed
    ok = is_key(counter.get_max(), "b")
        && is_key(counter.get_min(), "b")
        && counter.count(&"a".to_string()) == 0
        && counter.size() == 1;
    t.check(5, ok, "minus at value 1 removes the key (reads as 0 afterwards)");

    ok = counter.minus(&"zzz".to_string()).is_err();
    t.check(6, ok, "minus on a missing key returns Err (Java: NoSuchElementException)");

    let _ = counter.minus(&"b".to_string());
    ok = counter.get_max().is_none() && counter.size() == 0 && counter.check_invariants() && counter.has_no_buckets();
    t.check(7, ok, "removing the last key leaves no buckets behind");

    let mut test_number: u32 = 7;
    let configs: [(i32, usize); 3] = [(3, 4000), (12, 6000), (200, 6000)];
    for config in configs.iter() {
        let alphabet_size: i32 = config.0;
        let steps: usize = config.1;
        test_number += 1;
        let mut rng = Rng::new(162 + alphabet_size as u64);
        let mut subject: AllOneCounter<i32> = AllOneCounter::new();
        let mut oracle: HashMap<i32, i32> = HashMap::new();
        let mut bad: Option<String> = None;
        for step in 0..steps {
            let key: i32 = rng.next_int(alphabet_size as u32);
            let current: i32 = oracle.get(&key).copied().unwrap_or(0);
            if current > 0 && rng.next_f64() < 0.45 {
                if subject.minus(&key).is_err() {
                    bad = Some(format!("minus failed at step {}", step));
                    break;
                }
                let remaining: i32 = current - 1;
                if remaining == 0 {
                    oracle.remove(&key);
                } else {
                    oracle.insert(key, remaining);
                }
            } else {
                subject.plus(key);
                oracle.insert(key, current + 1);
            }
            let mut highest: Option<i32> = None;
            let mut lowest: Option<i32> = None;
            for value in oracle.values() {
                let v: i32 = *value;
                highest = Some(match highest {
                    None => v,
                    Some(h) => h.max(v),
                });
                lowest = Some(match lowest {
                    None => v,
                    Some(l) => l.min(v),
                });
            }
            let got_high: Option<i32> = subject.get_max();
            let got_low: Option<i32> = subject.get_min();
            let mut mismatch: bool = got_high.is_none() != highest.is_none();
            if !mismatch {
                if let (Some(h), Some(l), Some(gh), Some(gl)) = (highest, lowest, got_high, got_low) {
                    if oracle.get(&gh) != Some(&h) || oracle.get(&gl) != Some(&l) {
                        mismatch = true;
                    }
                }
            }
            if subject.size() != oracle.len() {
                mismatch = true;
            }
            if step % 25 == 0 && !subject.check_invariants() {
                mismatch = true;
            }
            if mismatch {
                bad = Some(format!("mismatch at step {}", step));
                break;
            }
        }
        let mut same: bool = bad.is_none();
        if same {
            for (k, v) in oracle.iter() {
                same = same && subject.count(k) == *v;
            }
        }
        let bad_text: String = match &bad {
            None => String::new(),
            Some(s) => s.clone(),
        };
        t.check(
            test_number,
            same,
            &format!(
                "{} seeded random plus/minus on {} keys: max and min values match a Map oracle after every step, invariants hold | {}",
                steps, alphabet_size, bad_text
            ),
        );
    }

    test_number += 1;
    let mut big: AllOneCounter<Key> = AllOneCounter::new();
    let n: i32 = 100_000;
    for i in 0..n {
        big.plus(Key::Int(i));
    }
    for _ in 0..50 {
        big.plus(Key::Text("hot".to_string()));
    }
    for i in 0..n {
        let _ = big.minus(&Key::Int(i));
    }
    let hot = Key::Text("hot".to_string());
    ok = big.get_max() == Some(hot.clone())
        && big.get_min() == Some(hot.clone())
        && big.size() == 1
        && big.count(&hot) == 50
        && big.check_invariants();
    t.check(
        test_number,
        ok,
        "100000 keys added then removed (constant-time operations, no leftover buckets)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
