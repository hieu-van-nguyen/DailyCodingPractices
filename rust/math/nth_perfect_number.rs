// This problem was asked by Microsoft.
//
// A number is considered perfect if its digits sum up to exactly 10.
//
// Given a positive integer n, return the n-th perfect number.
//
// For example, given 1, you should return 19. Given 2, you should return
// 28.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Sum of the decimal digits of a non-negative number (0 for 0 or any non-positive input).
pub fn digit_sum(num: i64) -> i64 {
    let mut value: i64 = num;
    let mut total: i64 = 0;
    while value > 0 {
        total += value % 10;
        value /= 10;
    }
    total
}

/// Brute force: walk positive integers in order, keep a running count of how many have had a digit sum of
/// exactly 10, and stop on the n-th one. Perfect numbers (by this digit-sum-10 definition) are dense enough
/// among the integers that this converges quickly for any reasonably sized n. (For n below 1 the loop never
/// runs and 0 is returned, as in the Python version.)
///
/// Time Complexity: O(k), where k is the value of the n-th perfect number found (each candidate costs
/// O(log k) to sum its digits)
/// Space Complexity: O(1)
pub fn nth_perfect_number(n: i64) -> i64 {
    let mut count: i64 = 0;
    let mut candidate: i64 = 0;
    while count < n {
        candidate += 1;
        if digit_sum(candidate) == 10 {
            count += 1;
        }
    }
    candidate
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

    let test_cases: Vec<(i64, i64)> = vec![(1, 19), (2, 28), (3, 37), (10, 109)];

    for i in 0..test_cases.len() {
        let (n, expected) = test_cases[i];
        let result: i64 = nth_perfect_number(n);
        t.check(
            (i + 1) as u32,
            result == expected,
            &format!("nth_perfect_number({}) | Expected: {}, Got: {}", n, expected, result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
