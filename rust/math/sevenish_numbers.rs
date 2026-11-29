// This problem was asked by Zillow.
//
// Let's define a "sevenish" number to be one which is either a power of 7,
// or the sum of unique powers of 7. The first few sevenish numbers are 1, 7,
// 8, 49, and so on. Create an algorithm to find the nth sevenish number

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

// ---------------------------------------------------------------------------
// Minimal unsigned big integer (Java used BigInteger): little-endian limbs in
// base 10^9, no trailing zero limbs, zero is the empty vector.
// ---------------------------------------------------------------------------

const BASE: u64 = 1_000_000_000;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigUint {
    digits: Vec<u32>,
}

impl BigUint {
    fn zero() -> BigUint {
        BigUint { digits: Vec::new() }
    }

    fn from_u64(v: u64) -> BigUint {
        let mut rest: u64 = v;
        let mut digits: Vec<u32> = Vec::new();
        while rest > 0 {
            digits.push((rest % BASE) as u32);
            rest /= BASE;
        }
        BigUint { digits }
    }

    fn trim(&mut self) {
        while let Some(&last) = self.digits.last() {
            if last == 0 {
                self.digits.pop();
            } else {
                break;
            }
        }
    }

    fn add(&self, other: &BigUint) -> BigUint {
        let n = if self.digits.len() > other.digits.len() {
            self.digits.len()
        } else {
            other.digits.len()
        };
        let mut digits: Vec<u32> = Vec::new();
        let mut carry: u64 = 0;
        for i in 0..n {
            let a: u64 = if i < self.digits.len() { self.digits[i] as u64 } else { 0 };
            let b: u64 = if i < other.digits.len() { other.digits[i] as u64 } else { 0 };
            let s: u64 = a + b + carry;
            digits.push((s % BASE) as u32);
            carry = s / BASE;
        }
        if carry > 0 {
            digits.push(carry as u32);
        }
        let mut result = BigUint { digits };
        result.trim();
        result
    }

    fn mul_small(&self, m: u32) -> BigUint {
        let mut digits: Vec<u32> = Vec::new();
        let mut carry: u64 = 0;
        for i in 0..self.digits.len() {
            let cur: u64 = (self.digits[i] as u64) * (m as u64) + carry;
            digits.push((cur % BASE) as u32);
            carry = cur / BASE;
        }
        while carry > 0 {
            digits.push((carry % BASE) as u32);
            carry /= BASE;
        }
        let mut result = BigUint { digits };
        result.trim();
        result
    }

    /// Floor division by a small positive number.
    fn div_small(&self, d: u32) -> BigUint {
        let mut digits: Vec<u32> = vec![0; self.digits.len()];
        let mut rem: u64 = 0;
        let divisor: u64 = d as u64;
        for i in (0..self.digits.len()).rev() {
            let cur: u64 = rem * BASE + (self.digits[i] as u64);
            digits[i] = (cur / divisor) as u32;
            rem = cur % divisor;
        }
        let mut result = BigUint { digits };
        result.trim();
        result
    }

    /// Subtracts one; the value must be nonzero.
    fn sub_one(&self) -> BigUint {
        let mut digits: Vec<u32> = self.digits.clone();
        let mut i: usize = 0;
        while i < digits.len() {
            if digits[i] == 0 {
                digits[i] = (BASE - 1) as u32;
                i += 1;
            } else {
                digits[i] -= 1;
                break;
            }
        }
        let mut result = BigUint { digits };
        result.trim();
        result
    }

    fn pow_small(base: u32, exp: usize) -> BigUint {
        let mut result = BigUint::from_u64(1);
        for _ in 0..exp {
            result = result.mul_small(base);
        }
        result
    }

    /// The value as a u64 if it fits.
    fn to_u64(&self) -> Option<u64> {
        let mut acc: u64 = 0;
        for i in (0..self.digits.len()).rev() {
            acc = acc.checked_mul(BASE)?;
            acc = acc.checked_add(self.digits[i] as u64)?;
        }
        Some(acc)
    }

    fn to_dec(&self) -> String {
        if self.digits.is_empty() {
            return String::from("0");
        }
        let last = self.digits.len() - 1;
        let mut s = String::new();
        s.push_str(&format!("{}", self.digits[last]));
        for i in (0..last).rev() {
            s.push_str(&format!("{:09}", self.digits[i]));
        }
        s
    }
}

