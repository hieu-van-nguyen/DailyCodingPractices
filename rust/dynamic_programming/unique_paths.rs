// This problem was asked by Facebook.
//
// There is an N by M matrix of zeroes. Given N and M, write a function to
// count the number of ways of starting at the top-left corner and getting
// to the bottom-right corner. You can only move right or down.
//
// For example, given a 2 by 2 matrix, you should return 2, since there are
// two ways to get to the bottom-right:
//
// Right, then down
// Down, then right
// Given a 5 by 5 matrix, there are 70 ways to get to the bottom-right.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// The number of ways to reach cell (r, c) is the number of ways to reach the cell above it plus the number of
/// ways to reach the cell to its left (those are the only two moves that lead here). Row 0 and column 0 can
/// only be reached one way each (a straight line of rights or downs), seeding the DP.
///
/// Only the previous row is ever needed, so the table collapses to a single rolling row of width m.
///
/// The answer is C(n + m - 2, n - 1); it is an i64, and `checked_add` turns a result beyond the i64
/// range into an `Err` containing "overflow" instead of a silent wrap. n and m must be at least 1
/// (`Err` containing "at least 1" otherwise; the Python version returns 1 for n = 0 and raises IndexError for
/// m = 0, neither of which is a meaningful grid).
///
/// Time Complexity: O(n * m)
/// Space Complexity: O(m)
pub fn unique_paths(n: i32, m: i32) -> Result<i64, String> {
    if n < 1 || m < 1 {
        return Err("n and m must be at least 1".to_string());
    }
    let width = m as usize;
    let mut row: Vec<i64> = vec![1; width];
    for _r in 1..n {
        for c in 1..width {
            match row[c].checked_add(row[c - 1]) {
                Some(v) => row[c] = v,
                None => return Err("arithmetic overflow".to_string()),
            }
        }
    }
    Ok(row[width - 1])
}

/// Independent oracle: the closed form C(n + m - 2, n - 1) with exact integers. u128 is enough for every
/// size the tests use (the largest, C(66, 33) ~ 7.2e18, times the running factor stays far below 3.4e38).
pub fn unique_paths_binomial(n: i32, m: i32) -> u128 {
    let mut result: u128 = 1;
    let k: i32 = if n < m { n - 1 } else { m - 1 };
    let top: i32 = n + m - 2;
    for i in 1..=k {
        result = result * ((top - k + i) as u128) / (i as u128);
    }
    result
}

// --- Test Suite ---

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

    let cases: Vec<[i32; 3]> = vec![
        [2, 2, 2],
        [5, 5, 70],
        [1, 1, 1], // single cell, already at destination
        [1, 5, 1], // single row -- only one path (all rights)
        [5, 1, 1], // single column -- only one path (all downs)
        [3, 7, 28], // C(8,2) = 28
    ];
    let mut number: u32 = 0;
    for c in &cases {
        number += 1;
        let result: i64 = unique_paths(c[0], c[1]).unwrap();
        t.check(
            number,
            result == c[2] as i64,
            &format!(
                "unique_paths({}, {}) | Expected: {}, Got: {}",
                c[0], c[1], c[2], result
            ),
        );
    }

    number += 1;
    let mut mismatches: u32 = 0;
    for n in 1..=30 {
        for m in 1..=30 {
            if (unique_paths(n, m).unwrap() as u128) != unique_paths_binomial(n, m) {
                mismatches += 1;
            }
        }
    }
    t.check(
        number,
        mismatches == 0,
        &format!(
            "every n, m in 1..30 matches the closed form C(n + m - 2, n - 1) | Mismatches: {}",
            mismatches
        ),
    );

    number += 1;
    let overflow_detected: bool = match unique_paths(70, 70) {
        Ok(_) => false,
        Err(e) => e.contains("overflow"),
    };
    let invalid_rejected: bool = match unique_paths(0, 3) {
        Ok(_) => false,
        Err(e) => e.contains("at least 1"),
    };
    let binom34: u128 = unique_paths_binomial(34, 34);
    let largest_fits: bool = binom34 <= (i64::MAX as u128)
        && (unique_paths(34, 34).unwrap() as u128) == binom34;
    t.check(
        number,
        overflow_detected && invalid_rejected && largest_fits,
        "a result beyond the i64 range returns an overflow Err, C(66, 33) still fits, and n < 1 returns Err",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
