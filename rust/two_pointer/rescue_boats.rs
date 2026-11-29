// This problem was asked by Glassdoor.
//
// An imminent hurricane threatens the coastal town of Codeville. If at most
// two people can fit in a rescue boat, and the maximum weight limit for a
// given boat is k, determine how many boats will be needed to save everyone.
//
// For example, given a population with weights [100, 200, 150, 80] and a boat
// limit of 200, the smallest number of boats required will be three.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

/// Java's java.util.Random linear congruential generator (same stream for the same seed).
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { seed: (seed ^ 0x5DEECE66D) & ((1u64 << 48) - 1) }
    }

    fn next_bits31(&mut self) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D).wrapping_add(0xB) & ((1u64 << 48) - 1);
        (self.seed >> 17) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if bound & (bound - 1) == 0 {
            return (((bound as i64) * (self.next_bits31() as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits31();
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
    }
}

/// Greedy with two pointers on the sorted weights. The heaviest remaining person needs a boat anyway; the best
/// partner to offer is the lightest remaining person. If even that pair is over the limit, nobody else fits
/// with this person either (everyone else is heavier than the lightest), so the heaviest goes alone. If the
/// pair fits, taking it wastes nothing: any other partner for the heaviest would be at least as heavy as the
/// lightest, and pairing the lightest with someone else could not leave the remaining people any better off.
/// So: boats += 1 each step, the heavy pointer always moves in, and the light pointer moves in too when the
/// pair fits.
///
/// Returns Err if a weight is negative or exceeds the limit (that person can never be carried), or the limit
/// is not positive while people are waiting. The input slice is not modified.
///
/// Time Complexity: O(n log n) for the sort
/// Space Complexity: O(n) for the sorted copy
pub fn min_boats(weights: &[i32], limit: i32) -> Result<i32, String> {
    for &w in weights.iter() {
        if w < 0 {
            return Err("weights must not be negative".to_string());
        }
    }
    if !weights.is_empty() {
        let max: i32 = *weights.iter().max().unwrap();
        if limit <= 0 || max > limit {
            return Err("someone is too heavy for any boat".to_string());
        }
    }

    let mut ordered: Vec<i32> = weights.to_vec();
    ordered.sort();
    let mut light: i64 = 0;
    let mut heavy: i64 = ordered.len() as i64 - 1;
    let mut boats: i32 = 0;
    while light <= heavy {
        if light < heavy && (ordered[light as usize] as i64) + (ordered[heavy as usize] as i64) <= (limit as i64) {
            light += 1;
        }
        heavy -= 1;
        boats += 1;
    }
    Ok(boats)
}

/// Independent oracle: bitmask DP over every group of people, for small populations.
pub fn min_boats_by_subsets(weights: &[i32], limit: i32) -> i32 {
    let n: usize = weights.len();
    let mut best: Vec<i32> = vec![n as i32; 1usize << n];
    best[0] = 0;
    for mask in 1usize..(1usize << n) {
        let first: usize = mask.trailing_zeros() as usize;
        let rest: usize = mask & !(1usize << first);
        best[mask] = best[rest] + 1; // the first person rides alone
        for j in (first + 1)..n {
            if ((rest >> j) & 1) == 1 && (weights[first] as i64) + (weights[j] as i64) <= (limit as i64) {
                let candidate: i32 = best[rest & !(1usize << j)] + 1;
                if candidate < best[mask] {
                    best[mask] = candidate;
                }
            }
        }
    }
    best[(1usize << n) - 1]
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

fn show_list(items: &[String]) -> String {
    format!("[{}]", items.join(", "))
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: i32 = min_boats(&[100, 200, 150, 80], 200).unwrap_or(-1);
    t.check(1, result == 3, &format!("prompt example | Expected: 3, Got: {}", result));

    let weight_lists: Vec<Vec<i32>> = vec![
        vec![],
        vec![50],
        vec![100, 100],
        vec![100, 101],
        vec![60, 60, 60],
        vec![10, 10, 10, 10],
        vec![1, 2, 3, 4, 5],
        vec![3, 5, 3, 4],
        vec![0, 0, 0],
        vec![5, 5, 5, 5],
    ];
    let limits: Vec<i32> = vec![100, 100, 200, 200, 100, 100, 5, 5, 1, 10];
    let expecteds: Vec<i32> = vec![0, 1, 1, 2, 3, 2, 3, 4, 2, 2];
    // notes: [60,60,60] no two fit together; [10,10,10,10] at most TWO per boat however light;
    // [1,2,3,4,5] is (1,4), (2,3), (5)
    let mut test_number: u32 = 1;
    for i in 0..weight_lists.len() {
        test_number += 1;
        result = min_boats(&weight_lists[i], limits[i]).unwrap_or(-1);
        t.check(
            test_number,
            result == expecteds[i],
            &format!(
                "weights={:?}, limit={} | Expected: {}, Got: {}",
                weight_lists[i], limits[i], expecteds[i], result
            ),
        );
    }

    test_number += 1;
    let mut errors: Vec<String> = Vec::new();
    let bad_weights: Vec<Vec<i32>> = vec![vec![300], vec![5, -1], vec![5]];
    let bad_limits: Vec<i32> = vec![200, 10, 0];
    for i in 0..bad_weights.len() {
        if min_boats(&bad_weights[i], bad_limits[i]).is_ok() {
            errors.push(format!("{:?}, {}", bad_weights[i], bad_limits[i]));
        }
    }
    t.check(
        test_number,
        errors.is_empty(),
        &format!(
            "too-heavy, negative and zero-limit cases raise an error (Java: IllegalArgumentException) | Accepted: {}",
            show_list(&errors)
        ),
    );

    test_number += 1;
    let original: Vec<i32> = vec![100, 200, 150, 80];
    let _ = min_boats(&original, 200);
    t.check(
        test_number,
        original == vec![100, 200, 150, 80],
        "the input array is not reordered",
    );

    test_number += 1;
    let mut rng = Rng::new(111);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..1500 {
        let limit: i32 = rng.next_int(15) + 1;
        let len = rng.next_int(11) as usize;
        let mut weights: Vec<i32> = Vec::new();
        for _ in 0..len {
            weights.push(rng.next_int(limit + 1));
        }
        let fast: i32 = min_boats(&weights, limit).unwrap_or(-1);
        if fast != min_boats_by_subsets(&weights, limit) {
            bad.push(format!("{:?}, {}", weights, limit));
        }
    }
    let shown_len = std::cmp::min(2, bad.len());
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "1500 seeded random populations match the exhaustive subset DP | Bad: {}",
            show_list(&bad[0..shown_len])
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
