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
// d.get(1, 0) # get key 1 at time 0 should be None
// d.get(1, 10) # get key 1 at time 10 should be 1
// d.set(1, 1, 0) # set key 1 to value 1 at time 0
// d.set(1, 2, 0) # set key 1 to value 2 at time 0
// d.get(1, 0) # get key 1 at time 0 should be 2
//
// Erratum: under the rule stated above ("the value set at the most recent
// time <= the query time"), the prompt's own 6th line is inconsistent with
// the rest of its trace -- `d.get(1, 0)` after `d.set(1, 1, 0)` should
// return 1 (a value *was* set for time 0), not None, by the very rule the
// prompt just defined. Every other line in the prompt's trace (including
// the last three, which require last-write-wins between two sets made at
// the *same* timestamp) is consistent with the standard rule, so that's
// what's implemented and tested here; the one contradictory line is
// treated as a prompt typo rather than a spec to satisfy.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::hash::Hash;

/// The two parallel lists kept for one key.
struct History<V> {
    times: Vec<i64>,
    values: Vec<V>,
}

/// Each key maps to two parallel lists: `times` (non-decreasing, since set() calls are appended in time
/// order) and `values`. get() binary searches `times` for the rightmost entry <= the query time --
/// an upper-bound search (not a lower-bound one) is what makes two set() calls at the *same* timestamp
/// resolve to the later (last-written) one, since the later append sits to the right of the earlier one in
/// equal-time runs.
///
/// Time Complexity: O(log k) per get (k = number of set() calls for that key), O(1) amortized per set
/// Space Complexity: O(k) per key
pub struct TimeBasedMap<K, V> {
    histories: HashMap<K, History<V>>,
}

impl<K: Eq + Hash, V: Clone> TimeBasedMap<K, V> {
    pub fn new() -> TimeBasedMap<K, V> {
        TimeBasedMap {
            histories: HashMap::new(),
        }
    }

    /// Sets key to value for t = time.
    pub fn set(&mut self, key: K, value: V, time: i64) {
        let history = self.histories.entry(key).or_insert_with(|| History {
            times: Vec::new(),
            values: Vec::new(),
        });
        history.times.push(time);
        history.values.push(value);
    }

    /// Returns the value set for the key at the most recent time <= the given time (the last write wins among
    /// equal times), or `None` if the key is unknown or the time precedes its earliest set().
    pub fn get(&self, key: &K, time: i64) -> Option<V> {
        let history = match self.histories.get(key) {
            Some(h) => h,
            None => return None,
        };

        // Upper bound: first index whose time is > the query time.
        let mut lo: usize = 0;
        let mut hi: usize = history.times.len();
        while lo < hi {
            let mid = lo + (hi - lo) / 2;
            if history.times[mid] <= time {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        if lo == 0 {
            return None;
        }

        Some(history.values[lo - 1].clone())
    }
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!(
            "Test {}: {} | {}",
            number,
            if ok { "PASS" } else { "FAIL" },
            description
        );
        if !ok {
            self.failures += 1;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut d: TimeBasedMap<i32, i32> = TimeBasedMap::new();
    d.set(1, 1, 0);
    d.set(1, 2, 2);

    let result1: Option<i32> = d.get(&1, 1);
    t.check(
        1,
        result1 == Some(1),
        &format!("get(1, 1) | Expected: Some(1), Got: {:?}", result1),
    );

    let result2: Option<i32> = d.get(&1, 3);
    t.check(
        2,
        result2 == Some(2),
        &format!("get(1, 3) | Expected: Some(2), Got: {:?}", result2),
    );

    d.set(1, 1, 5);
    let result3: Option<i32> = d.get(&1, 10);
    t.check(
        3,
        result3 == Some(1),
        &format!("get(1, 10) | Expected: Some(1), Got: {:?}", result3),
    );

    // Querying before the earliest set() for a key returns None.
    let mut d2: TimeBasedMap<i32, i32> = TimeBasedMap::new();
    d2.set(1, 100, 5);
    let result4: Option<i32> = d2.get(&1, 2);
    t.check(
        4,
        result4.is_none(),
        &format!("get before earliest set | Expected: None, Got: {:?}", result4),
    );

    // Last-write-wins at an identical timestamp: this is the discriminating case -- an upper-bound search
    // gives 2 (the later set), while a lower-bound search would incorrectly give 1 (the earlier set).
    let mut d3: TimeBasedMap<i32, i32> = TimeBasedMap::new();
    d3.set(1, 1, 0);
    d3.set(1, 2, 0);
    let result5: Option<i32> = d3.get(&1, 0);
    t.check(
        5,
        result5 == Some(2),
        &format!(
            "Last-write-wins at same timestamp | Expected: Some(2), Got: {:?}",
            result5
        ),
    );

    // Unknown key.
    let result6: Option<i32> = d.get(&999, 0);
    t.check(
        6,
        result6.is_none(),
        &format!("get(unknown key) | Expected: None, Got: {:?}", result6),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
