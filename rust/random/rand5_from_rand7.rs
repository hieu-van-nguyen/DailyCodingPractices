// This problem was asked by Two Sigma.
//
// Using a function rand7() that returns an integer from 1 to 7 (inclusive)
// with uniform probability, implement a function rand5() that returns an
// integer from 1 to 5 (inclusive).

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

/// The given primitive: a uniform integer from 1 to 7 (inclusive).
pub fn rand7() -> i32 {
    (global_next_u64() % 7) as i32 + 1
}

/// `rand5_with` on top of the built-in `rand7()`.
pub fn rand5() -> i32 {
    rand5_with(|| rand7())
}

/// Rejection sampling: 1..7 doesn't divide evenly into 5 equal buckets, so reject any draw above 5 and
/// retry -- the remaining 1..5 values are exactly uniform.
///
/// Time Complexity: O(1) expected (rejection probability 2/7 per try)
/// Space Complexity: O(1)
pub fn rand5_with<F: FnMut() -> i32>(mut rand7_fn: F) -> i32 {
    loop {
        let num: i32 = rand7_fn();
        if num <= 5 {
            return num;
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

    // Deterministic trace: the sequence must START with a rejected value (6 or 7) so the retry branch is
    // actually exercised, not skipped.
    let result: i32 = rand5_with(sequence(vec![7, 6, 3]));
    t.check(
        1,
        result == 3,
        &format!(
            "Deterministic sequence (7, 6 rejected, then 3) | Expected: 3, Got: {}",
            result
        ),
    );

    // A sequence with no rejections at all.
    let result2: i32 = rand5_with(sequence(vec![5]));
    t.check(
        2,
        result2 == 5,
        &format!("No rejection needed | Expected: 5, Got: {}", result2),
    );

    // Live-random path (seeded here): only assert hard invariants -- range and that every value 1-5 is
    // eventually seen -- never a distribution claim.
    let mut rng = Rng::new(57);
    let mut seen: [u32; 6] = [0; 6];
    let mut in_range = true;
    for _ in 0..5000 {
        let v: i32 = rand5_with(|| (rng.next_int(7) as i32) + 1);
        in_range = in_range && 1 <= v && v <= 5;
        if v >= 1 && v <= 5 {
            seen[v as usize] += 1;
        }
    }
    let mut all_seen = true;
    for v in 1..=5 {
        all_seen = all_seen && seen[v] > 0;
    }
    t.check(3, in_range, "All results within [1, 5]");
    t.check(4, all_seen, "All values 1-5 appeared at least once");

    // Extra: the default rand7() source stays in range, and every accepted input maps to itself.
    let mut default_in_range = true;
    for _ in 0..2000 {
        let v: i32 = rand5();
        default_in_range = default_in_range && 1 <= v && v <= 5;
    }
    let mut identity = true;
    for v in 1..=5 {
        identity = identity && rand5_with(sequence(vec![v])) == v;
    }
    t.check(
        5,
        default_in_range && identity,
        "default rand7() source yields values in [1, 5]; inputs 1-5 are accepted unchanged",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
