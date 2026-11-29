// This problem was asked by Snapchat.
//
// You are given an array of length N, where each element i represents the
// number of ways we can produce i units of change. For example, [1, 0, 1, 1,
// 2] would indicate that there is only one way to make 0, 2, or 3 units, and
// two ways of making 4 units.
//
// Given such an array, determine the denominations that must be in use. In
// the case above, for example, there must be coins with value 2, 3, and 4

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// The forward direction: ways[i] = number of combinations of the coins (each usable any number of times,
/// order not mattering) that sum to i, for i = 0..n-1. Classic unbounded coin-change counting. For n below 1
/// the result is still `[1]`. Coins must be positive; counts that overflow an i64 give `Err`.
///
/// Time Complexity: O(coins * n)
/// Space Complexity: O(n)
pub fn ways_from_coins(coins: &[i32], n: usize) -> Result<Vec<i64>, String> {
    let size: usize = if n > 1 { n } else { 1 };
    let mut ways: Vec<i64> = vec![0; size];
    ways[0] = 1;
    for &coin in coins {
        if coin < 1 {
            return Err("coins must be positive".to_string());
        }
        let c = coin as usize;
        let mut amount = c;
        while amount < n {
            match ways[amount].checked_add(ways[amount - c]) {
                Some(v) => ways[amount] = v,
                None => return Err("arithmetic overflow".to_string()),
            }
            amount += 1;
        }
    }
    Ok(ways)
}

/// Runs the coin-change DP in reverse. Keep `current`, the ways array produced by the coins found so far
/// (starting with only 'one way to make 0'). Sweep amounts upwards; at amount i:
/// - if current[i] == ways[i], no coin of value i is needed;
/// - if current[i] < ways[i], the shortfall can only be explained by a coin worth exactly i (it adds one
///   way to make i: the coin by itself), so i is a denomination: add it to `current` with the usual
///   unbounded update;
/// - if current[i] > ways[i], no set of coins fits: `Err`.
///
/// Smaller coins are always settled before larger amounts are examined, so each decision is forced. At the end
/// `current` must equal `ways` exactly (e.g. a shortfall of 2 at one amount is impossible: a single
/// new coin only adds 1), otherwise `Err`.
///
/// The denominations of a valid array are unique. For [1, 0, 1, 1, 2] the answer is [2, 3, 4]. ways[0] must
/// be 1 (one way, using no coins), and the array must not be empty (or None). A count that would overflow an
/// i64 can never equal the (i64) target, so it is reported as an invalid array as well.
///
/// Time Complexity: O(N * D), D = number of denominations found (at most N)
/// Space Complexity: O(N)
pub fn recover_denominations(ways: Option<&[i64]>) -> Result<Vec<i32>, String> {
    let ways: &[i64] = match ways {
        Some(w) => w,
        None => {
            return Err("ways[0] must be 1: there is exactly one way to make 0".to_string());
        }
    };
    if ways.is_empty() || ways[0] != 1 {
        return Err("ways[0] must be 1: there is exactly one way to make 0".to_string());
    }
    for &w in ways {
        if w < 0 {
            return Err("counts must be non-negative integers".to_string());
        }
    }
    let n = ways.len();
    let mut current: Vec<i64> = vec![0; n];
    current[0] = 1;
    let mut coins: Vec<i32> = Vec::new();
    for amount in 1..n {
        if current[amount] > ways[amount] {
            return Err(format!(
                "no coin set gives {} ways to make {}",
                ways[amount], amount
            ));
        }
        if current[amount] < ways[amount] {
            coins.push(amount as i32);
            for total in amount..n {
                match current[total].checked_add(current[total - amount]) {
                    Some(v) => current[total] = v,
                    None => {
                        return Err(
                            "the array is not the ways-to-make-change of any set of coins".to_string(),
                        );
                    }
                }
            }
        }
    }
    if current.as_slice() != ways {
        return Err("the array is not the ways-to-make-change of any set of coins".to_string());
    }
    Ok(coins)
}

/// Independent oracle for small arrays: try every subset of the values 1..N-1 as a coin set, compute its ways
/// array going forward, and return the subsets that match (there is at most one).
pub fn denominations_by_subsets(ways: &[i64]) -> Vec<Vec<i32>> {
    let n = ways.len();
    let mut matches: Vec<Vec<i32>> = Vec::new();
    let values: usize = if n > 1 { n - 1 } else { 0 };
    let limit: u32 = 1u32 << values;
    let mut mask: u32 = 0;
    while mask < limit {
        let mut coins: Vec<i32> = Vec::new();
        for bit in 0..values {
            if (mask & (1u32 << bit)) != 0 {
                coins.push((bit + 1) as i32);
            }
        }
        if let Ok(forward) = ways_from_coins(&coins, n) {
            if forward.as_slice() == ways {
                matches.push(coins);
            }
        }
        mask += 1;
    }
    matches
}

// --- Test Suite ---

struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }

    fn shuffle(&mut self, v: &mut Vec<i32>) {
        let mut i = v.len();
        while i > 1 {
            let j = self.next_int(i);
            v.swap(i - 1, j);
            i -= 1;
        }
    }
}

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

