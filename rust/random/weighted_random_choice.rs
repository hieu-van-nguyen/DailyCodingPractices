// This problem was asked by Triplebyte.
//
// You are given n numbers as well as n probabilities that sum up to 1.
// Write a function to generate one of the numbers with its corresponding
// probability.
//
// For example, given the numbers [1, 2, 3, 4] and probabilities
// [0.1, 0.5, 0.2, 0.2], your function should return 1 10% of the time, 2
// 50% of the time, and 3 and 4 20% of the time.
//
// You can generate random numbers between 0 and 1 uniformly

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;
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

    /// Uniform f64 in [0, 1).
    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / ((1u64 << 53) as f64)
    }
}

static SEED_COUNTER: AtomicU64 = AtomicU64::new(0);

/// A fresh, different seed on every call (stands in for Math.random()).
fn default_seed() -> u64 {
    let nanos: u64 = match SystemTime::now().duration_since(UNIX_EPOCH) {
        Ok(d) => d.as_nanos() as u64,
        Err(_) => 12345,
    };
    nanos ^ SEED_COUNTER.fetch_add(0x9E37_79B9_7F4A_7C15, Ordering::Relaxed)
}

/// A chooser holding the cumulative distribution; call `get()` for each draw.
pub struct WeightedChooser<T: Clone, U: FnMut() -> f64> {
    values: Vec<T>,
    cumulative: Vec<f64>,
    uniform: U,
}

impl<T: Clone, U: FnMut() -> f64> WeightedChooser<T, U> {
    /// One weighted draw: O(log n) binary search over the cumulative sums.
    pub fn get(&mut self) -> T {
        let u: f64 = (self.uniform)();
        let mut lo: usize = 0;
        let mut hi: usize = self.cumulative.len();
        while lo < hi {
            // first index whose cumulative sum is greater than u
            let mid = (lo + hi) / 2;
            if self.cumulative[mid] > u {
                hi = mid;
            } else {
                lo = mid + 1;
            }
        }
        let last = self.values.len() - 1;
        let idx = if lo < last { lo } else { last };
        self.values[idx].clone()
    }
}

/// Builds a chooser driven by a freshly seeded uniform generator (stands in for Math.random()).
pub fn make_weighted_chooser_default<T: Clone>(
    numbers: &[T],
    probabilities: &[f64],
) -> Result<WeightedChooser<T, Box<dyn FnMut() -> f64>>, String> {
    let mut rng = Rng::new(default_seed());
    let uniform: Box<dyn FnMut() -> f64> = Box::new(move || rng.next_f64());
    make_weighted_chooser(numbers, probabilities, uniform)
}

