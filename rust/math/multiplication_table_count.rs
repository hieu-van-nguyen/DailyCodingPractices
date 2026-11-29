// This problem was asked by Apple.
//
// Suppose you have a multiplication table that is N by N. That is, a 2D
// array where the value at the i-th row and j-th column is (i + 1) *
// (j + 1) (if 0-indexed) or i * j (if 1-indexed).
//
// Given integers N and X, write a function that returns the number of
// times X appears as a value in an N by N multiplication table.
//
// For example, given N = 6 and X = 12, you should return 4, since the
// multiplication table looks like this:
//
// 1  2  3  4  5  6
// 2  4  6  8  10 12
// 3  6  9  12 15 18
// 4  8  12 16 20 24
// 5  10 15 20 25 30
// 6  12 18 24 30 36
//
// And there are 4 12's in the table.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// A cell (i, j) with 1 <= i, j <= n holds value i * j. X appears once for every divisor pair (i, j) of X
/// where both i and j are at most n -- so instead of scanning the whole n*n table, scan only the divisors i
/// of X in [1, n] and check whether the matching co-divisor X / i also fits within n. A non-positive x
/// (or n) gives 0.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn count_occurrences(n: i64, x: i64) -> i64 {
    if x <= 0 {
        return 0;
    }

    let mut count: i64 = 0;
    let mut i: i64 = 1;
    while i <= n {
        if x % i == 0 {
            let j: i64 = x / i;
            if j <= n {
                count += 1;
            }
        }
        i += 1;
    }
    count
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

    let test_cases: Vec<(i64, i64, i64)> = vec![
        (6, 12, 4),
        (6, 1, 1),   // only (1,1)
        (6, 36, 1),  // only (6,6)
        (6, 37, 0),  // not achievable within a 6x6 table
        (1, 1, 1),   // trivial 1x1 table
        (10, 0, 0),  // X <= 0 can never appear (table values start at 1)
    ];

    for i in 0..test_cases.len() {
        let (n, x, expected) = test_cases[i];
        let result: i64 = count_occurrences(n, x);
        t.check(
            (i + 1) as u32,
            result == expected,
            &format!("count_occurrences(n={}, x={}) | Expected: {}, Got: {}", n, x, expected, result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
