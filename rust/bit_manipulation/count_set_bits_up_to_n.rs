// This problem was asked by Pivotal.
//
// Write an algorithm that finds the total number of set bits in all integers
// between 1 and N

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Counts bit by bit instead of integer by integer. Bit i of the numbers 0, 1, 2, ... is a repeating pattern of
/// 2^i zeros followed by 2^i ones (period 2^(i+1)). Among the n + 1 numbers 0..n:
/// - each COMPLETE period contributes 2^i ones;
/// - the final partial period of r = (n + 1) mod 2^(i+1) numbers contributes max(0, r - 2^i) ones (its
///   first 2^i are zeros).
///
/// Summing over every bit position up to the highest set bit of n gives the total. Zero has no set bits, so
/// 0..n and 1..n agree.
///
/// N = 0 gives 0; a negative N returns Err. The total grows like N * log2(N) / 2, which overflows an i64 for N
/// close to 2^63, so the result is a u128 (the Java BigInteger is replaced by i128/u128; N must be below 2^120
/// so that every intermediate value fits, otherwise Err).
///
/// Time Complexity: O(log N) wide-integer steps
/// Space Complexity: O(1)
pub fn count_set_bits_up_to(n: i128) -> Result<u128, String> {
    if n < 0 {
        return Err("N must not be negative".to_string());
    }
    let nu: u128 = n as u128;
    if nu >= (1u128 << 120) {
        return Err("N must be below 2^120".to_string());
    }
    let mut total: u128 = 0;
    let count: u128 = nu + 1;
    let bit_length: u32 = 128 - nu.leading_zeros();
    let mut bit: u32 = 0;
    while bit < bit_length {
        let half: u128 = 1u128 << bit;
        let period: u128 = half << 1;
        let quotient: u128 = count / period;
        let remainder: u128 = count % period;
        total += quotient * half;
        if remainder > half {
            total += remainder - half;
        }
        bit += 1;
    }
    Ok(total)
}

/// Convenience overload for an i64 N (0 to 2^63 - 1). The total is returned as an i64, so Err is returned
/// when it does not fit (N above about 2^57); use the wide overload for such values. A negative N is also Err.
///
/// Time Complexity: O(log N)
/// Space Complexity: O(1)
pub fn count_set_bits_up_to_long(n: i64) -> Result<i64, String> {
    let total: u128 = count_set_bits_up_to(n as i128)?;
    if total > (i64::MAX as u128) {
        return Err("result does not fit in an i64".to_string());
    }
    Ok(total as i64)
}

/// Independent oracle for huge N. With 2^k <= n < 2^(k+1): the numbers below 2^k hold k * 2^(k-1) set bits in
/// total, the numbers 2^k..n each carry the top bit (n - 2^k + 1 of them), and the rest of their bits are those
/// of 0..(n - 2^k).
///
/// Time Complexity: O(log N) recursion levels, one per set bit of N
/// Space Complexity: O(log N)
pub fn count_set_bits_by_recurrence(n: u128) -> u128 {
    if n == 0 {
        return 0;
    }
    let k: u32 = 127 - n.leading_zeros();
    let power: u128 = 1u128 << k;
    (k as u128) * (power >> 1) + (n - power + 1) + count_set_bits_by_recurrence(n - power)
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

    let test_cases: [(i64, i64); 10] = [
        (0, 0),
        (1, 1),
        (2, 2),
        (3, 4),
        (4, 5),
        (7, 12),
        (8, 13),
        (10, 17),
        (15, 32),
        (16, 33),
    ];
    let mut number: u32 = 0;
    for tc in test_cases.iter() {
        number += 1;
        let result: i64 = count_set_bits_up_to_long(tc.0).unwrap();
        t.check(
            number,
            result == tc.1,
            &format!("N={} | Expected: {}, Got: {}", tc.0, tc.1, result),
        );
    }

    number += 1;
    let mut running: i64 = 0;
    let mut bad: Vec<i64> = Vec::new();
    let mut n: i64 = 0;
    while n < 70_000 {
        running += n.count_ones() as i64;
        if count_set_bits_up_to_long(n) != Ok(running) {
            bad.push(n);
        }
        n += 1;
    }
    let bad_head: Vec<i64> = bad.iter().take(3).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "every N from 0 to 69999 equals the running total of count_ones(i) | Bad: {:?}",
            bad_head
        ),
    );

    number += 1;
    let two: i128 = 2;
    let huge: [i128; 7] = [
        two.pow(20) - 1,
        two.pow(20),
        two.pow(40) + 12345,
        10i128.pow(12),
        10i128.pow(18),
        two.pow(64) - 1,
        3 * 10i128.pow(30),
    ];
    let mut bad_huge: Vec<i128> = Vec::new();
    for h in huge.iter() {
        let direct: Result<u128, String> = count_set_bits_up_to(*h);
        let oracle: u128 = count_set_bits_by_recurrence(*h as u128);
        if direct != Ok(oracle) {
            bad_huge.push(*h);
        }
    }
    t.check(
        number,
        bad_huge.is_empty(),
        &format!(
            "huge N (up to 3 * 10^30) matches the independent recurrence | Bad: {:?}",
            bad_huge
        ),
    );

    number += 1;
    let mut ok = true;
    let mut k: u32 = 1;
    while k < 64 {
        let expected: u128 = (k as u128) * (1u128 << (k - 1));
        let arg: i128 = (1i128 << k) - 1;
        ok &= count_set_bits_up_to(arg) == Ok(expected);
        k += 1;
    }
    t.check(
        number,
        ok,
        "for N = 2^k - 1 the total is exactly k * 2^(k-1)",
    );

    number += 1;
    let threw_long: bool = count_set_bits_up_to_long(-1).is_err();
    let threw_big: bool = count_set_bits_up_to(-1).is_err();
    t.check(
        number,
        threw_long && threw_big,
        "negative N returns Err (Java: IllegalArgumentException)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
