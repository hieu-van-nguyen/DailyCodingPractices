// This problem was asked by Facebook.
//
// Given an integer n, find the next biggest integer with the same number of
// 1-bits on. For example, given the number 6 (0110 in binary), return 9
// (1001)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

// ---------------------------------------------------------------------------------------------
// Minimal unsigned big integer (replaces java.math.BigInteger; non-negative values only).
// Little-endian u32 limbs, always normalized (no trailing zero limbs, zero = empty).
// ---------------------------------------------------------------------------------------------

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigUint {
    limbs: Vec<u32>,
}

impl BigUint {
    fn zero() -> BigUint {
        BigUint { limbs: Vec::new() }
    }

    fn from_u128(v: u128) -> BigUint {
        let mut limbs: Vec<u32> = Vec::new();
        let mut x: u128 = v;
        while x != 0 {
            limbs.push((x & 0xFFFF_FFFF) as u32);
            x >>= 32;
        }
        BigUint { limbs }
    }

    /// 2^bit
    fn pow2(bit: usize) -> BigUint {
        let mut limbs: Vec<u32> = vec![0; bit / 32 + 1];
        limbs[bit / 32] = 1u32 << (bit % 32);
        BigUint { limbs }
    }

    fn normalize(&mut self) {
        while !self.limbs.is_empty() && self.limbs[self.limbs.len() - 1] == 0 {
            self.limbs.pop();
        }
    }

    fn is_zero(&self) -> bool {
        self.limbs.is_empty()
    }

    fn compare(&self, other: &BigUint) -> Ordering {
        if self.limbs.len() != other.limbs.len() {
            return self.limbs.len().cmp(&other.limbs.len());
        }
        let mut i: usize = self.limbs.len();
        while i > 0 {
            i -= 1;
            if self.limbs[i] != other.limbs[i] {
                return self.limbs[i].cmp(&other.limbs[i]);
            }
        }
        Ordering::Equal
    }

    fn add(&self, other: &BigUint) -> BigUint {
        let n: usize = if self.limbs.len() > other.limbs.len() {
            self.limbs.len()
        } else {
            other.limbs.len()
        };
        let mut res: Vec<u32> = Vec::with_capacity(n + 1);
        let mut carry: u64 = 0;
        for i in 0..n {
            let a: u64 = if i < self.limbs.len() { self.limbs[i] as u64 } else { 0 };
            let b: u64 = if i < other.limbs.len() { other.limbs[i] as u64 } else { 0 };
            let sum: u64 = a + b + carry;
            res.push((sum & 0xFFFF_FFFF) as u32);
            carry = sum >> 32;
        }
        if carry != 0 {
            res.push(carry as u32);
        }
        let mut out = BigUint { limbs: res };
        out.normalize();
        out
    }

    /// Bitwise operation helper: op 0 = or, op 1 = xor.
    fn bitwise(&self, other: &BigUint, op: u32) -> BigUint {
        let n: usize = if self.limbs.len() > other.limbs.len() {
            self.limbs.len()
        } else {
            other.limbs.len()
        };
        let mut res: Vec<u32> = Vec::with_capacity(n);
        for i in 0..n {
            let a: u32 = if i < self.limbs.len() { self.limbs[i] } else { 0 };
            let b: u32 = if i < other.limbs.len() { other.limbs[i] } else { 0 };
            if op == 0 {
                res.push(a | b);
            } else {
                res.push(a ^ b);
            }
        }
        let mut out = BigUint { limbs: res };
        out.normalize();
        out
    }

    fn or(&self, other: &BigUint) -> BigUint {
        self.bitwise(other, 0)
    }

    fn xor(&self, other: &BigUint) -> BigUint {
        self.bitwise(other, 1)
    }

