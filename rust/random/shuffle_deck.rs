// This problem was asked by Facebook.
//
// Given a function that generates perfectly random numbers between 1 and k
// (inclusive), where k is an input, write a function that shuffles a deck
// of cards represented as an array using only swaps.
//
// It should run in O(N) time.
//
// Hint: Make sure each one of the 52! permutations of the deck is equally
// likely.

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

/// Returns a perfectly random integer in [1, k], inclusive (k must be >= 1).
pub fn rand_k(rng: &mut Rng, k: i32) -> i32 {
    rng.next_int(k as u32) as i32 + 1
}

/// Shuffles the deck in place using the default `rand_k`.
pub fn shuffle_default<T>(deck: &mut [T]) {
    let mut rng = Rng::new(default_seed());
    shuffle(deck, |k: i32| rand_k(&mut rng, k));
}

/// Fisher-Yates shuffle, in place. Walking from the last index down to 1, pick a uniformly random index in
/// [0, i] (via rand_k_fn(i + 1), which returns 1..i+1) and swap it into position i. Each of the n!
/// orderings is reached by exactly one sequence of choices, so every permutation is equally likely.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1) extra (shuffles in place)
pub fn shuffle<T, F: FnMut(i32) -> i32>(deck: &mut [T], mut rand_k_fn: F) {
    let n = deck.len();
    // `i` runs n, n - 1, ..., 2 and stands for (index + 1) of the position being filled.
    let mut i = n;
    while i > 1 {
        let j = (rand_k_fn(i as i32) - 1) as usize;
        deck.swap(i - 1, j);
        i -= 1;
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

    // Deterministic trace on deck=[1,2,3,4]:
    //   i=3: randK(4) -> 4 -> j=3 -> swap(3,3) no-op -> [1,2,3,4]
    //   i=2: randK(3) -> 1 -> j=0 -> swap(2,0)        -> [3,2,1,4]
    //   i=1: randK(2) -> 2 -> j=1 -> swap(1,1) no-op  -> [3,2,1,4]
    let fixed_sequence: Vec<i32> = vec![4, 1, 2];
    let mut position: usize = 0;
    let fake_rand_k = |_k: i32| -> i32 {
        let v = fixed_sequence[position];
        position += 1;
        v
    };
    let mut deck: Vec<i32> = vec![1, 2, 3, 4];
    shuffle(&mut deck, fake_rand_k);
    let expected: Vec<i32> = vec![3, 2, 1, 4];
    t.check(
        1,
        deck == expected,
        &format!("Deterministic sequence | Expected: {:?}, Got: {:?}", expected, deck),
    );

    // Live-random path: only assert the hard invariant (it's still a permutation of the original deck).
    let mut original: Vec<i32> = Vec::new();
    for i in 1..=52 {
        original.push(i);
    }
    let mut shuffled: Vec<i32> = original.clone();
    shuffle_default(&mut shuffled);
    let mut sorted: Vec<i32> = shuffled.clone();
    sorted.sort();
    t.check(2, sorted == original, "52-card shuffle is a permutation of the original deck");

    // Edge cases: empty and single-element decks are no-ops.
    let mut empty_result: Vec<i32> = Vec::new();
    shuffle_default(&mut empty_result);
    t.check(
        3,
        empty_result.is_empty(),
        &format!("Empty deck | Expected: [], Got: {:?}", empty_result),
    );

    let mut single_result: Vec<i32> = vec![7];
    shuffle_default(&mut single_result);
    t.check(
        4,
        single_result == vec![7],
        &format!("Single-card deck | Expected: [7], Got: {:?}", single_result),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
