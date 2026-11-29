// This problem was asked by Square.
//
// In front of you is a row of N coins, with values v1, v1, ..., vn.
//
// You are asked to play the following game. You and an opponent take turns
// choosing either the first or last coin from the row, removing it from the
// row, and receiving the value of the coin.
//
// Write a program that returns the maximum amount of money you can win with
// certainty, if you move first, assuming your opponent plays optimally

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::max;

/// Work with the score *difference* (mover minus opponent). Let diff[i][j] be the best difference the player to
/// move can force on the coins i..j. Taking the left coin gains coins[i] and leaves the opponent the best
/// diff[i+1][j] on the rest, so the net is coins[i] - diff[i+1][j]; likewise for the right end:
///
/// ```text
/// diff[i][j] = max(coins[i] - diff[i+1][j], coins[j] - diff[i][j-1])
/// ```
///
/// With total T and optimal difference D, the first player's amount is (T + D) / 2. Only one diagonal band of
/// the table is live at a time, so a single 1-D array is enough, filled by growing window length.
///
/// Returns 0 for an empty row. Coin values are non-negative i64s (the sum and the differences are
/// assumed to fit in an i64).
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(n)
pub fn max_guaranteed_amount(coins: &[i64]) -> i64 {
    let n: usize = coins.len();
    if n == 0 {
        return 0;
    }

    let mut diff: Vec<i64> = coins.to_vec(); // windows of length 1: take the only coin
    for length in 2..=n {
        let mut next: Vec<i64> = vec![0; n - length + 1];
        for i in 0..next.len() {
            next[i] = max(coins[i] - diff[i + 1], coins[i + length - 1] - diff[i]);
        }
        diff = next;
    }
    let mut total: i64 = 0;
    for &c in coins.iter() {
        total += c;
    }
    (total + diff[0]).div_euclid(2)
}

/// Independent oracle: plain recursive minimax over the actual game, tracking real scores.
pub fn max_guaranteed_amount_minimax(coins: &[i64]) -> i64 {
    best(coins, 0, coins.len() as i64 - 1)
}

fn best(coins: &[i64], i: i64, j: i64) -> i64 {
    if i > j {
        return 0;
    }
    let mut total: i64 = 0;
    let mut k: i64 = i;
    while k <= j {
        total += coins[k as usize];
        k += 1;
    }
    // What the mover keeps = this window's total minus what the opponent then gets.
    max(total - best(coins, i + 1, j), total - best(coins, i, j - 1))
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

    let inputs: Vec<Vec<i64>> = vec![
        vec![1, 2, 3],       // take 3, opponent takes 2, take 1
        vec![1, 2, 3, 4],    // take 4; the opponent's best answer leaves 6 for me
        vec![5],
        vec![],
        vec![2, 2, 2, 2],
        vec![4, 4],
        vec![8, 15, 3, 7],   // take 7, the opponent is forced into 8 or 3 and I take 15
        vec![1, 100, 1],     // either end gives the opponent the 100, then I take the last 1
        vec![3, 9, 1, 2],    // take 2: the opponent takes 3 or 1 and I take the 9
    ];
    let expecteds: Vec<i64> = vec![4, 6, 5, 0, 4, 4, 22, 2, 11];

    let mut test_number: u32 = 0;
    for i in 0..inputs.len() {
        test_number += 1;
        let result: i64 = max_guaranteed_amount(&inputs[i]);
        t.check(
            test_number,
            result == expecteds[i],
            &format!("coins={:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    test_number += 1;
    let mut rng = Rng::new(40);
    let mut bad: u32 = 0;
    for _round in 0..400 {
        let len: usize = rng.next_int(11);
        let mut coins: Vec<i64> = Vec::new();
        for _i in 0..len {
            coins.push(rng.next_int(21) as i64);
        }
        if max_guaranteed_amount(&coins) != max_guaranteed_amount_minimax(&coins) {
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!("400 seeded random rows match the recursive minimax | Bad: {}", bad),
    );

    test_number += 1;
    let coins: Vec<i64> = vec![1, 2, 3, 4, 5, 6];
    let mine: i64 = max_guaranteed_amount(&coins);
    let sum: i64 = coins.iter().sum();
    t.check(
        test_number,
        mine >= sum - mine,
        &format!("the first player never ends up behind | Got: {} of {}", mine, sum),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
