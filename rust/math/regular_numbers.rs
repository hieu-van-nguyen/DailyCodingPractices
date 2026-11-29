// This problem was asked by Google.
//
// A regular number in mathematics is defined as one which evenly divides some
// power of 60. Equivalently, we can say that a regular number is one whose
// only prime divisors are 2, 3, and 5.
//
// These numbers have had many applications, from helping ancient Babylonians
// keep time to tuning instruments according to the diatonic scale.
//
// Given an integer N, write a program that returns, in order, the first N
// regular numbers

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeSet, HashSet};

/// Builds the numbers in order with three pointers instead of testing every integer. Every regular number
/// after 1 is a smaller regular number times 2, 3 or 5, so keep, for each factor, a pointer to the smallest
/// regular number whose multiple by that factor has not been used yet. The next regular number is the
/// smallest of the three candidates; every pointer that produced it advances (so a value like 6 = 2 * 3 =
/// 3 * 2 is appended only once).
///
/// 1 counts (it divides 60^0 and has no prime divisors). N <= 0 gives an empty list. Values are i64
/// (fine for several hundred thousand numbers); `Err` is returned if one would overflow.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn first_regular_numbers(n: i32) -> Result<Vec<i64>, String> {
    let mut regular: Vec<i64> = Vec::new();
    if n <= 0 {
        return Ok(regular);
    }
    let wanted: usize = n as usize;
    regular.push(1);
    let mut i2: usize = 0;
    let mut i3: usize = 0;
    let mut i5: usize = 0;
    while regular.len() < wanted {
        let next2: i64 = match regular[i2].checked_mul(2) {
            Some(v) => v,
            None => return Err(String::from("overflow")),
        };
        let next3: i64 = match regular[i3].checked_mul(3) {
            Some(v) => v,
            None => return Err(String::from("overflow")),
        };
        let next5: i64 = match regular[i5].checked_mul(5) {
            Some(v) => v,
            None => return Err(String::from("overflow")),
        };
        let smallest: i64 = std::cmp::min(next2, std::cmp::min(next3, next5));
        regular.push(smallest);
        if smallest == next2 {
            i2 += 1;
        }
        if smallest == next3 {
            i3 += 1;
        }
        if smallest == next5 {
            i5 += 1;
        }
    }
    Ok(regular)
}

/// Independent oracle: test each integer in turn by stripping factors of 2, 3 and 5.
pub fn first_regular_numbers_by_trial(n: i32) -> Vec<i64> {
    let mut found: Vec<i64> = Vec::new();
    let mut candidate: i64 = 1;
    while (found.len() as i64) < (n as i64) {
        let mut rest: i64 = candidate;
        for prime in [2i64, 3i64, 5i64] {
            while rest % prime == 0 {
                rest /= prime;
            }
        }
        if rest == 1 {
            found.push(candidate);
        }
        candidate += 1;
    }
    found
}

/// Second independent check, straight from the prompt's first definition. Java built the powers of 60 as
/// BigIntegers; here the power is kept reduced modulo the divisor, which gives the same answer to
/// "does the divisor divide 60^i" without needing big numbers.
pub fn divides_a_power_of_60_up_to(number: i64, max_power: i32) -> bool {
    if number <= 0 {
        return false;
    }
    let divisor: i128 = number as i128;
    let mut power_mod: i128 = 1 % divisor; // 60^0 mod divisor
    for _ in 0..max_power {
        if power_mod == 0 {
            return true;
        }
        power_mod = (power_mod * 60) % divisor;
    }
    false
}

pub fn divides_a_power_of_60(number: i64) -> bool {
    divides_a_power_of_60_up_to(number, 64)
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

fn regs(n: i32) -> Vec<i64> {
    first_regular_numbers(n).unwrap()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let expected: Vec<i64> = vec![
        1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 27, 30, 32, 36, 40, 45, 48, 50, 54, 60,
    ];
    let mut result: Vec<i64> = regs(26);
    t.check(
        1,
        result == expected,
        &format!("the first 26 regular numbers, up to 60 | Got: {:?}", result),
    );

    t.check(
        2,
        regs(0).is_empty() && regs(-5).is_empty(),
        "N <= 0 gives an empty list",
    );
    t.check(3, regs(1) == vec![1i64], "N = 1");

    result = regs(10);
    t.check(
        4,
        result == vec![1i64, 2, 3, 4, 5, 6, 8, 9, 10, 12],
        &format!("the first 10 (7 and 11 are skipped) | Got: {:?}", result),
    );

    result = regs(1000);
    t.check(5, result == first_regular_numbers_by_trial(1000), "the first 1000 match trial division");

    let distinct: HashSet<i64> = result.iter().cloned().collect();
    let mut ok = distinct.len() == result.len();
    for i in 0..(result.len() - 1) {
        ok = ok && result[i] < result[i + 1];
    }
    t.check(6, ok, "strictly increasing, no duplicates");

    ok = true;
    for number in regs(200) {
        ok = ok && divides_a_power_of_60(number);
    }
    t.check(7, ok, "each of the first 200 divides some power of 60 (the prompt's own definition)");

    let mut below100: BTreeSet<i64> = BTreeSet::new();
    for number in regs(40) {
        if number <= 100 {
            below100.insert(number);
        }
    }
    let mut expected_below100: BTreeSet<i64> = BTreeSet::new();
    for number in 1..=100i64 {
        if divides_a_power_of_60(number) {
            expected_below100.insert(number);
        }
    }
    t.check(
        8,
        below100 == expected_below100,
        &format!(
            "the numbers up to 100 that divide a power of 60 are exactly the regular ones, none missed | Got: {:?}",
            below100
        ),
    );

    result = regs(5000);
    let sorted_unique: BTreeSet<i64> = result.iter().cloned().collect();
    let sorted_distinct: bool = sorted_unique.into_iter().collect::<Vec<i64>>() == result;
    t.check(
        9,
        result.len() == 5000 && result[0..50] == first_regular_numbers_by_trial(50)[..] && sorted_distinct,
        "5000 numbers are generated in order",
    );

    let mut bad: Vec<i32> = Vec::new();
    for n in 0..80i32 {
        if regs(n) != first_regular_numbers_by_trial(n) {
            bad.push(n);
        }
    }
    let shown: Vec<i32> = bad.iter().take(3).cloned().collect();
    t.check(
        10,
        bad.is_empty(),
        &format!("every N from 0 to 79 matches trial division | Bad: {:?}", shown),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
