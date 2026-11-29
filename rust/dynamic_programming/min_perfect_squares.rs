// This problem was asked by Facebook.
//
// Given a positive integer n, find the smallest number of squared integers
// which sum to n.
//
// For example, given n = 13, return 2 since 13 = 3^2 + 2^2 = 9 + 4.
//
// Given n = 27, return 3 since 27 = 3^2 + 3^2 + 3^2 = 9 + 9 + 9.
//
// This problem was asked by Uber.
//
// Write a program that determines the smallest number of perfect squares that
// sum up to N.
//
// Here are a few examples:
//
// Given N = 4, return 1 (4)
// Given N = 17, return 2 (16 + 1)
// Given N = 18, return 2 (9 + 9)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Integer square root: the largest r with r * r <= n (n must be non-negative).
fn isqrt(n: i64) -> i64 {
    let mut r: i64 = (n as f64).sqrt() as i64;
    while r * r > n {
        r -= 1;
    }
    while (r + 1) * (r + 1) <= n {
        r += 1;
    }
    r
}

/// best[k] is the fewest perfect squares summing to k:
/// best[k] = 1 + min(best[k - s*s]) over squares s*s <= k. (Lagrange's
/// four-square theorem guarantees the answer is never more than 4.)
///
/// Returns `Err` for n < 0; n = 0 needs zero squares.
///
/// Time Complexity: O(n * sqrt(n))
/// Space Complexity: O(n)
pub fn min_squares(n: i32) -> Result<i32, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }
    let target = n as usize;
    let mut best: Vec<i32> = vec![0; target + 1];
    for k in 1..=target {
        let mut min = i32::MAX;
        let mut s: usize = 1;
        while s * s <= k {
            let v = best[k - s * s];
            if v < min {
                min = v;
            }
            s += 1;
        }
        best[k] = 1 + min;
    }
    Ok(best[target])
}

/// Number theory instead of a table (Lagrange's four-square theorem plus
/// Legendre's three-square theorem), O(sqrt(n)) time and O(1) space:
/// - 0 if n = 0;
/// - 1 if n is itself a perfect square;
/// - 4 if n has the form 4^a * (8b + 7): strip factors of 4, and if the
///   remainder is 7 mod 8 it is NOT a sum of three squares, so it needs four;
/// - 2 if n = x^2 + y^2 for some x (try each x up to sqrt(n));
/// - otherwise 3.
///
/// Returns `Err` for n < 0. Works for any non-negative i64 (within the 10^14-ish range of the tests).
///
/// Time Complexity: O(sqrt(n))
/// Space Complexity: O(1)
pub fn min_squares_fast(n: i64) -> Result<i32, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }
    if n == 0 {
        return Ok(0);
    }
    let root = isqrt(n);
    if root * root == n {
        return Ok(1);
    }
    let mut rest = n;
    while rest % 4 == 0 {
        rest /= 4;
    }
    if rest % 8 == 7 {
        return Ok(4);
    }
    let mut x: i64 = 1;
    while x <= root {
        let remainder = n - x * x;
        let r = isqrt(remainder);
        if r * r == remainder {
            return Ok(2);
        }
        x += 1;
    }
    Ok(3)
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

    let test_cases: Vec<[i32; 2]> = vec![
        [13, 2],
        [27, 3],
        [0, 0],
        [1, 1],
        [2, 2],      // 1 + 1
        [4, 1],      // a perfect square
        [7, 4],      // 4 + 1 + 1 + 1 -- needs the full four
        [12, 3],     // 4 + 4 + 4
        [100, 1],
        [99, 3],     // 81 + 9 + 9
        [6175, 4],   // of the form 4^a (8b + 7) -> needs four
    ];

    let mut test_number: u32 = 0;
    for tc in test_cases.iter() {
        test_number += 1;
        let result = min_squares(tc[0]).unwrap_or(-1);
        t.check(
            test_number,
            result == tc[1],
            &format!("min_squares({}) | Expected: {}, Got: {}", tc[0], tc[1], result),
        );
    }

    // Lagrange: nothing needs more than 4.
    test_number += 1;
    let mut worst: i32 = 0;
    for n in 0..300 {
        let v = min_squares(n).unwrap_or(-1);
        if v > worst {
            worst = v;
        }
    }
    t.check(
        test_number,
        worst == 4,
        &format!("no n below 300 needs more than 4 squares | Max: {}", worst),
    );

    let second: Vec<[i32; 2]> = vec![[4, 1], [17, 2], [18, 2]]; // the second prompt's examples
    for tc in second.iter() {
        test_number += 1;
        let result = min_squares(tc[0]).unwrap_or(-1);
        let fast = min_squares_fast(tc[0] as i64).unwrap_or(-1);
        t.check(
            test_number,
            result == tc[1] && tc[1] == fast,
            &format!(
                "second prompt: N = {} | Expected: {}, Got: {}, number theory: {}",
                tc[0], tc[1], result, fast
            ),
        );
    }

    test_number += 1;
    let mut bad: Vec<i32> = Vec::new();
    for n in 0..3000 {
        if min_squares(n).unwrap_or(-1) != min_squares_fast(n as i64).unwrap_or(-2) {
            bad.push(n);
        }
    }
    let shown = &bad[..std::cmp::min(3, bad.len())];
    t.check(
        test_number,
        bad.is_empty(),
        &format!("the O(sqrt n) number-theory version equals the DP for every n below 3000 | Bad: {:?}", shown),
    );

    test_number += 1;
    let pow4: i64 = 1i64 << 40; // 4^20
    let huge_a: i32 = min_squares_fast(1_000_000_000_000i64 + 7).unwrap_or(-1);
    t.check(
        test_number,
        huge_a >= 1
            && huge_a <= 4
            && min_squares_fast(pow4 * 7).unwrap_or(-1) == 4
            && min_squares_fast(100_000_000_000_000i64).unwrap_or(-1) == 1,
        "huge n (10^12 + 7, 7 * 4^20, 10^14) need no table",
    );

    test_number += 1;
    // Java threw IllegalArgumentException; the Rust port returns Err.
    let raised = min_squares_fast(-1).is_err();
    t.check(test_number, raised, "n=-1 returns Err (fast version)");

    test_number += 1;
    let raised2 = min_squares(-1).is_err();
    t.check(test_number, raised2, "n=-1 returns Err");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