fn rec(w: &[i64]) -> Result<Vec<i32>, String> {
    recover_denominations(Some(w))
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt: Vec<i32> = rec(&[1, 0, 1, 1, 2]).unwrap();
    t.check(
        1,
        prompt == vec![2, 3, 4],
        &format!("prompt example | Expected: [2, 3, 4], Got: {:?}", prompt),
    );
    let forward_prompt: Vec<i64> = ways_from_coins(&[2, 3, 4], 5).unwrap();
    t.check(
        2,
        forward_prompt == vec![1i64, 0, 1, 1, 2],
        "going forward from [2, 3, 4] gives the prompt's array back",
    );

    let ways_cases: Vec<Vec<i64>> = vec![
        vec![1],
        vec![1, 1],
        vec![1, 1, 1, 1, 1], // only pennies: one way to make anything
        vec![1, 1, 2, 2, 3, 3],
        vec![1, 0, 1, 0, 1, 0, 1],
        vec![1, 1, 2, 3, 4, 5, 7, 8, 10, 12, 14], // partitions into parts of size at most 3
    ];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![],
        vec![1],
        vec![1],
        vec![1, 2],
        vec![2],
        vec![1, 2, 3],
    ];
    let mut number: u32 = 2;
    for i in 0..ways_cases.len() {
        number += 1;
        let result: Vec<i32> = rec(&ways_cases[i]).unwrap();
        let forward: Vec<i64> = ways_from_coins(&result, ways_cases[i].len()).unwrap();
        t.check(
            number,
            result == expecteds[i] && forward == ways_cases[i],
            &format!(
                "ways={:?} | Expected: {:?}, Got: {:?}",
                ways_cases[i], expecteds[i], result
            ),
        );
    }

    number += 1;
    // The Python case [1, 0.5] (a non-integer count) cannot be expressed with i64; None stands in for it.
    let invalid: Vec<Option<Vec<i64>>> = vec![
        Some(vec![]),
        Some(vec![0]),
        Some(vec![2]),
        Some(vec![1, 2]),
        Some(vec![1, 0, 0, 2]),
        Some(vec![1, 3, 3]),
        Some(vec![1, -1]),
        None,
    ];
    let mut errors: Vec<String> = Vec::new();
    for bad in &invalid {
        if recover_denominations(bad.as_deref()).is_ok() {
            errors.push(format!("{:?}", bad));
        }
    }
    t.check(
        number,
        errors.is_empty(),
        &format!(
            "arrays no coin set can produce return Err | Accepted: {:?}",
            errors
        ),
    );

    number += 1;
    let mut rng = Rng::new(129);
    let mut bad_sets: Vec<String> = Vec::new();
    for _round in 0..500 {
        let n: usize = 1 + rng.next_int(30);
        let mut coins: Vec<i32> = Vec::new();
        if n > 1 {
            let mut pool: Vec<i32> = Vec::new();
            for v in 1..n {
                pool.push(v as i32);
            }
            rng.shuffle(&mut pool);
            let cap: usize = if 5 < n - 1 { 5 } else { n - 1 };
            let size: usize = rng.next_int(cap + 1);
            for k in 0..size {
                coins.push(pool[k]);
            }
            coins.sort();
        }
        let ways: Vec<i64> = ways_from_coins(&coins, n).unwrap();
        // only coins that fit below n leave a trace in the first n entries; all of them do here
        if rec(&ways) != Ok(coins.clone()) {
            bad_sets.push(format!("{:?} n={}", coins, n));
        }
    }
    let shown1: &[String] = &bad_sets[..bad_sets.len().min(2)];
    t.check(
        number,
        bad_sets.is_empty(),
        &format!(
            "500 seeded random coin sets: generate the ways array, recover the coins exactly | Bad: {:?}",
            shown1
        ),
    );

    number += 1;
    let mut bad_arrays: Vec<String> = Vec::new();
    let mut valid_count: u32 = 0;
    let mut invalid_count: u32 = 0;
    for _round in 0..1500 {
        let n: usize = 1 + rng.next_int(8);
        let mut ways: Vec<i64> = vec![0; n];
        ways[0] = 1;
        for i in 1..n {
            ways[i] = rng.next_int(4) as i64;
        }
        let oracle: Vec<Vec<i32>> = denominations_by_subsets(&ways);
        let result: Option<Vec<i32>> = rec(&ways).ok();
        if result.is_some() {
            valid_count += 1;
        } else {
            invalid_count += 1;
        }
        if (oracle.is_empty() && result.is_some())
            || (!oracle.is_empty() && result.as_ref() != Some(&oracle[0]))
            || oracle.len() > 1
        {
            bad_arrays.push(format!("{:?}", ways));
        }
    }
    let ok = bad_arrays.is_empty() && valid_count > 100 && invalid_count > 100;
    let shown2: &[String] = &bad_arrays[..bad_arrays.len().min(2)];
    t.check(
        number,
        ok,
        &format!(
            "1500 seeded random small arrays: accepted exactly when some coin set produces them, with the same answer as trying every subset ({} valid, {} not) | Bad: {:?}",
            valid_count, invalid_count, shown2
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
