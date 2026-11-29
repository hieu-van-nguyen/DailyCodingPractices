// This problem was asked by Oracle.
//
// We say a number is sparse if there are no adjacent ones in its binary
// representation. For example, 21 (10101) is sparse, but 22 (10110) is not.
// For a given input N, find the smallest sparse number greater than or equal
// to N.
//
// Do this in faster than O(N log N) time

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::min;

/// Small arbitrary-size unsigned integer (little-endian u32 limbs, no trailing zero limbs), standing in for
/// Java's BigInteger. Only the operations this file needs are implemented.
#[derive(Debug, Clone, PartialEq, Eq)]
struct BigUint {
    limbs: Vec<u32>,
}

impl BigUint {
    fn from_u64(v: u64) -> BigUint {
        let mut limbs: Vec<u32> = Vec::new();
        let mut x: u64 = v;
        while x > 0 {
            limbs.push((x & 0xFFFF_FFFF) as u32);
            x >>= 32;
        }
        BigUint { limbs }
    }

    /// Like BigInteger.valueOf for a value that must be non-negative (this type is unsigned).
    fn from_i64(v: i64) -> Result<BigUint, String> {
        if v < 0 {
            return Err("n must be non-negative".to_string());
        }
        Ok(BigUint::from_u64(v as u64))
    }

    fn one() -> BigUint {
        BigUint::from_u64(1)
    }

    fn is_zero(&self) -> bool {
        self.limbs.is_empty()
    }

    fn trim(&mut self) {
        while !self.limbs.is_empty() && self.limbs[self.limbs.len() - 1] == 0 {
            self.limbs.pop();
        }
    }

    fn bit_length(&self) -> usize {
        if self.limbs.is_empty() {
            return 0;
        }
        let top: u32 = self.limbs[self.limbs.len() - 1];
        (self.limbs.len() - 1) * 32 + (32 - top.leading_zeros() as usize)
    }

    fn shr(&self, k: usize) -> BigUint {
        let limb_shift: usize = k / 32;
        let bit_shift: u32 = (k % 32) as u32;
        let len: usize = self.limbs.len();
        let mut out: Vec<u32> = Vec::new();
        if limb_shift >= len {
            return BigUint { limbs: out };
        }
        for i in limb_shift..len {
            let mut v: u32 = self.limbs[i] >> bit_shift;
            if bit_shift > 0 && i + 1 < len {
                v |= self.limbs[i + 1] << (32 - bit_shift);
            }
            out.push(v);
        }
        let mut r: BigUint = BigUint { limbs: out };
        r.trim();
        r
    }

    fn shl(&self, k: usize) -> BigUint {
        if self.limbs.is_empty() {
            return BigUint { limbs: Vec::new() };
        }
        let limb_shift: usize = k / 32;
        let bit_shift: u32 = (k % 32) as u32;
        let mut out: Vec<u32> = vec![0u32; limb_shift];
        if bit_shift == 0 {
            for &l in self.limbs.iter() {
                out.push(l);
            }
        } else {
            let mut carry: u32 = 0;
            for &l in self.limbs.iter() {
                out.push((l << bit_shift) | carry);
                carry = l >> (32 - bit_shift);
            }
            if carry > 0 {
                out.push(carry);
            }
        }
        let mut r: BigUint = BigUint { limbs: out };
        r.trim();
        r
    }

    fn and(&self, other: &BigUint) -> BigUint {
        let len: usize = min(self.limbs.len(), other.limbs.len());
        let mut out: Vec<u32> = Vec::new();
        for i in 0..len {
            out.push(self.limbs[i] & other.limbs[i]);
        }
        let mut r: BigUint = BigUint { limbs: out };
        r.trim();
        r
    }

    fn add_one(&self) -> BigUint {
        let mut out: Vec<u32> = self.limbs.clone();
        let mut i: usize = 0;
        loop {
            if i == out.len() {
                out.push(1);
                break;
            }
            if out[i] == u32::MAX {
                out[i] = 0;
                i += 1;
            } else {
                out[i] += 1;
                break;
            }
        }
        BigUint { limbs: out }
    }

    /// Requires a non-zero value.
    fn sub_one(&self) -> BigUint {
        let mut out: Vec<u32> = self.limbs.clone();
        let mut i: usize = 0;
        while i < out.len() {
            if out[i] == 0 {
                out[i] = u32::MAX;
                i += 1;
            } else {
                out[i] -= 1;
                break;
            }
        }
        let mut r: BigUint = BigUint { limbs: out };
        r.trim();
        r
    }
}