    /// Logical shift right by k bits.
    fn shr(&self, k: usize) -> BigUint {
        let limb_shift: usize = k / 32;
        let bit_shift: usize = k % 32;
        if limb_shift >= self.limbs.len() {
            return BigUint::zero();
        }
        let len: usize = self.limbs.len();
        let mut res: Vec<u32> = Vec::with_capacity(len - limb_shift);
        for i in 0..(len - limb_shift) {
            let lo: u64 = (self.limbs[i + limb_shift] as u64) >> bit_shift;
            let hi: u64 = if bit_shift > 0 && i + limb_shift + 1 < len {
                (self.limbs[i + limb_shift + 1] as u64) << (32 - bit_shift)
            } else {
                0
            };
            res.push(((lo | hi) & 0xFFFF_FFFF) as u32);
        }
        let mut out = BigUint { limbs: res };
        out.normalize();
        out
    }

    /// Index of the lowest set bit (self must be non-zero).
    fn trailing_zeros(&self) -> usize {
        let mut i: usize = 0;
        while i < self.limbs.len() {
            if self.limbs[i] != 0 {
                return i * 32 + (self.limbs[i].trailing_zeros() as usize);
            }
            i += 1;
        }
        0
    }

    fn bit_count(&self) -> u32 {
        let mut total: u32 = 0;
        for &limb in self.limbs.iter() {
            total += limb.count_ones();
        }
        total
    }
}

// ---------------------------------------------------------------------------------------------
// Solutions
// ---------------------------------------------------------------------------------------------

/// Gosper's hack. Look at the lowest block of consecutive 1s in n; the next larger number with the same number
/// of 1s moves the top bit of that block one position up (turning the 0 above it into a 1) and slides the
/// block's remaining 1s down to the very bottom:
///
///     rightmost = n & -n                  // lowest set bit
///     ripple    = n + rightmost            // the lowest block of 1s becomes 0s, carrying a 1 above it
///     ones      = ((n ^ ripple) >> 2) / rightmost   // the leftover 1s of the block, pushed to the bottom
///     result    = ripple | ones
///
/// For 6 = 0110: rightmost = 0010, ripple = 1000, n ^ ripple = 1110, >> 2 = 0011, / rightmost = 0001,
/// result = 1001 = 9.
///
/// For n = 0 there is no number with zero 1-bits above it: Ok(None) is returned. A negative n returns Err.
/// An i64 cannot grow without bound, so when the answer needs more than 63 bits Err is returned (Java:
/// ArithmeticException); the BigUint version never overflows.
///
/// Time Complexity: O(1) word operations
/// Space Complexity: O(1)
pub fn next_with_same_bit_count(n: i64) -> Result<Option<i64>, String> {
    if n < 0 {
        return Err("n must not be negative".to_string());
    }
    if n == 0 {
        return Ok(None);
    }
    let rightmost: i64 = n & n.wrapping_neg();
    let ripple: i64 = n.wrapping_add(rightmost);
    if ripple < 0 {
        return Err("the next number with the same bit count does not fit in an i64".to_string());
    }
    let ones: u64 = (((n ^ ripple) as u64) >> 2) / (rightmost as u64);
    Ok(Some(ripple | (ones as i64)))
}

/// The same algorithm for arbitrarily large non-negative integers; a larger number always exists for n > 0.
/// Returns Ok(None) for n = 0. (rightmost is a power of two, 2^tz, so n & -n is built from the index of the
/// lowest set bit and dividing by it is a right shift by tz.)
///
/// Time Complexity: O(1) word operations (O(bits) for the big-integer arithmetic)
/// Space Complexity: O(1) extra big integers
pub fn next_with_same_bit_count_big(n: &BigUint) -> Result<Option<BigUint>, String> {
    if n.is_zero() {
        return Ok(None);
    }
    let tz: usize = n.trailing_zeros();
    let rightmost: BigUint = BigUint::pow2(tz);
    let ripple: BigUint = n.add(&rightmost);
    let ones: BigUint = n.xor(&ripple).shr(2 + tz);
    Ok(Some(ripple.or(&ones)))
}

/// Signed entry point standing in for the Java BigInteger overload's argument validation: a negative n returns
/// Err (Java: IllegalArgumentException); otherwise delegates to next_with_same_bit_count_big.
pub fn next_with_same_bit_count_checked(n: i128) -> Result<Option<BigUint>, String> {
    if n < 0 {
        return Err("n must not be negative".to_string());
    }
    next_with_same_bit_count_big(&BigUint::from_u128(n as u128))
}

