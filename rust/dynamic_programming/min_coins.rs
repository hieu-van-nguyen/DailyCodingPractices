// This problem was asked by Google.
//
// Find the minimum number of coins required to make n cents.
//
// You can use standard American denominations, that is, 1c, 5c, 10c, and
// 25c.
//
// For example, given n = 16, return 3 since we can make it with a 10c, a
// 5c, and a 1c.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Standard American denominations: 1c, 5c, 10c and 25c.
pub const US_COINS: [i32; 4] = [1, 5, 10, 25];

/// Convenience overload using the standard US denominations.
pub fn min_coins(n: i32) -> Result<Option<i32>, String> {
    min_coins_with(n, &US_COINS)
}

/// Classic coin-change DP: best[a] is the fewest coins summing to a, and best[a] = 1 + min(best[a - c]) over
/// coins c <= a. Works for any coin system. (For the standard US denominations a greedy "largest coin first"
/// is also optimal, but greedy fails for other systems, e.g. coins {1, 3, 4} and n = 6; the DP does not.)
///
/// Returns `Ok(None)` if n cannot be made (impossible only for coin sets without a 1c coin). A negative n
/// returns `Err`. Coins that are not positive are ignored.
///
/// Time Complexity: O(n * len(coins))
/// Space Complexity: O(n)
pub fn min_coins_with(n: i32, coins: &[i32]) -> Result<Option<i32>, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }

    let unreachable: i32 = i32::MAX;
    let target = n as usize;
    let mut best: Vec<i32> = vec![0; target + 1];
    for amount in 1..=target {
        best[amount] = unreachable;
        for &coin in coins.iter() {
            if coin > 0 && (coin as usize) <= amount {
                let prev = best[amount - (coin as usize)];
                if prev != unreachable && prev + 1 < best[amount] {
                    best[amount] = prev + 1;
                }
            }
        }
    }
    if best[target] == unreachable {
        Ok(None)
    } else {
        Ok(Some(best[target]))
    }
}

/// Greedy, valid only for the US denominations; used as a cross-check.
pub fn min_coins_greedy_us(n: i32) -> i32 {
    let mut rest = n;
    let mut count = 0;
    for i in (0..US_COINS.len()).rev() {
        count += rest / US_COINS[i];
        rest %= US_COINS[i];
    }
    count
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

    let test_cases: Vec<[i32; 2]> = vec![
        [16, 3],
        [0, 0],
        [1, 1],
        [4, 4],
        [25, 1],
        [30, 2],
        [99, 9], // 3 quarters + 2 dimes + 4 pennies
        [41, 4], // 25 + 10 + 5 + 1
    ];

    let mut test_number: u32 = 0;
    for tc in test_cases.iter() {
        test_number += 1;
        let result: Option<i32> = min_coins(tc[0]).unwrap_or(None);
        t.check(
            test_number,
            result == Some(tc[1]),
            &format!("min_coins({}) | Expected: {}, Got: {:?}", tc[0], tc[1], result),
        );
    }

    // A system where greedy is wrong: 6 = 3 + 3 (2 coins), greedy gives 4 + 1 + 1 (3).
    test_number += 1;
    let mut result: Option<i32> = min_coins_with(6, &[1, 3, 4]).unwrap_or(None);
    t.check(
        test_number,
        result == Some(2),
        &format!("coins (1, 3, 4), n=6 where greedy fails | Expected: 2, Got: {:?}", result),
    );

    test_number += 1;
    result = min_coins_with(7, &[2, 4]).unwrap_or(Some(-1));
    t.check(
        test_number,
        result.is_none(),
        &format!("unreachable amount | Expected: None, Got: {:?}", result),
    );

    test_number += 1;
    let mut rng = JavaRandom::new(5);
    let mut mismatches: Vec<i32> = Vec::new();
    for _round in 0..200 {
        let n = rng.next_int(501);
        let dp: Option<i32> = min_coins(n).unwrap_or(None);
        if dp != Some(min_coins_greedy_us(n)) {
            mismatches.push(n);
        }
    }
    let shown = &mismatches[..std::cmp::min(5, mismatches.len())];
    t.check(
        test_number,
        mismatches.is_empty(),
        &format!("DP matches greedy on 200 seeded random US amounts | Mismatches: {:?}", shown),
    );

    test_number += 1;
    // Java threw IllegalArgumentException; the Rust port returns Err.
    let negative = min_coins(-1);
    t.check(test_number, negative.is_err(), "n=-1 returns Err (Java: raises IllegalArgumentException)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
