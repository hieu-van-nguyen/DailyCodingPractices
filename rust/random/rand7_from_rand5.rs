// This problem was asked by Two Sigma.
//
// Using a function rand5() that returns an integer from 1 to 5 (inclusive)
// with uniform probability, implement a function rand7() that returns an
// integer from 1 to 7 (inclusive).

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

/// Small in-file pseudo random generator (splitmix64), standing in for java.util.Random.
pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    pub fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    /// Uniform-ish integer in [0, bound); bound must be positive.
    pub fn next_int(&mut self, bound: u32) -> u32 {
        (self.next_u64() % (bound as u64)) as u32
    }
}

static CALLS: AtomicU64 = AtomicU64::new(0);

/// A process-wide source of randomness (stands in for ThreadLocalRandom): every call mixes the clock with a
/// call counter, so successive calls differ even when the clock does not tick.
fn global_next_u64() -> u64 {
    let counter: u64 = CALLS.fetch_add(1, Ordering::Relaxed);
    let nanos: u64 = match SystemTime::now().duration_since(UNIX_EPOCH) {
        Ok(d) => d.as_nanos() as u64,
        Err(_) => 12345,
    };
    let mut rng = Rng::new(nanos ^ counter.wrapping_mul(0xD6E8FEB86659FD93));
    rng.next_u64();
    rng.next_u64()
}

/// The given primitive: a uniform integer from 1 to 5 (inclusive).
pub fn rand5() -> i32 {
    (global_next_u64() % 5) as i32 + 1
}

/// `rand7_with` on top of the built-in `rand5()`.
pub fn rand7() -> i32 {
    rand7_with(|| rand5())
}

/// Combine two independent rand5() calls into a uniformly random integer in [1, 25]:
/// (rand5() - 1) * 5 + rand5() covers 1..25 with each value equally likely. Reject values above 21 (the
/// largest multiple of 7 that fits in the range) and resample, so the remaining 1..21 values map onto 1..7
/// with exactly uniform probability -- no bias, just an unbounded (but geometrically fast-terminating)
/// number of retries.
///
/// Time Complexity: O(1) expected (rejection probability 4/25 per try)
/// Space Complexity: O(1)
pub fn rand7_with<F: FnMut() -> i32>(mut rand5_fn: F) -> i32 {
    loop {
        let first: i32 = rand5_fn();
        let second: i32 = rand5_fn();
        let num: i32 = (first - 1) * 5 + second;
        if num <= 21 {
            return (num - 1) % 7 + 1;
        }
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

/// A supplier replaying the given values in order (panics once they run out, like the Java
/// NoSuchElementException; the tests never run out).
fn sequence(values: Vec<i32>) -> impl FnMut() -> i32 {
    let mut position: usize = 0;
    move || {
        if position >= values.len() {
            panic!("no more values");
        }
        let v: i32 = values[position];
        position += 1;
        v
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let trials: u32 = 10000;
    let mut rng = Rng::new(75);
    let mut in_range = true;
    let mut seen: [bool; 8] = [false; 8];
    for _ in 0..trials {
        let v: i32 = rand7_with(|| (rng.next_int(5) as i32) + 1);
        in_range = in_range && 1 <= v && v <= 7;
        if v >= 1 && v <= 7 {
            seen[v as usize] = true;
        }
    }
    let mut all_seen = true;
    for v in 1..=7 {
        all_seen = all_seen && seen[v];
    }
    t.check(1, in_range, &format!("All {} results within [1, 7]", trials));
    t.check(2, all_seen, "All values 1-7 appeared at least once");

    // Deterministic check: feed a fixed cycle of rand5() outputs and confirm the mapping/rejection logic
    // behaves as designed. The first pair produces a value above the rejection threshold, forcing a retry;
    // the second pair is then the one actually mapped to a result.
    let result: i32 = rand7_with(sequence(vec![
        5, 5, // (5-1)*5+5 = 25 -> rejected (>21), retry
        5, 1, // (5-1)*5+1 = 21 -> maps to (21-1)%7+1 = 7
    ]));
    t.check(
        3,
        result == 7,
        &format!("Deterministic sequence | Expected: 7, Got: {}", result),
    );

    // Extra: exhaustively enumerate all 25 equally likely pairs; the 21 accepted ones must hit each of
    // 1..7 exactly three times (exact uniformity), and the 4 others are rejected.
    let mut hits: [u32; 8] = [0; 8];
    let mut rejected: u32 = 0;
    for a in 1..=5 {
        for b in 1..=5 {
            let num: i32 = (a - 1) * 5 + b;
            if num <= 21 {
                let r: i32 = rand7_with(sequence(vec![a, b]));
                hits[r as usize] += 1;
            } else {
                rejected += 1;
            }
        }
    }
    let mut uniform = rejected == 4;
    for v in 1..=7 {
        uniform = uniform && hits[v] == 3;
    }
    t.check(
        4,
        uniform,
        "enumerating all 25 pairs: 21 accepted, each of 1-7 exactly 3 times, 4 rejected",
    );

    let mut default_in_range = true;
    for _ in 0..2000 {
        let v: i32 = rand7();
        default_in_range = default_in_range && 1 <= v && v <= 7;
    }
    t.check(
        5,
        default_in_range,
        "default rand5() source yields values in [1, 7]",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