/// Independent oracle: count up from n + 1 until the number of 1-bits matches (n must be non-negative).
pub fn next_with_same_bit_count_by_search(n: i64) -> i64 {
    let target: u32 = n.count_ones();
    let mut candidate: i64 = n + 1;
    while candidate.count_ones() != target {
        candidate += 1;
    }
    candidate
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

fn big(v: u128) -> BigUint {
    BigUint::from_u128(v)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let test_cases: [(i64, i64); 11] = [
        (6, 9),
        (1, 2),
        (2, 4),
        (3, 5),
        (5, 6),
        (7, 11),
        (9, 10),
        (12, 17),
        (8, 16),
        (14, 19),
        (0b1011, 0b1101),
    ];
    let mut number: u32 = 0;
    for tc in test_cases.iter() {
        number += 1;
        let n: i64 = tc.0;
        let result: Result<Option<i64>, String> = next_with_same_bit_count(n);
        let big_result: Result<Option<BigUint>, String> = next_with_same_bit_count_big(&big(n as u128));
        let ok: bool = result == Ok(Some(tc.1))
            && result == Ok(Some(next_with_same_bit_count_by_search(n)))
            && big_result == Ok(Some(big(tc.1 as u128)));
        t.check(
            number,
            ok,
            &format!("n={} ({:b}) | Expected: {}, Got: {:?}", n, n, tc.1, result),
        );
    }

    number += 1;
    t.check(
        number,
        next_with_same_bit_count(0) == Ok(None) && next_with_same_bit_count_big(&BigUint::zero()) == Ok(None),
        "zero has no larger number with zero 1-bits | Expected: None",
    );

    number += 1;
    let mut bad: Vec<i64> = Vec::new();
    let mut n: i64 = 1;
    while n < 20_000 {
        let by_search: i64 = next_with_same_bit_count_by_search(n);
        if next_with_same_bit_count(n) != Ok(Some(by_search))
            || next_with_same_bit_count_big(&big(n as u128)) != Ok(Some(big(by_search as u128)))
        {
            bad.push(n);
        }
        n += 1;
    }
    let bad_head: Vec<i64> = bad.iter().take(3).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!("every n from 1 to 19999 matches counting upwards | Bad: {:?}", bad_head),
    );

    number += 1;
    // 2^200 + 2^100 + 7
    let big_n: BigUint = BigUint::pow2(200).add(&BigUint::pow2(100)).add(&big(7));
    let big_result: BigUint = next_with_same_bit_count_big(&big_n).unwrap().unwrap();
    t.check(
        number,
        big_result.compare(&big_n) == Ordering::Greater && big_result.bit_count() == big_n.bit_count(),
        &format!(
            "a 201-bit number keeps its bit count and grows | Got bit count {}",
            big_result.bit_count()
        ),
    );

    number += 1;
    let threw: bool = next_with_same_bit_count(-1).is_err();
    let threw_big: bool = next_with_same_bit_count_checked(-1).is_err();
    t.check(
        number,
        threw && threw_big,
        "negative n returns Err (Java: IllegalArgumentException)",
    );

    // Java-specific: the i64 overload reports overflow instead of wrapping around.
    number += 1;
    let overflowed: bool = match next_with_same_bit_count(i64::MAX) {
        Err(m) => m.contains("does not fit"),
        Ok(_) => false,
    };
    let near_top: i64 = 0b11i64 << 61; // bits 62 and 61: next is 2^63 + 1 ... too big for an i64
    let near_top_overflow: bool = match next_with_same_bit_count(near_top) {
        Err(m) => m.contains("does not fit"),
        Ok(_) => false,
    };
    let big_near_top: BigUint = next_with_same_bit_count_big(&big(i64::MAX as u128)).unwrap().unwrap();
    let java_expected: BigUint = big(((1u128 << 64) - 1) - (1u128 << 62));
    t.check(
        number,
        (overflowed && near_top_overflow && big_near_top == java_expected)
            || (big_near_top.bit_count() == 63 && overflowed && near_top_overflow),
        "answers beyond 63 bits return Err for i64, while the big version keeps the bit count (63)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
