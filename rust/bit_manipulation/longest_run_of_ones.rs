// This problem was asked by Stripe.
//
// Given an integer n, return the length of the longest consecutive run of
// 1s in its binary representation.
//
// For example, given 156, you should return 3

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// 156 is 10011100 in binary. The trick: `n & (n << 1)` shortens every run of 1s by one, because each 1
/// survives only if the bit to its right (after the shift) is also 1. Repeating until n is 0 therefore takes as
/// many rounds as the longest run is long, with no per-bit scanning.
///
/// Supports every non-negative i64. A negative n returns Err (a negative number's two's complement form
/// would give a width-dependent answer). Use `longest_run_of_ones_big` for larger values.
///
/// Time Complexity: O(L) for a longest run of length L, at most O(log n)
/// Space Complexity: O(1)
pub fn longest_run_of_ones(n: i64) -> Result<i32, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }

    let mut x: i64 = n;
    let mut rounds: i32 = 0;
    while x != 0 {
        // Shifting left only drops bits above bit 63; for n >= 0 bit 63 of x << 1 is at most bit 62 of x.
        x &= x << 1;
        rounds += 1;
    }
    Ok(rounds)
}

/// The same algorithm for the full non-negative i128 range (stands in for the Java BigInteger overload).
pub fn longest_run_of_ones_big(n: i128) -> Result<i32, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }

    let mut x: u128 = n as u128;
    let mut rounds: i32 = 0;
    while x != 0 {
        x &= x << 1;
        rounds += 1;
    }
    Ok(rounds)
}

/// Independent oracle: walk the bits, tracking the current and best run (n must be non-negative).
pub fn longest_run_of_ones_by_scanning(n: i64) -> i32 {
    let mut x: u64 = n as u64;
    let mut best: i32 = 0;
    let mut current: i32 = 0;
    while x != 0 {
        if (x & 1) != 0 {
            current += 1;
            if current > best {
                best = current;
            }
        } else {
            current = 0;
        }
        x >>= 1;
    }
    best
}

/// Independent oracle for i128 values (n must be non-negative).
pub fn longest_run_of_ones_by_scanning_big(n: i128) -> i32 {
    let x: u128 = n as u128;
    let bit_length: u32 = 128 - x.leading_zeros();
    let mut best: i32 = 0;
    let mut current: i32 = 0;
    let mut bit: u32 = 0;
    while bit < bit_length {
        if ((x >> bit) & 1) != 0 {
            current += 1;
            if current > best {
                best = current;
            }
        } else {
            current = 0;
        }
        bit += 1;
    }
    best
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

    let test_cases: [(i64, i32); 10] = [
        (156, 3), // 10011100
        (0, 0),
        (1, 1),
        (2, 1), // 10
        (7, 3),
        (8, 1),
        (255, 8),
        (256, 1),
        (0b1011101111, 4),
        (0b110111011111, 5),
    ];

    let mut number: u32 = 0;
    for tc in test_cases.iter() {
        number += 1;
        let n: i64 = tc.0;
        let result: i32 = longest_run_of_ones(n).unwrap();
        let big_result: Result<i32, String> = longest_run_of_ones_big(n as i128);
        t.check(
            number,
            result == tc.1 && big_result == Ok(result),
            &format!("n={} ({:b}) | Expected: {}, Got: {}", n, n, tc.1, result),
        );
    }

    number += 1;
    let hundred_ones: i128 = (1i128 << 100) - 1; // one hundred 1s
    let hundred_result: Result<i32, String> = longest_run_of_ones_big(hundred_ones);
    t.check(
        number,
        hundred_result == Ok(100) && longest_run_of_ones_by_scanning_big(hundred_ones) == 100,
        &format!(
            "n=2^100-1 (one hundred 1s, wide overload) | Expected: 100, Got: {:?}",
            hundred_result
        ),
    );

    number += 1;
    let mut bad: Vec<i64> = Vec::new();
    let mut n: i64 = 0;
    while n < 50000 {
        let scan: i32 = longest_run_of_ones_by_scanning(n);
        let scan_big: i32 = longest_run_of_ones_by_scanning_big(n as i128);
        if longest_run_of_ones(n) != Ok(scan) || longest_run_of_ones_big(n as i128) != Ok(scan_big) {
            bad.push(n);
        }
        n += 1;
    }
    let bad_head: Vec<i64> = bad.iter().take(3).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!("0..49999 match the bit-scanning oracle | Bad: {:?}", bad_head),
    );

    number += 1;
    let threw: bool = longest_run_of_ones(-1).is_err();
    let threw_big: bool = longest_run_of_ones_big(-1).is_err();
    t.check(
        number,
        threw && threw_big,
        "negative input returns Err (Java: IllegalArgumentException)",
    );

    // Java-specific: the full 63-bit range of i64, where a naive left shift could lose the top bit.
    number += 1;
    let r_max: Result<i32, String> = longest_run_of_ones(i64::MAX);
    let r_62: Result<i32, String> = longest_run_of_ones(1i64 << 62);
    let r_hole: Result<i32, String> = longest_run_of_ones(i64::MAX - (1i64 << 31));
    t.check(
        number,
        r_max == Ok(63) && r_62 == Ok(1) && r_hole == Ok(31),
        "i64::MAX has a run of 63; a hole at bit 31 leaves 31",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
