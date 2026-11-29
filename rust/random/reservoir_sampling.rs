// This problem was asked by Facebook.
//
// Given a stream of elements too large to store in memory, pick a random
// element from the stream with uniform probability.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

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

/// Uses a freshly seeded random generator.
pub fn reservoir_sample_default<T, I: Iterator<Item = T>>(stream: I) -> Option<T> {
    let mut rng = Rng::new(default_seed());
    reservoir_sample(stream, &mut rng)
}

/// Reservoir sampling (k=1): keep the first element as the current pick, then for each subsequent i-th
/// element (1-indexed), replace the pick with probability 1/i. This consumes the stream in a single pass and
/// never holds more than one element at a time.
///
/// An empty stream returns None.
///
/// Time Complexity: O(n), one pass over the stream
/// Space Complexity: O(1)
pub fn reservoir_sample<T, I: Iterator<Item = T>>(stream: I, rng: &mut Rng) -> Option<T> {
    let mut chosen: Option<T> = None;
    let mut i: u32 = 0;

    for item in stream {
        i += 1;
        if rng.next_int(i) == 0 {
            // probability 1/i (Python: randint(1, i) == 1)
            chosen = Some(item);
        }
    }

    chosen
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

/// A true one-pass generator: elements are produced on demand and never stored.
struct Generator {
    next: i32,
}

impl Iterator for Generator {
    type Item = i32;

    fn next(&mut self) -> Option<i32> {
        if self.next >= 1000 {
            return None;
        }
        let v = self.next;
        self.next += 1;
        Some(v)
    }
}

fn main() {
    let mut t = Tester { failures: 0 };
    let mut rng = Rng::new(7);

    // Test 1: single-element stream always returns that element.
    let single: Vec<i32> = vec![42];
    let mut result: Option<i32> = reservoir_sample(single.into_iter(), &mut rng);
    t.check(1, result == Some(42), &format!("Expected: 42, Got: {:?}", result));

    // Test 2: empty stream returns None.
    let empty: Vec<i32> = Vec::new();
    result = reservoir_sample(empty.into_iter(), &mut rng);
    t.check(2, result.is_none(), &format!("Expected: None, Got: {:?}", result));

    // Test 3: uniformity check over many trials. Each of the 5 elements should be picked roughly 1/5 of the
    // time; allow generous slack since this is a randomized statistical test, not an exact one.
    let population: Vec<i32> = vec![0, 1, 2, 3, 4];
    let trials: usize = 20_000;
    let mut counts: Vec<usize> = vec![0; population.len()];
    for _ in 0..trials {
        let picked = reservoir_sample(population.clone().into_iter(), &mut rng).unwrap_or(0);
        counts[picked as usize] += 1;
    }
    let expected_share: f64 = trials as f64 / population.len() as f64;
    let mut within_tolerance = true;
    for &count in counts.iter() {
        let dev = (count as f64 - expected_share).abs() / expected_share;
        if !(dev < 0.15) {
            within_tolerance = false;
        }
    }
    t.check(
        3,
        within_tolerance,
        &format!("Counts: {:?} | Expected each near: {:.0}", counts, expected_share),
    );

    // Test 4: works with a true one-pass generator (not just a list iterator): elements are produced on
    // demand and never stored.
    let generator = Generator { next: 0 };
    result = reservoir_sample(generator, &mut rng);
    let in_range = match result {
        Some(v) => 0 <= v && v < 1000,
        None => false,
    };
    t.check(4, in_range, &format!("Got: {:?} (expected in [0, 1000))", result));

    // Extra: the default (freshly seeded) generator also returns a member of the stream.
    let from_default: Option<i32> = reservoir_sample_default(population.clone().into_iter());
    let is_member = match from_default {
        Some(v) => population.contains(&v),
        None => false,
    };
    t.check(
        5,
        is_member,
        &format!("default generator returns a stream element | Got: {:?}", from_default),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
