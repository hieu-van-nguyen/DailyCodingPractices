// This problem was asked by WeWork.
//
// You are given an array of integers representing coin denominations and a total amount of money.
//
// Write a function to compute the fewest number of coins needed to make up that amount. If it is not possible to make that amount, return None.
//
// For example, given an array of [1, 5, 10] and an amount 56, return 7 since we can use 5 dimes, 1 nickel, and 1 penny.
//
// Given an array of [5, 8] and an amount 15, return 3 since we can use 5 5-cent coins

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashSet, VecDeque};

/// Classic unbounded-coin DP. best[a] is the fewest coins that sum to a: best[0] = 0 and
/// best[a] = 1 + min(best[a - c]) over coins c <= a with best[a - c] defined. Amounts that no combination
/// reaches stay unreachable (-1 internally). A greedy "largest coin first" is NOT enough in general (coins
/// [1, 3, 4] and amount 6 needs 3 + 3, not 4 + 1 + 1), so the table is used. Returns `Ok(None)` when the amount
/// cannot be made (for [5, 8] and 12, say).
///
/// coins must be positive integers (duplicates are harmless); the amount a non-negative integer, otherwise
/// `Err` (the Java threw IllegalArgumentException). Amount 0 needs 0 coins. (Python's checks for floats,
/// strings and booleans are unexpressible in Rust: the parameter types already rule them out.)
///
/// Time Complexity: O(amount * number of coins)
/// Space Complexity: O(amount)
pub fn fewest_coins(coins: &[i32], amount: i32) -> Result<Option<i32>, String> {
    if amount < 0 {
        return Err(String::from("amount must be a non-negative integer"));
    }
    let mut denominations: Vec<i32> = coins.to_vec();
    denominations.sort();
    denominations.dedup();
    for &c in denominations.iter() {
        if c <= 0 {
            return Err(String::from("coin denominations must be positive integers"));
        }
    }
    let amount_us: usize = amount as usize;
    let mut best: Vec<i32> = vec![-1; amount_us + 1];
    best[0] = 0;
    for target in 1..=amount_us {
        for &coin in denominations.iter() {
            if (coin as usize) > target {
                break;
            }
            let previous: i32 = best[target - (coin as usize)];
            if previous != -1 && (best[target] == -1 || previous + 1 < best[target]) {
                best[target] = previous + 1;
            }
        }
    }
    if best[amount_us] == -1 {
        Ok(None)
    } else {
        Ok(Some(best[amount_us]))
    }
}

/// Independent oracle: breadth-first search over running totals; the first time the amount is reached is the fewest coins.
pub fn fewest_coins_by_bfs(coins: &[i32], amount: i32) -> Option<i32> {
    let amount64: i64 = amount as i64;
    let mut seen: HashSet<i64> = HashSet::new();
    seen.insert(0);
    let mut queue: VecDeque<(i64, i64)> = VecDeque::new();
    queue.push_back((0, 0));
    while let Some((total, used)) = queue.pop_front() {
        if total == amount64 {
            return Some(used as i32);
        }
        for &coin in coins.iter() {
            let next: i64 = total + (coin as i64);
            if next <= amount64 && !seen.contains(&next) {
                seen.insert(next);
                queue.push_back((next, used + 1));
            }
        }
    }
    None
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
        ((self.next_u64() >> 11) % (bound as u64)) as usize
    }
}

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

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: Option<i32> = fewest_coins(&[1, 5, 10], 56).unwrap_or(Some(-1));
    t.check(
        1,
        result == Some(7),
        &format!("prompt example 1: 56 with [1, 5, 10] | Expected: 7, Got: {:?}", result),
    );

    result = fewest_coins(&[5, 8], 15).unwrap_or(Some(-1));
    t.check(
        2,
        result == Some(3),
        &format!("prompt example 2: 15 with [5, 8] | Expected: 3, Got: {:?}", result),
    );

    let coin_sets: Vec<Vec<i32>> = vec![
        vec![1, 5, 10],
        vec![5, 8],
        vec![5, 8],
        vec![2],
        vec![2],
        vec![1],
        vec![1, 3, 4],
        vec![3, 4, 1],
        vec![186, 419, 83, 408],
        vec![5, 8],
        vec![7, 7, 7],
        vec![],
        vec![],
    ];
    let amounts: Vec<i32> = vec![0, 12, 16, 3, 4, 7, 6, 6, 6249, 1, 21, 0, 5];
    let expecteds: Vec<Option<i32>> = vec![
        Some(0),
        None,
        Some(2),
        None,
        Some(2),
        Some(7),
        Some(2),
        Some(2),
        Some(20),
        None,
        Some(3),
        Some(0),
        None,
    ];
    let mut test_number: u32 = 2;
    for i in 0..coin_sets.len() {
        test_number += 1;
        let got: Option<i32> = fewest_coins(&coin_sets[i], amounts[i]).unwrap_or(Some(-1));
        t.check(
            test_number,
            got == expecteds[i] && got == fewest_coins_by_bfs(&coin_sets[i], amounts[i]),
            &format!(
                "coins {:?}, amount {} | Expected: {:?}, Got: {:?}",
                coin_sets[i], amounts[i], expecteds[i], got
            ),
        );
    }

    test_number += 1;
    // Python also feeds floats, strings and booleans here; those cannot be expressed with i32 parameters.
    let invalid: Vec<(Vec<i32>, i32)> = vec![
        (vec![1, 2], -1),
        (vec![0, 1], 3),
        (vec![-2, 1], 3),
    ];
    let mut accepted: Vec<String> = Vec::new();
    for (coins, amount) in invalid.iter() {
        if fewest_coins(coins, *amount).is_ok() {
            accepted.push(format!("{:?}/{}", coins, amount));
        }
    }
    t.check(
        test_number,
        accepted.is_empty(),
        &format!("negative amounts and non-positive coins return Err | Accepted: {:?}", accepted),
    );

    test_number += 1;
    let mut rng = Rng::new(188);
    let mut bad: u32 = 0;
    let mut impossible: u32 = 0;
    for _round in 0..1500 {
        let len: usize = rng.next_int(5);
        let mut coins: Vec<i32> = Vec::new();
        for _i in 0..len {
            coins.push(1 + rng.next_int(12) as i32);
        }
        let amount: i32 = rng.next_int(61) as i32;
        let got: Option<i32> = fewest_coins(&coins, amount).unwrap_or(Some(-1));
        if got.is_none() {
            impossible += 1;
        }
        if got != fewest_coins_by_bfs(&coins, amount) {
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0 && impossible > 100,
        &format!(
            "1500 seeded random cases ({} impossible) match breadth-first search | Bad: {}",
            impossible, bad
        ),
    );

    test_number += 1;
    t.check(
        test_number,
        fewest_coins(&[1, 5, 10, 25, 50, 100], 100_000) == Ok(Some(1000))
            && fewest_coins(&[2, 4], 99_999) == Ok(None),
        "amounts of 100000 run in O(amount * coins)",
    );

    test_number += 1;
    // Rust-port note: a coin as large as i32::MAX must neither overflow nor be wrongly used.
    t.check(
        test_number,
        fewest_coins(&[i32::MAX], 10) == Ok(None)
            && fewest_coins(&[i32::MAX, 3], 9) == Ok(Some(3))
            && fewest_coins_by_bfs(&[i32::MAX, 3], 9) == Some(3),
        "extreme coin values (i32::MAX) are handled without overflow",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
