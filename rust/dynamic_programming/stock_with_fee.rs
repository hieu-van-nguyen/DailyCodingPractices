// This problem was asked by Affirm.
//
// Given a array of numbers representing the stock prices of a company in
// chronological order, write a function that calculates the maximum profit
// you could have made from buying and selling that stock. You're also given
// a number fee that represents a transaction fee for each buy and sell
// transaction.
//
// You must buy before you can sell the stock, but you can make as many
// transactions as you like.
//
// For example, given [1, 3, 2, 8, 4, 10] and fee = 2, you should return 9,
// since you could buy the stock at 1 dollar, and sell at 8 dollars, and
// then buy it at 4 dollars and sell it at 10 dollars. Since we did two
// transactions, there is a 4 dollar fee, so we have 7 + 6 = 13 profit minus
// 4 dollars of fees.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Two-state DP, one pass. `cash` is the best profit while holding no stock, `held` the best profit
/// while holding one (price already paid). The fee is charged once per buy-sell round trip (as the prompt's
/// example does: two transactions, a $4 fee), here at the moment of sale:
///
/// ```text
/// cash = max(cash, held + price - fee)    // sell today, or stay out
/// held = max(held, cash - price)          // buy today, or keep holding
/// ```
///
/// `held` starts as "not available" (the Python uses -infinity) because nothing is owned before day 0;
/// a boolean flag plays that role so no sentinel value can overflow. The answer is `cash` after the last
/// day; because doing nothing is allowed, it is never negative. Arithmetic uses `checked_*`, so values
/// beyond the i64 range give `Err` rather than silently wrapping.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn max_profit_with_fee(prices: &[i64], fee: i64) -> Result<i64, String> {
    let mut cash: i64 = 0;
    let mut held: i64 = 0;
    let mut can_hold = false;
    for &price in prices {
        if can_hold {
            let sell = match held.checked_add(price).and_then(|x| x.checked_sub(fee)) {
                Some(v) => v,
                None => return Err("arithmetic overflow".to_string()),
            };
            if sell > cash {
                cash = sell;
            }
        }
        let buy = match cash.checked_sub(price) {
            Some(v) => v,
            None => return Err("arithmetic overflow".to_string()),
        };
        if !can_hold || buy > held {
            held = buy;
            can_hold = true;
        }
    }
    Ok(cash)
}

/// Independent oracle: try every do-nothing / buy / sell choice per day (n small).
pub fn max_profit_with_fee_brute_force(prices: &[i64], fee: i64) -> i64 {
    let mut best: i64 = 0;
    explore(prices, fee, 0, false, 0, &mut best);
    best
}

fn explore(prices: &[i64], fee: i64, day: usize, holding: bool, profit: i64, best: &mut i64) {
    if day == prices.len() {
        if !holding && profit > *best {
            *best = profit;
        }
        return;
    }
    explore(prices, fee, day + 1, holding, profit, best); // do nothing
    if holding {
        explore(prices, fee, day + 1, false, profit + prices[day] - fee, best); // sell, pay the fee
    } else {
        explore(prices, fee, day + 1, true, profit - prices[day], best); // buy
    }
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

fn main() {
    let mut t = Tester { failures: 0 };

    let prices_cases: Vec<Vec<i64>> = vec![
        vec![1, 3, 2, 8, 4, 10],
        vec![],
        vec![5],
        vec![5, 4, 3, 2, 1], // prices only fall: never trade
        vec![1, 2, 3, 4, 5], // one long hold: 5 - 1 - 1
        vec![1, 3, 7, 5, 10, 3], // buy 1 sell 7, buy 5 sell 10: 6 + 5 - 3 - 3 + ... see oracle
        vec![1, 5],         // the fee exceeds the gain
        vec![1, 4, 1, 4],   // two trips of 3, fee 1 each
        vec![2, 2, 2],
    ];
    let fees: Vec<i64> = vec![2, 2, 1, 0, 1, 3, 10, 1, 0];
    let expecteds: Vec<i64> = vec![9, 0, 0, 0, 3, 6, 0, 4, 0];
    let mut number: u32 = 0;
    for i in 0..prices_cases.len() {
        number += 1;
        let result: i64 = max_profit_with_fee(&prices_cases[i], fees[i]).unwrap();
        t.check(
            number,
            result == expecteds[i],
            &format!(
                "prices={:?}, fee={} | Expected: {}, Got: {}",
                prices_cases[i], fees[i], expecteds[i], result
            ),
        );
    }

    number += 1;
    let mut rng = Rng::new(13);
    let mut bad: u32 = 0;
    for _round in 0..300 {
        let len = rng.next_int(9);
        let mut prices: Vec<i64> = Vec::new();
        for _i in 0..len {
            prices.push(1 + rng.next_int(12) as i64);
        }
        let fee: i64 = rng.next_int(5) as i64;
        if max_profit_with_fee(&prices, fee).unwrap() != max_profit_with_fee_brute_force(&prices, fee) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("300 seeded random cases match the exhaustive search | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
