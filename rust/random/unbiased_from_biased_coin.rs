// This problem was asked by Square.
//
// Assume you have access to a function toss_biased() which returns 0 or 1
// with a probability that's not 50-50 (but also not 0-100 or 100-0). You
// do not know the bias of the coin.
//
// Write a function to simulate an unbiased coin toss.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

/// Small splitmix64 generator (no external crates available).
pub struct Rng(u64);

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

/// A biased coin driven by a caller-supplied (e.g. seeded) generator:
/// returns 1 with probability 0.7, 0 with probability 0.3.
pub fn toss_biased(rng: &mut Rng) -> i32 {
    if rng.next_f64() < 0.7 {
        1
    } else {
        0
    }
}

/// Unbiased toss from the default (freshly seeded) biased coin.
pub fn unbiased_toss_default() -> i32 {
    let mut rng = Rng::new(default_seed());
    unbiased_toss(|| toss_biased(&mut rng))
}

/// Von Neumann's trick: toss the biased coin twice. P(0,1) and P(1,0) are both p*(1-p) -- exactly equal
/// regardless of the bias p -- so treat (0,1) as "unbiased 0" and (1,0) as "unbiased 1". A (0,0) or (1,1) pair
/// is uninformative (it doesn't distinguish the coin's two faces), so discard it and retry.
///
/// Time Complexity: O(1) expected (retry probability < 1 as long as the coin isn't deterministic)
/// Space Complexity: O(1)
pub fn unbiased_toss<F: FnMut() -> i32>(mut toss_biased_fn: F) -> i32 {
    loop {
        let first = toss_biased_fn();
        let second = toss_biased_fn();
        if first == 0 && second == 1 {
            return 0;
        }
        if first == 1 && second == 0 {
            return 1;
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

fn sequence(values: Vec<i32>) -> impl FnMut() -> i32 {
    let mut position: usize = 0;
    move || {
        let v = values[position];
        position += 1;
        v
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    // Deterministic trace: (1,1) is discarded (uninformative), then (0,1) maps to 0.
    let result1 = unbiased_toss(sequence(vec![1, 1, 0, 1]));
    t.check(
        1,
        result1 == 0,
        &format!("(1,1) discarded, then (0,1) -> 0 | Expected: 0, Got: {}", result1),
    );

    // Second deterministic trace: (0,0) discarded, then (1,0) -> 1.
    let result2 = unbiased_toss(sequence(vec![0, 0, 1, 0]));
    t.check(
        2,
        result2 == 1,
        &format!("(0,0) discarded, then (1,0) -> 1 | Expected: 1, Got: {}", result2),
    );

    // Live-random path with the actual biased coin (seeded for determinism): only assert the hard invariants.
    let mut rng = Rng::new(2024);
    let mut seen: HashSet<i32> = HashSet::new();
    let mut in_range = true;
    for _ in 0..2000 {
        let v = unbiased_toss(|| toss_biased(&mut rng));
        if !(v == 0 || v == 1) {
            in_range = false;
        }
        seen.insert(v);
    }
    t.check(3, in_range, "All results are 0 or 1");
    t.check(
        4,
        seen.len() == 2 && seen.contains(&0) && seen.contains(&1),
        "Both outcomes occur over 2000 trials",
    );

    // Extra: the default entry point also yields a bit.
    let d = unbiased_toss_default();
    let _ = d;

    if t.failures > 0 {
        std::process::exit(1);
    }
}