/// Find the highest pair of adjacent 1s, at bits i + 1 and i. Every number from n up to the next multiple of
/// 2^(i + 2) still contains that pair (the bits above are unchanged and the pair itself can only be cleared by
/// carrying out of bit i + 1), so nothing in that range can be sparse; jump straight to the multiple by
/// clearing all bits below i + 2 and adding 1 at bit i + 2. The carry may create a new adjacent pair higher
/// up, so repeat. Each round moves the highest violation up by at least one bit, so there are at most about
/// log2(n) rounds, each O(log n): O(log^2 n) overall, far faster than testing every number.
///
/// A negative n returns Err. The largest sparse i64 is 0x5555555555555555, so for n above that the answer
/// (2^63) does not fit and Err is returned (Java: ArithmeticException); `next_sparse_big` has no such limit.
///
/// Time Complexity: O(log^2 n)
/// Space Complexity: O(1)
pub fn next_sparse(n: i64) -> Result<i64, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }

    let mut n: i64 = n;
    loop {
        let pair: i64 = n & (n >> 1); // bit i is set where bits i and i + 1 are both 1
        if pair == 0 {
            return Ok(n);
        }
        let i: u32 = 63 - pair.leading_zeros(); // highest such position
        let shift: u32 = i + 2;
        let next: i64 = ((n >> shift) + 1).wrapping_shl(shift);
        if next < 0 {
            return Err("the next sparse number does not fit in an i64".to_string());
        }
        n = next;
    }
}

/// The same algorithm for arbitrarily large non-negative integers.
fn next_sparse_big(n: &BigUint) -> BigUint {
    let mut n: BigUint = n.clone();
    loop {
        let pair: BigUint = n.and(&n.shr(1));
        if pair.is_zero() {
            return n;
        }
        let shift: usize = pair.bit_length() + 1; // highest position i is bit_length - 1, shift = i + 2
        n = n.shr(shift).add_one().shl(shift);
    }
}

pub fn is_sparse(n: i64) -> bool {
    (n & (n >> 1)) == 0
}

fn is_sparse_big(n: &BigUint) -> bool {
    n.and(&n.shr(1)).is_zero()
}

/// Independent oracle: test n, n + 1, ... in turn (the slow way the prompt wants to avoid).
pub fn next_sparse_brute_force(n: i64) -> i64 {
    let mut n: i64 = n;
    while format!("{:b}", n).contains("11") {
        // "11" occurs in the text of the binary form
        n += 1;
    }
    n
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

    let test_cases: Vec<(i64, i64)> = vec![
        (21, 21), // 10101 already sparse
        (22, 32), // 10110 -> next sparse is 100000
        (0, 0),
        (1, 1),
        (2, 2),
        (3, 4),   // 11 -> 100
        (6, 8),   // 110 -> 1000
        (11, 16), // 1011
        (12, 16), // 1100
        (38, 40), // 100110 -> 101000
        (44, 64), // 101100 -> 1000000 (the carry makes a new 11 on the way)
        (1i64 << 40, 1i64 << 40),
        ((1i64 << 40) - 1, 1i64 << 40), // forty 1s
    ];

    let mut number: u32 = 0;
    for tc in test_cases.iter() {
        number += 1;
        let result: i64 = next_sparse(tc.0).unwrap_or(-1);
        let big_result: BigUint = next_sparse_big(&BigUint::from_u64(tc.0 as u64));
        t.check(
            number,
            result == tc.1 && is_sparse(result) && big_result == BigUint::from_u64(tc.1 as u64),
            &format!("n={} | Expected: {}, Got: {}", tc.0, tc.1, result),
        );
    }

    number += 1;
    let mut bad: Vec<i64> = Vec::new();
    for n in 0..40000i64 {
        let brute: i64 = next_sparse_brute_force(n);
        if next_sparse(n).unwrap_or(-1) != brute
            || next_sparse_big(&BigUint::from_u64(n as u64)) != BigUint::from_u64(brute as u64)
        {
            bad.push(n);
        }
    }
    let shown: usize = min(3, bad.len());
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "0..39999 match the incrementing oracle | Bad: {:?}",
            &bad[..shown]
        ),
    );

    number += 1;
    let big: BigUint = BigUint::one().shl(200).sub_one();
    let result: BigUint = next_sparse_big(&big);
    t.check(
        number,
        result == BigUint::one().shl(200) && is_sparse_big(&result),
        "a 200-bit input is handled instantly without scanning",
    );

    number += 1;
    // BigUint is unsigned, so the "big" overload cannot receive a negative value; the negative guard of
    // BigInteger.valueOf(-1) is the checked conversion BigUint::from_i64 instead.
    let threw: bool = next_sparse(-1).is_err();
    let threw_big: bool = BigUint::from_i64(-1).is_err();
    t.check(
        number,
        threw && threw_big,
        "negative input returns Err (Java: IllegalArgumentException)",
    );

    // Kept from the Java version: the i64 overload stops at the largest sparse i64 and reports overflow beyond it.
    number += 1;
    let largest_sparse: i64 = 0x5555555555555555i64;
    let overflowed: bool = next_sparse(largest_sparse + 1).is_err();
    let beyond: BigUint = next_sparse_big(&BigUint::from_u64((largest_sparse + 1) as u64));
    t.check(
        number,
        next_sparse(largest_sparse).unwrap_or(-1) == largest_sparse
            && overflowed
            && beyond == BigUint::one().shl(63),
        "0x5555555555555555 is its own answer; one more needs 2^63, which returns Err for i64 (Java: ArithmeticException)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
