// This problem was asked by Google.
//
// Implement a key value store, where keys and values are integers, with the following methods:
//
// update(key, vl): updates the value at key to val, or sets it if doesn't exist
// get(key): returns the value with key, or None if no such value exists
// max_key(val): returns the largest key with value val, or None if no key with that value exists
// For example, if we ran the following calls:
//
// kv.update(1, 1)
// kv.update(2, 1)
// And then called kv.max_key(1), it should return 2, since it's the largest key with value 1

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BinaryHeap;
use std::collections::HashMap;

/// A hash map key -> value answers get in O(1). For max_key we also keep, for every value, a max-heap of the keys
/// that have been given that value (a BinaryHeap; keys are not negated, so i64::MIN is safe).
///
/// update(key, v) writes the map and, if the value changed, pushes the key onto v's heap. It does NOT remove
/// the key from its old value's heap (that would be O(n)); instead stale entries are discarded lazily: when
/// max_key(v) looks at the top of v's heap, it pops entries whose key no longer holds value v (or that are
/// duplicates of an already seen state) until the top is genuine. Each pushed entry is popped at most once, so the
/// cost is amortised O(log n) per operation.
///
/// Keys and values are i64 (a superset of the int range); get and max_key return None for "no such value".
///
/// Time Complexity: get O(1); update and max_key O(log n) amortised
/// Space Complexity: O(number of updates) because stale entries wait to be purged
pub struct IntegerKeyValueStore {
    values: HashMap<i64, i64>,
    keys_by_value: HashMap<i64, BinaryHeap<i64>>,
}

impl IntegerKeyValueStore {
    pub fn new() -> IntegerKeyValueStore {
        IntegerKeyValueStore { values: HashMap::new(), keys_by_value: HashMap::new() }
    }

    /// Updates the value at key to val, or sets it if it does not exist.
    pub fn update(&mut self, key: i64, val: i64) {
        let current: Option<i64> = self.values.get(&key).copied();
        if current == Some(val) {
            return;
        }
        self.values.insert(key, val);
        self.keys_by_value.entry(val).or_insert_with(BinaryHeap::new).push(key);
    }

    /// Returns the value stored at key, or None if no such key exists (a stored 0 is a real value).
    pub fn get(&self, key: i64) -> Option<i64> {
        self.values.get(&key).copied()
    }

    /// Returns the largest key with value val, or None if no key holds that value.
    pub fn max_key(&mut self, val: i64) -> Option<i64> {
        let mut result: Option<i64> = None;
        match self.keys_by_value.get_mut(&val) {
            None => return None,
            Some(heap) => loop {
                let top: i64 = match heap.peek() {
                    Some(k) => *k,
                    None => break,
                };
                let holds: Option<i64> = self.values.get(&top).copied();
                if holds == Some(val) {
                    result = Some(top);
                    break;
                }
                heap.pop();
            },
        }
        if result.is_none() {
            self.keys_by_value.remove(&val);
        }
        result
    }
}

// --- Test Suite ---

