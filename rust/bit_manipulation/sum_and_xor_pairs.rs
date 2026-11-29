// This problem was asked by Jane Street.
//
// Given integers M and N, write a program that counts how many positive
// integer pairs (a, b) satisfy the following conditions:
//
// a + b = M
// a XOR b = N

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::max;

/// Counts the ordered pairs of positive integers (a, b) with a + b = M and a XOR b = N.
///
/// Uses the identity a + b = (a XOR b) + 2 * (a AND b): XOR is addition without carries, and the AND bits
/// are exactly the carries, each worth double. So a valid pair needs
///
///     and_part = (M - N) / 2, a non-negative whole number, with
///     and_part AND N == 0   (a bit cannot be both "same" and "different").
///
/// Then a and b are determined bit by bit: every bit of and_part is set in both numbers, and every bit of N is
/// set in exactly one of them. Each of the popcount(N) bits of N can go to a or to b, giving 2^popcount(N)
/// ordered pairs (a, b) -- (1, 2) and (2, 1) count separately. These include the pair where a or b is 0, which
/// is not positive; that happens only when and_part = 0 (then a = 0, b = N and a = N, b = 0), so two are
/// removed in that case.
///
/// M and N must be non-negative (Err otherwise). Returns the number of ordered pairs of positive integers
/// (0 if there are none). Supported range: any non-negative `i64`; the count is always representable as an
/// `i64` (at most 2^63 - 2, reached for M = N = i64::MAX).
///
/// Time Complexity: O(log M)
/// Space Complexity: O(1)
pub fn count_pairs(m: i64, n: i64) -> Result<i64, String> {
    if m < 0 || n < 0 {
        return Err("M and N must not be negative".to_string());
    }
    let difference: i64 = m - n;
    if difference < 0 || difference % 2 != 0 {
        return Ok(0);
    }
    let and_part: i64 = difference / 2;
    if (and_part & n) != 0 {
        return Ok(0);
    }
    let bits: u32 = n.count_ones();
    if and_part != 0 {
        // and_part and N are disjoint non-negative i64s, so N has at most 62 set bits here.
        return Ok(1i64 << bits);
    }
    if bits == 63 {
        return Ok(i64::MAX - 1); // 2^63 - 2 does not need the overflowing 1 << 63
    }
    Ok(max((1i64 << bits) - 2, 0)) // drop (0, N) and (N, 0)
}

/// Independent oracle: try every a from 1 to M - 1.
pub fn count_pairs_by_enumeration(m: i64, n: i64) -> i64 {
    let mut count: i64 = 0;
    let mut a: i64 = 1;
    while a < m {
        if (a ^ (m - a)) == n {
            count += 1;
        }
        a += 1;
    }
    count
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

    let cases: Vec<(i64, i64, i64)> = vec![
        (4, 2, 2),  // (1, 3) and (3, 1)
        (10, 4, 2), // (3, 7) and (7, 3)
        (3, 3, 2),  // (1, 2) and (2, 1)
        (2, 0, 1),  // (1, 1)
        (0, 0, 0),
        (5, 6, 0),  // M < N
        (7, 2, 0),  // odd difference
        (6, 6, 2),  // (2, 4) and (4, 2)
        (12, 4, 0), // difference 8 -> and part 4 collides with N = 4
    ];
    let mut number: u32 = 0;
    for c in cases.iter() {
        number += 1;
        let result: i64 = count_pairs(c.0, c.1).unwrap_or(-1);
        let oracle: i64 = count_pairs_by_enumeration(c.0, c.1);
        t.check(
            number,
            result == c.2 && c.2 == oracle,
            &format!(
                "M={}, N={} | Expected: {}, Got: {}, enumeration: {}",
                c.0, c.1, c.2, result, oracle
            ),
        );
    }

    number += 1;
    let mut first_bad: Option<String> = None;
    for m in 0..160i64 {
        if first_bad.is_some() {
            break;
        }
        for n in 0..160i64 {
            if count_pairs(m, n).unwrap_or(-1) != count_pairs_by_enumeration(m, n) {
                first_bad = Some(format!("({}, {})", m, n));
                break;
            }
        }
    }
    t.check(
        number,
        first_bad.is_none(),
        &format!(
            "every 0 <= M, N < 160 matches enumerating a | Bad: {}",
            first_bad.clone().unwrap_or("null".to_string())
        ),
    );

    number += 1;
    t.check(
        number,
        count_pairs((1i64 << 60) + 12, 1i64 << 60).unwrap_or(-1) == 2
            && count_pairs(1_000_000_000_000_000_000i64, 0).unwrap_or(-1) == 1,
        "huge values need no loop (N = 2^60 with M = N + 12 gives 2 pairs; M = 10^18, N = 0 gives the single pair (5*10^17, 5*10^17))",
    );

    number += 1;
    match count_pairs(-1, 0) {
        Ok(_) => t.check(
            number,
            false,
            "negative M | Expected: Err (Java: IllegalArgumentException)",
        ),
        Err(_) => t.check(
            number,
            true,
            "negative input returns Err (Java: IllegalArgumentException)",
        ),
    }

    number += 1;
    t.check(
        number,
        count_pairs(i64::MAX, i64::MAX).unwrap_or(-1) == i64::MAX - 1
            && count_pairs(i64::MAX, 0).unwrap_or(-1) == 0
            && count_pairs(i64::MAX - 1, 0).unwrap_or(-1) == 1
            && count_pairs(i64::MAX, 1i64 << 62).unwrap_or(-1) == 0,
        "i64 extremes: M = N = i64::MAX gives 2^63 - 2 pairs without overflow",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