/// Builds the cumulative distribution once, so each draw is a binary search: with probabilities
/// [0.1, 0.5, 0.2, 0.2] the cumulative sums are [0.1, 0.6, 0.8, 1.0], and a uniform draw u in [0, 1) belongs to
/// the first bucket whose cumulative sum is greater than u.
///
/// Boundary rule: an upper-bound search (Python's bisect_right) means a draw landing exactly on a cumulative
/// value belongs to the NEXT bucket, so each bucket is the half-open interval [previous_sum, sum). That matches
/// the uniform generator's own [0, 1) range and gives every bucket exactly its probability. The final index is
/// clamped in case floating-point error leaves the last cumulative sum a hair below 1.0.
///
/// `uniform` is injectable so tests can supply exact draws.
///
/// Returns Err if the lengths differ (or are empty), a probability is negative,
/// or the probabilities don't sum to 1 (within 1e-9).
///
/// Time Complexity: O(n) to build, O(log n) per draw
/// Space Complexity: O(n)
pub fn make_weighted_chooser<T: Clone, U: FnMut() -> f64>(
    numbers: &[T],
    probabilities: &[f64],
    uniform: U,
) -> Result<WeightedChooser<T, U>, String> {
    if numbers.len() != probabilities.len() || numbers.is_empty() {
        return Err("numbers and probabilities must be non-empty and the same length".to_string());
    }
    let mut total: f64 = 0.0;
    for &p in probabilities.iter() {
        if p < 0.0 {
            return Err("probabilities must be non-negative".to_string());
        }
        total += p;
    }
    if (total - 1.0).abs() > 1e-9 {
        return Err("probabilities must sum to 1".to_string());
    }

    let mut cumulative: Vec<f64> = Vec::new();
    let mut running: f64 = 0.0;
    for &p in probabilities.iter() {
        running += p;
        cumulative.push(running);
    }
    let values: Vec<T> = numbers.to_vec();

    Ok(WeightedChooser {
        values,
        cumulative,
        uniform,
    })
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

fn draws(values: Vec<f64>) -> impl FnMut() -> f64 {
    let mut position: usize = 0;
    move || {
        let v = values[position];
        position += 1;
        v
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let numbers: Vec<i32> = vec![1, 2, 3, 4];
    let probabilities: Vec<f64> = vec![0.1, 0.5, 0.2, 0.2];

    // Exact bucket edges: [0, .1)->1, [.1, .6)->2, [.6, .8)->3, [.8, 1)->4.
    let edge_draws: Vec<f64> = vec![0.0, 0.05, 0.0999, 0.1, 0.3, 0.5999, 0.6, 0.7, 0.8, 0.95, 0.999999];
    let expected: Vec<i32> = vec![1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4];
    let mut got: Vec<i32> = Vec::new();
    match make_weighted_chooser(&numbers, &probabilities, draws(edge_draws.clone())) {
        Ok(mut choose) => {
            for _ in 0..edge_draws.len() {
                got.push(choose.get());
            }
        }
        Err(_) => {}
    }
    t.check(
        1,
        got == expected,
        &format!(
            "bucket edges incl. exact 0.1 -> 2 | Expected: {:?}, Got: {:?}",
            expected, got
        ),
    );

    // Floating point: 0.1 + 0.2 + 0.7 may sum to slightly off 1.0; a draw just under 1 must still land in the
    // last bucket, not overflow.
    let abc: Vec<&str> = vec!["a", "b", "c"];
    let sloppy_pick: String = match make_weighted_chooser(&abc, &[0.1, 0.2, 0.7], || 0.9999999999999999) {
        Ok(mut sloppy) => sloppy.get().to_string(),
        Err(_) => String::new(),
    };
    t.check(2, sloppy_pick == "c", "draw just below 1.0 resolves to the last bucket");

    let only: Vec<&str> = vec!["only"];
    let single_pick: String = match make_weighted_chooser(&only, &[1.0], || 0.5) {
        Ok(mut single) => single.get().to_string(),
        Err(_) => String::new(),
    };
    t.check(3, single_pick == "only", "single outcome");

    let xyz: Vec<&str> = vec!["x", "y", "z"];
    let mut zero_got: Vec<String> = Vec::new();
    match make_weighted_chooser(&xyz, &[0.5, 0.0, 0.5], draws(vec![0.0, 0.49, 0.5, 0.99])) {
        Ok(mut zero_weight) => {
            for _ in 0..4 {
                zero_got.push(zero_weight.get().to_string());
            }
        }
        Err(_) => {}
    }
    let zero_expected: Vec<String> = vec![
        "x".to_string(),
        "x".to_string(),
        "z".to_string(),
        "z".to_string(),
    ];
    t.check(
        4,
        zero_got == zero_expected,
        &format!("zero-probability outcome is never chosen | Got: {:?}", zero_got),
    );

    let bad_names: Vec<&str> = vec![
        "lengths differ",
        "does not sum to 1",
        "negative probability",
        "empty",
    ];
    let one_two: Vec<i32> = vec![1, 2];
    let empty_numbers: Vec<i32> = Vec::new();
    let empty_probs: Vec<f64> = Vec::new();
    let bad_results: Vec<bool> = vec![
        make_weighted_chooser(&one_two, &[1.0], || 0.5).is_err(),
        make_weighted_chooser(&one_two, &[0.5, 0.6], || 0.5).is_err(),
        make_weighted_chooser(&one_two, &[1.5, -0.5], || 0.5).is_err(),
        make_weighted_chooser(&empty_numbers, &empty_probs, || 0.5).is_err(),
    ];
    let mut number: u32 = 4;
    for i in 0..bad_results.len() {
        number += 1;
        t.check(
            number,
            bad_results[i],
            &format!("{} raises an error (IllegalArgumentException)", bad_names[i]),
        );
    }

    // Live-random sanity with a seeded generator: only hard invariants (every result is one of the numbers,
    // and all four appear) -- no frequency assertions.
    number += 1;
    let mut rng = Rng::new(99);
    let mut results: BTreeSet<i32> = BTreeSet::new();
    match make_weighted_chooser(&numbers, &probabilities, || rng.next_f64()) {
        Ok(mut live) => {
            for _ in 0..2000 {
                results.insert(live.get());
            }
        }
        Err(_) => {}
    }
    let all_numbers: BTreeSet<i32> = numbers.iter().cloned().collect();
    t.check(
        number,
        results == all_numbers,
        "seeded live draws only produce the given numbers, all of them appear",
    );

    // Extra (not numbered in Java): the default constructor builds a working chooser.
    if let Ok(mut d) = make_weighted_chooser_default(&numbers, &probabilities) {
        let v = d.get();
        let _ = v;
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
