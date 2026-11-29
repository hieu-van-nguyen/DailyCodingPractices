// This problem was asked by Amazon.
//
// There exists a staircase with N steps, and you can climb up either 1 or 2
// steps at a time. Given N, write a function that returns the number of
// unique ways you can climb the staircase. The order of the steps matters.
//
// For example, if N is 4, then there are 5 unique ways:
//
// 1, 1, 1, 1
// 2, 1, 1
// 1, 2, 1
// 1, 1, 2
// 2, 2
//
// What if, instead of being able to climb 1 or 2 steps at a time, you could
// climb any number from a set of positive integers X? For example, if
// X = {1, 3, 5}, you could climb 1, 3, or 5 steps at a time.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;

/// Base case: ways(n) = ways(n-1) + ways(n-2), i.e. Fibonacci-shaped. Kept to two rolling variables since only
/// the last two values matter.
///
/// Results are i64: the answer is Fibonacci(n + 1), which fits for n up to 91; larger n returns `Err`
/// (via `checked_add`, the Java threw ArithmeticException) instead of silently overflowing. A negative n
/// returns 0.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn climb_stairs(n: i32) -> Result<i64, String> {
    if n < 0 {
        return Ok(0);
    }

    let mut prev: i64 = 1; // ways(0) = 1 (one way: take no steps)
    let mut curr: i64 = 0; // ways(-1) = 0
    for _i in 0..n {
        let next: i64 = match curr.checked_add(prev) {
            Some(v) => v,
            None => return Err(String::from("long overflow")),
        };
        curr = prev;
        prev = next;
    }

    Ok(prev)
}

/// Generalized follow-up: at each point you may climb any amount in `steps` (a set of positive
/// integers). dp[i] = sum(dp[i - s] for s in steps if i - s >= 0), with dp[0] = 1. Duplicates cannot occur
/// because steps is a set. Counts use i64 with `checked_add`, so an overflowing count returns `Err`.
/// A negative n returns 0.
///
/// Time Complexity: O(n * steps.len())
/// Space Complexity: O(n)
pub fn climb_stairs_with_steps(n: i32, steps: &BTreeSet<i32>) -> Result<i64, String> {
    if n < 0 {
        return Ok(0);
    }

    let n_us: usize = n as usize;
    let mut dp: Vec<i64> = vec![0; n_us + 1];
    dp[0] = 1;

    for i in 1..=n_us {
        let mut sum: i64 = 0;
        for &s in steps.iter() {
            if s > 0 && (i as i64) - (s as i64) >= 0 {
                let idx: usize = i - (s as usize);
                sum = match sum.checked_add(dp[idx]) {
                    Some(v) => v,
                    None => return Err(String::from("long overflow")),
                };
            }
        }
        dp[i] = sum;
    }

    Ok(dp[n_us])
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

    let test_cases: Vec<(i32, i64)> = vec![(4, 5), (1, 1), (2, 2), (0, 1), (5, 8)];
    let mut number: u32 = 0;
    for &(n, expected) in test_cases.iter() {
        number += 1;
        let result: i64 = climb_stairs(n).unwrap_or(-1);
        t.check(
            number,
            result == expected,
            &format!("N: {} | Expected: {}, Got: {}", n, expected, result),
        );
    }

    // Follow-up: arbitrary step set X
    let follow_up_n: Vec<i32> = vec![4, 4, 0, 2, 6];
    let follow_up_steps: Vec<Vec<i32>> = vec![
        vec![1, 2],
        vec![1, 3, 5],
        vec![1, 3, 5],
        vec![3, 5],
        vec![1, 3, 5],
    ];
    let follow_up_expected: Vec<i64> = vec![
        5, // same as the base problem
        3, // 1+1+1+1, 1+3, 3+1
        1,
        0, // can't reach 2 with only 3s and 5s
        8, // f(6)=f(5)+f(3)+f(1)=5+2+1=8
    ];
    for i in 0..follow_up_n.len() {
        number += 1;
        let mut steps: BTreeSet<i32> = BTreeSet::new();
        for &s in follow_up_steps[i].iter() {
            steps.insert(s);
        }
        let result: i64 = climb_stairs_with_steps(follow_up_n[i], &steps).unwrap_or(-1);
        t.check(
            number,
            result == follow_up_expected[i],
            &format!(
                "Follow-up {} | N: {}, X: {:?} | Expected: {}, Got: {}",
                i + 1,
                follow_up_n[i],
                steps,
                follow_up_expected[i],
                result
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
