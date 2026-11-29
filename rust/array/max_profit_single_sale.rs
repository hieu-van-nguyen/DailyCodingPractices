// This problem was asked by Facebook.
//
// Given a array of numbers representing the stock prices of a company in
// chronological order, write a function that calculates the maximum profit
// you could have made from buying and selling that stock once. You must
// buy before you can sell it.
//
// For example, given [9, 11, 8, 5, 7, 10], you should return 5, since you
// could buy the stock at 5 dollars and sell it at 10 dollars.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp;

/// Single pass tracking the lowest price seen so far; at each day, the best possible profit from selling today
/// is today's price minus that running minimum. No future information is needed to know the best buy point up
/// to any given day. An empty slice (or one that never rises) gives 0, meaning no trade. The profit is an
/// `i64` so that differences of extreme i32 prices cannot overflow.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn max_profit(prices: &[i32]) -> i64 {
    if prices.is_empty() {
        return 0;
    }

    let mut min_price_so_far: i32 = prices[0];
    let mut best_profit: i64 = 0;

    for i in 1..prices.len() {
        best_profit = cmp::max(best_profit, (prices[i] as i64) - (min_price_so_far as i64));
        min_price_so_far = cmp::min(min_price_so_far, prices[i]);
    }

    best_profit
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

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i32>> = vec![
        vec![9, 11, 8, 5, 7, 10],
        vec![],
        vec![5],
        vec![7, 6, 5, 4, 3], // strictly decreasing, never profitable
        vec![1, 2, 3, 4, 5], // strictly increasing, buy first sell last
        vec![3, 3, 3],       // no movement
    ];
    let expected: Vec<i64> = vec![5, 0, 0, 0, 4, 0];

    for i in 0..inputs.len() {
        let result: i64 = max_profit(&inputs[i]);
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("Input: {:?} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