/// Java's java.util.Random (48-bit LCG) so the seeded streams match the Java tests.
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: i64) -> Rng {
        Rng { seed: ((seed as u64) ^ 0x5DEECE66Du64) & ((1u64 << 48) - 1) }
    }

    fn next_bits(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66Du64).wrapping_add(0xBu64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if (bound & bound.wrapping_neg()) == bound {
            return (((bound as i64) * (self.next_bits(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
    }
}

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

fn is(actual: Option<i64>, expected: i64) -> bool {
    actual == Some(expected)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut kv = IntegerKeyValueStore::new();
    kv.update(1, 1);
    kv.update(2, 1);
    let got1 = kv.max_key(1);
    t.check(1, is(got1, 2), &format!("prompt example: keys 1 and 2 hold 1, so max_key(1) is 2 | Got: {:?}", got1));

    t.check(
        2,
        is(kv.get(1), 1) && is(kv.get(2), 1) && kv.get(3).is_none(),
        "get returns the value, or None for a missing key",
    );

    let missing = kv.max_key(99);
    let mut empty_store = IntegerKeyValueStore::new();
    t.check(3, missing.is_none() && empty_store.max_key(0).is_none(), "max_key of a value nobody holds is None");

    kv.update(2, 5);
    let m1 = kv.max_key(1);
    let m5 = kv.max_key(5);
    t.check(
        4,
        is(m1, 1) && is(m5, 2) && is(kv.get(2), 5),
        &format!("updating a key moves it to its new value (max_key(1) falls back to 1) | Got: {:?}, {:?}", m1, m5),
    );

    kv.update(2, 1);
    kv.update(2, 1);
    let a1 = kv.max_key(1);
    let a5 = kv.max_key(5);
    t.check(
        5,
        is(a1, 2) && a5.is_none(),
        "a key moving back to a value is found again, and repeating an update changes nothing",
    );

    kv.update(-4, 1);
    kv.update(0, 1);
    let b1 = kv.max_key(1);
    t.check(6, is(b1, 2) && is(kv.get(-4), 1), "negative keys and zero are fine; the largest key still wins");

    kv = IntegerKeyValueStore::new();
    kv.update(7, 0);
    let c0 = kv.max_key(0);
    t.check(
        7,
        is(kv.get(7), 0) && is(c0, 7) && kv.get(8).is_none(),
        "a stored value of 0 is a real value, not 'missing'",
    );

    let mut test_number: u32 = 7;
    let configs: Vec<(i64, i32, i32)> = vec![(173, 6, 3), (174, 40, 5), (175, 500, 20)];
    for config in configs.iter() {
        let seed: i64 = config.0;
        let key_range: i32 = config.1;
        let value_range: i32 = config.2;
        test_number += 1;
        let mut rng = Rng::new(seed);
        let mut subject = IntegerKeyValueStore::new();
        let mut oracle: HashMap<i64, i64> = HashMap::new();
        let mut bad: Option<String> = None;
        for step in 0..5000 {
            let key: i64 = (rng.next_int(2 * key_range + 1) - key_range) as i64;
            let val: i64 = rng.next_int(value_range + 1) as i64;
            subject.update(key, val);
            oracle.insert(key, val);
            let query: i64 = rng.next_int(value_range + 2) as i64;
            let mut expected: Option<i64> = None;
            for (k, v) in oracle.iter() {
                if *v == query {
                    let better: bool = match expected {
                        None => true,
                        Some(e) => *k > e,
                    };
                    if better {
                        expected = Some(*k);
                    }
                }
            }
            let got: Option<i64> = subject.max_key(query);
            if got != expected || !is(subject.get(key), val) || subject.get(1_000_000_000i64).is_some() {
                bad = Some(format!("mismatch at step {}", step));
                break;
            }
        }
        let suffix: String = match &bad {
            None => String::new(),
            Some(s) => s.clone(),
        };
        t.check(
            test_number,
            bad.is_none(),
            &format!(
                "5000 seeded random updates and queries ({} keys, {} values) match a plain map scan | {}",
                2 * key_range + 1,
                value_range + 1,
                suffix
            ),
        );
    }

    test_number += 1;
    kv = IntegerKeyValueStore::new();
    let n: i64 = 100_000;
    for k in 0..n {
        kv.update(k, 1);
    }
    for k in 0..n {
        kv.update(k, 2);
    }
    let r1 = kv.max_key(1);
    let r2 = kv.max_key(2);
    t.check(
        test_number,
        r1.is_none() && is(r2, n - 1),
        &format!("{} keys moved from value 1 to 2: stale entries are purged lazily and the answers stay right", n),
    );

    // Extra Java case: extreme i64 keys and values (no negation trick, so i64::MIN works).
    test_number += 1;
    kv = IntegerKeyValueStore::new();
    kv.update(i64::MIN, i64::MAX);
    kv.update(i64::MAX, i64::MAX);
    kv.update(0, i64::MIN);
    let e1 = kv.max_key(i64::MAX);
    let e2 = kv.max_key(i64::MIN);
    let mut ok = is(e1, i64::MAX) && is(e2, 0);
    kv.update(i64::MAX, 0);
    let e3 = kv.max_key(i64::MAX);
    let e4 = kv.max_key(0);
    ok &= is(e3, i64::MIN) && is(e4, i64::MAX);
    t.check(test_number, ok, "extreme keys and values (i64::MIN / i64::MAX) are handled");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