/// Sevenish numbers are exactly the numbers whose base-7 digits are all 0 or 1, and they are ordered like
/// binary numbers: choosing which powers of 7 to include is choosing a subset, and subsets of
/// {7^0, 7^1, ...} sorted by sum are in the same order as the binary numbers that mark them. So the nth
/// sevenish number is the binary representation of n reread in base 7: n = 3 is 11 in binary, which gives
/// 7 + 1 = 8; n = 4 is 100 and gives 49.
///
/// Counting starts at 1 (the first sevenish number is 1 = 7^0). Returns `Err` for n < 1. The result is a
/// big integer because it grows like n^2.8 (about 7^63 for a 63-bit n). Java accepted any BigInteger n; here
/// n is a u128 (up to 128 bits), which is far more than any practical input.
///
/// Time Complexity: O(log n) multiplications
/// Space Complexity: O(1) extra big numbers
pub fn nth_sevenish_u128(n: u128) -> Result<BigUint, String> {
    if n < 1 {
        return Err(String::from("n must be at least 1"));
    }
    let mut result = BigUint::zero();
    let mut power = BigUint::from_u64(1);
    let bit_length: u32 = 128 - n.leading_zeros();
    for bit in 0..bit_length {
        if (n >> bit) & 1 == 1 {
            result = result.add(&power);
        }
        power = power.mul_small(7);
    }
    Ok(result)
}

pub fn nth_sevenish(n: i64) -> Result<BigUint, String> {
    if n < 1 {
        return Err(String::from("n must be at least 1"));
    }
    nth_sevenish_u128(n as u128)
}

/// Independent oracle: scan the integers and keep those whose base-7 digits are all 0 or 1.
pub fn sevenish_numbers_brute_force(count: usize) -> Vec<i64> {
    let mut found: Vec<i64> = Vec::new();
    let mut candidate: i64 = 0;
    while found.len() < count {
        candidate += 1;
        let mut all_zero_or_one = true;
        let mut rest: i64 = candidate;
        while rest > 0 {
            if rest % 7 > 1 {
                all_zero_or_one = false;
                break;
            }
            rest /= 7;
        }
        if all_zero_or_one {
            found.push(candidate);
        }
    }
    found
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

    let test_cases: Vec<(i64, u64)> = vec![(1, 1), (2, 7), (3, 8), (4, 49), (5, 50), (6, 56), (7, 57), (8, 343)];
    let mut number: u32 = 0;
    for case in &test_cases {
        number += 1;
        let result = nth_sevenish(case.0).unwrap();
        t.check(
            number,
            result == BigUint::from_u64(case.1),
            &format!("n={} | Expected: {}, Got: {}", case.0, case.1, result.to_dec()),
        );
    }

    number += 1;
    let expected: Vec<i64> = sevenish_numbers_brute_force(100);
    let mut result: Vec<i64> = Vec::new();
    for n in 1..=100i64 {
        result.push(nth_sevenish(n).unwrap().to_u64().unwrap() as i64);
    }
    let mut mismatch = String::from("none");
    for i in 0..100 {
        if result[i] != expected[i] {
            mismatch = format!("({}, {})", result[i], expected[i]);
            break;
        }
    }
    t.check(
        number,
        result == expected,
        &format!("the first 100 match a scan of the integers | First mismatch: {}", mismatch),
    );

    number += 1;
    let sixty_ones = BigUint::pow_small(7, 60).sub_one().div_small(6);
    let two_pow_60_minus_1: u128 = (1u128 << 60) - 1;
    t.check(
        number,
        nth_sevenish_u128(two_pow_60_minus_1).unwrap() == sixty_ones,
        "n = 2^60 - 1 is the sum of the first 60 powers of 7",
    );

    number += 1;
    match nth_sevenish(0) {
        Ok(_) => t.check(number, false, "n = 0 | Expected: an error (Err)"),
        Err(_) => t.check(number, true, "n = 0 is rejected (Err)"),
    }

    // Java-specific wording kept: the largest 64-bit n still works (result needs a big integer) and negative n is rejected too.
    number += 1;
    let negative_rejected = nth_sevenish(-5).is_err();
    let sixty_three_ones = BigUint::pow_small(7, 63).sub_one().div_small(6);
    t.check(
        number,
        negative_rejected && nth_sevenish(i64::MAX).unwrap() == sixty_three_ones,
        "n = -5 is rejected; n = i64::MAX (63 one-bits) gives the sum of the first 63 powers of 7",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
