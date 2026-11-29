// This problem was asked by Google.
//
// Given an integer n and a list of integers l, write a function that
// randomly generates a number from 0 to n-1 that isn't in l (uniform).

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeSet, HashSet};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

/// Small splitmix64 generator (no external crates available).
struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    /// Uniform-ish integer in [0, bound); bound must be > 0.
    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 32) % (bound as u64)) as u32
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / ((1u64 << 53) as f64)
    }
}

static SEED_COUNTER: AtomicU64 = AtomicU64::new(0);

/// A fresh, different seed on every call (stands in for Java's ThreadLocalRandom).
fn default_seed() -> u64 {
    let nanos: u64 = match SystemTime::now().duration_since(UNIX_EPOCH) {
        Ok(d) => d.as_nanos() as u64,
        Err(_) => 12345,
    };
    nanos ^ SEED_COUNTER.fetch_add(0x9E37_79B9_7F4A_7C15, Ordering::Relaxed)
}

/// Uses a freshly seeded generator drawing uniformly from [0, n - 1].
pub fn rand_excluding(n: i32, excluded: &[i32]) -> Result<i32, String> {
    let mut rng = Rng::new(default_seed());
    // The closure is only called after the validity check, so n > 0 here.
    rand_excluding_with(n, excluded, || rng.next_int(n as u32) as i32)
}

/// Rejection sampling: draw uniformly from [0, n - 1] and retry whenever the draw lands in the excluded set.
/// Every allowed value has equal probability of being accepted on each try, so the conditional distribution
/// over accepted draws is exactly uniform over the allowed values.
///
/// Requires at least one value in [0, n - 1] to not be excluded, or the retry loop would never terminate.
/// As in the Python version the check is on the number of distinct excluded values: if it is at least n,
/// an Err is returned (even if some excluded values lie outside [0, n - 1]).
/// `rand_fn` replaces the default uniform draw, for deterministic tests.
///
/// Time Complexity: O(1) expected (amortized over the n / (n - |excluded|) expected tries), after an
/// O(|excluded|) set conversion
/// Space Complexity: O(|excluded|)
pub fn rand_excluding_with<F: FnMut() -> i32>(
    n: i32,
    excluded: &[i32],
    mut rand_fn: F,
) -> Result<i32, String> {
    let excluded_set: HashSet<i32> = excluded.iter().cloned().collect();
    if (excluded_set.len() as i64) >= (n as i64) {
        return Err("every value in [0, n - 1] is excluded; no valid draw exists".to_string());
    }

    loop {
        let candidate = rand_fn();
        if !excluded_set.contains(&candidate) {
            return Ok(candidate);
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

/// A supplier replaying the given values in order (panics once they run out, like Java's NoSuchElementException).
fn sequence(values: Vec<i32>) -> impl FnMut() -> i32 {
    let mut position: usize = 0;
    move || {
        if position >= values.len() {
            panic!("no more values");
        }
        let v = values[position];
        position += 1;
        v
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    // Deterministic trace: the fixture must START with an excluded value so the rejection/retry branch is
    // actually exercised.
    let result1 = rand_excluding_with(5, &[2, 4], sequence(vec![2, 4, 1])).unwrap_or(-1);
    t.check(
        1,
        result1 == 1,
        &format!("Rejects 2, 4, then accepts 1 | Expected: 1, Got: {}", result1),
    );

    // No rejection needed.
    let result2 = rand_excluding_with(5, &[0, 1], sequence(vec![3])).unwrap_or(-1);
    t.check(
        2,
        result2 == 3,
        &format!("No rejection needed | Expected: 3, Got: {}", result2),
    );

    // Live-random path: only assert hard invariants -- range, never in the excluded list, and every allowed
    // value eventually appears (the latter with a seeded generator).
    let excluded: Vec<i32> = vec![1, 3];
    let mut in_range = true;
    let mut never_excluded = true;
    for _ in 0..2000 {
        let v = rand_excluding(5, &excluded).unwrap_or(-1);
        if !(0 <= v && v < 5) {
            in_range = false;
        }
        if excluded.contains(&v) {
            never_excluded = false;
        }
    }
    let mut rng = Rng::new(2024);
    let mut results: BTreeSet<i32> = BTreeSet::new();
    for _ in 0..2000 {
        let v = rand_excluding_with(5, &excluded, || rng.next_int(5) as i32).unwrap_or(-1);
        results.insert(v);
    }
    let expected_results: BTreeSet<i32> = vec![0, 2, 4].into_iter().collect();
    t.check(3, in_range, "All results within [0, n-1]");
    t.check(4, never_excluded, "No result is ever in the excluded list");
    t.check(
        5,
        results == expected_results,
        &format!("All allowed values appeared at least once | Got: {:?}", results),
    );

    // Every value excluded -> no valid draw exists, should raise.
    let raised = rand_excluding(3, &[0, 1, 2]).is_err();
    t.check(6, raised, "All values excluded raises an error (IllegalArgumentException)");

    // Extra: duplicates in the list count once; n <= 0 has no valid draw either.
    let duplicates_ok = match rand_excluding_with(3, &[0, 0, 0, 1, 1], sequence(vec![0, 1, 2])) {
        Ok(v) => v == 2,
        Err(_) => false,
    };
    let zero_raises = rand_excluding(0, &[]).is_err();
    t.check(
        7,
        duplicates_ok && zero_raises,
        "duplicate excluded values count once; n = 0 raises an error (IllegalArgumentException)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
