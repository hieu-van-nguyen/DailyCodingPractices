// This problem was asked by Facebook.
//
// Given an array of numbers representing the stock prices of a company in
// chronological order and an integer k, return the maximum profit you can
// make from k buys and sells. You must buy the stock before you can sell
// it, and you must sell the stock before you can buy it again.
//
// For example, given k = 2 and the array [5, 2, 4, 0, 1], you should
// return 3

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::max;

const NEG_INF: i64 = i64::MIN / 2;

/// "At most k" transactions (fewer is allowed when extra trades would only lose money). Track, for each
/// transaction count t, the best cash balance while holding the t-th purchase (`buy[t]`) and the best
/// balance after completing t sales (`sell[t]`), updating both on every price in order.
///
/// Shortcut: with k >= n / 2 (integer division) the limit can't bind (a profitable trade needs at least two
/// days), so the answer is simply the sum of every day-over-day price increase. Balances are kept in i64.
///
/// Time Complexity: O(n * k), or O(n) when k >= n / 2
/// Space Complexity: O(k)
pub fn max_profit(k: i32, prices: &[i32]) -> i64 {
    let n = prices.len();
    if k <= 0 || n < 2 {
        return 0;
    }
    let ku = k as usize;

    if ku >= n / 2 {
        let mut total: i64 = 0;
        for i in 1..n {
            total += max(0i64, (prices[i] as i64) - (prices[i - 1] as i64));
        }
        return total;
    }

    let mut buy: Vec<i64> = vec![NEG_INF; ku + 1];
    let mut sell: Vec<i64> = vec![0; ku + 1];
    for idx in 0..n {
        let p = prices[idx] as i64;
        for tx in 1..=ku {
            buy[tx] = max(buy[tx], sell[tx - 1] - p);
            sell[tx] = max(sell[tx], buy[tx] + p);
        }
    }
    sell[ku]
}

/// Independent exhaustive search, used only to cross-check small inputs.
pub fn brute_force(k: i32, prices: &[i32]) -> i64 {
    best_from(prices, 0, false, k)
}

fn best_from(prices: &[i32], day: usize, holding: bool, left: i32) -> i64 {
    if day == prices.len() {
        return 0;
    }
    let mut result = best_from(prices, day + 1, holding, left); // do nothing today
    if holding {
        result = max(result, (prices[day] as i64) + best_from(prices, day + 1, false, left)); // sell
    } else if left > 0 {
        result = max(result, -(prices[day] as i64) + best_from(prices, day + 1, true, left - 1)); // buy
    }
    result
}

// --- Test Suite ---

/// java.util.Random (48-bit LCG) so the seeded tests see the same stream as the Java.
struct JavaRandom {
    seed: u64,
}

impl JavaRandom {
    fn new(seed: i64) -> JavaRandom {
        JavaRandom { seed: ((seed as u64) ^ 0x5DEECE66D) & ((1u64 << 48) - 1) }
    }

    fn next(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D).wrapping_add(0xB) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if bound & (-bound) == bound {
            return (((bound as i64) * (self.next(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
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

    let ks: Vec<i32> = vec![2, 1, 0, 3, 100, 2, 2, 2, 3, 2];
    let prices_list: Vec<Vec<i32>> = vec![
        vec![5, 2, 4, 0, 1],
        vec![5, 2, 4, 0, 1],
        vec![1, 2, 3],
        vec![],
        vec![5, 2, 4, 0, 1],      // k far above what's useful
        vec![1, 2, 3, 4, 5],      // one long climb beats splitting it
        vec![5, 4, 3, 2, 1],      // always falling -> never trade
        vec![3, 2, 6, 5, 0, 3],
        vec![1, 5, 2, 8, 3, 9],   // k >= n / 2: sum of every uptick
        vec![1, 5, 2, 8, 3, 9],   // k binds: 1 -> 8 and 3 -> 9
    ];
    let expecteds: Vec<i64> = vec![3, 2, 0, 0, 3, 4, 0, 7, 16, 13];

    let mut test_number: u32 = 0;
    for i in 0..ks.len() {
        test_number += 1;
        let result = max_profit(ks[i], &prices_list[i]);
        t.check(
            test_number,
            result == expecteds[i],
            &format!("k={}, prices={:?} | Expected: {}, Got: {}", ks[i], prices_list[i], expecteds[i], result),
        );
    }

    // Cross-check against the exhaustive search on seeded random inputs.
    test_number += 1;
    let mut rng = JavaRandom::new(2024);
    let mut mismatches: Vec<String> = Vec::new();
    for _round in 0..300 {
        let len = rng.next_int(9) as usize;
        let mut prices: Vec<i32> = Vec::new();
        for _i in 0..len {
            prices.push(rng.next_int(10));
        }
        let k = rng.next_int(5);
        if max_profit(k, &prices) != brute_force(k, &prices) {
            mismatches.push(format!("k={} {:?}", k, prices));
        }
    }
    let shown = &mismatches[..std::cmp::min(3, mismatches.len())];
    t.check(
        test_number,
        mismatches.is_empty(),
        &format!("300 seeded random cases match exhaustive search | Mismatches: {:?}", shown),
    );

    test_number += 1;
    let a: Vec<i32> = vec![i32::MIN, i32::MAX, 0, 0];
    let b: Vec<i32> = vec![0, i32::MAX, 0, i32::MAX];
    t.check(
        test_number,
        max_profit(1, &a) == 0xFFFF_FFFFi64 && max_profit(5, &b) == 2i64 * (i32::MAX as i64),
        "profits beyond the int range are computed in i64s",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
