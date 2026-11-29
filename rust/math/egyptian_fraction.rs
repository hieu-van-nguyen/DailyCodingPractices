// This problem was asked by Palantir.
//
// The ancient Egyptians used to express fractions as a sum of several terms
// where each numerator is one. For example, 4 / 13 can be represented as
// 1 / 4 + 1 / 18 + 1 / 468.
//
// Create an algorithm to turn an ordinary fraction a / b, where a < b, into
// an Egyptian fraction.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::fmt;

const BASE: u64 = 1_000_000_000;

/// Minimal unsigned big integer in base 10^9 (little-endian limbs, no trailing zero limbs, zero = empty),
/// standing in for Java's BigInteger. Only the operations needed here are provided.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigUint {
    limbs: Vec<u64>,
}

impl BigUint {
    pub fn zero() -> BigUint {
        BigUint { limbs: Vec::new() }
    }

    pub fn from_u64(mut v: u64) -> BigUint {
        let mut limbs: Vec<u64> = Vec::new();
        while v > 0 {
            limbs.push(v % BASE);
            v /= BASE;
        }
        BigUint { limbs }
    }

    fn trim(&mut self) {
        while let Some(&last) = self.limbs.last() {
            if last == 0 {
                self.limbs.pop();
            } else {
                break;
            }
        }
    }

    pub fn is_zero(&self) -> bool {
        self.limbs.is_empty()
    }

    /// Returns the value as u64 if it fits, otherwise None.
    pub fn to_u64(&self) -> Option<u64> {
        let mut acc: u128 = 0;
        for i in (0..self.limbs.len()).rev() {
            acc = acc * (BASE as u128) + self.limbs[i] as u128;
            if acc > u64::MAX as u128 {
                return None;
            }
        }
        Some(acc as u64)
    }

    pub fn add(&self, o: &BigUint) -> BigUint {
        let len = if self.limbs.len() > o.limbs.len() { self.limbs.len() } else { o.limbs.len() };
        let mut res: Vec<u64> = Vec::with_capacity(len + 1);
        let mut carry: u64 = 0;
        for i in 0..len {
            let a = if i < self.limbs.len() { self.limbs[i] } else { 0 };
            let b = if i < o.limbs.len() { o.limbs[i] } else { 0 };
            let cur = a + b + carry;
            res.push(cur % BASE);
            carry = cur / BASE;
        }
        if carry > 0 {
            res.push(carry);
        }
        let mut r = BigUint { limbs: res };
        r.trim();
        r
    }

    /// Subtraction; requires self >= o (the caller guarantees it).
    pub fn sub(&self, o: &BigUint) -> BigUint {
        let mut res: Vec<u64> = Vec::with_capacity(self.limbs.len());
        let mut borrow: i64 = 0;
        for i in 0..self.limbs.len() {
            let b: i64 = if i < o.limbs.len() { o.limbs[i] as i64 } else { 0 };
            let mut d: i64 = self.limbs[i] as i64 - b - borrow;
            if d < 0 {
                d += BASE as i64;
                borrow = 1;
            } else {
                borrow = 0;
            }
            res.push(d as u64);
        }
        let mut r = BigUint { limbs: res };
        r.trim();
        r
    }

    pub fn mul(&self, o: &BigUint) -> BigUint {
        if self.limbs.is_empty() || o.limbs.is_empty() {
            return BigUint::zero();
        }
        let la = self.limbs.len();
        let lb = o.limbs.len();
        let mut res: Vec<u64> = vec![0; la + lb];
        for i in 0..la {
            let mut carry: u64 = 0;
            let ai = self.limbs[i];
            for j in 0..lb {
                let cur = res[i + j] + ai * o.limbs[j] + carry;
                res[i + j] = cur % BASE;
                carry = cur / BASE;
            }
            res[i + lb] += carry;
        }
        let mut r = BigUint { limbs: res };
        r.trim();
        r
    }

    /// Division by a small non-zero divisor: returns (quotient, remainder).
    pub fn divmod_small(&self, divisor: u64) -> (BigUint, u64) {
        let mut res: Vec<u64> = vec![0; self.limbs.len()];
        let mut rem: u128 = 0;
        let d: u128 = divisor as u128;
        for i in (0..self.limbs.len()).rev() {
            let cur: u128 = rem * (BASE as u128) + self.limbs[i] as u128;
            res[i] = (cur / d) as u64;
            rem = cur % d;
        }
        let mut q = BigUint { limbs: res };
        q.trim();
        (q, rem as u64)
    }

    pub fn compare(&self, o: &BigUint) -> Ordering {
        if self.limbs.len() != o.limbs.len() {
            return self.limbs.len().cmp(&o.limbs.len());
        }
        for i in (0..self.limbs.len()).rev() {
            if self.limbs[i] != o.limbs[i] {
                return self.limbs[i].cmp(&o.limbs[i]);
            }
        }
        Ordering::Equal
    }
}

impl fmt::Display for BigUint {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if self.limbs.is_empty() {
            return write!(f, "0");
        }
        let mut s = String::new();
        let top = self.limbs.len() - 1;
        s.push_str(&format!("{}", self.limbs[top]));
        for i in (0..top).rev() {
            s.push_str(&format!("{:09}", self.limbs[i]));
        }
        write!(f, "{}", s)
    }
}

/// Fibonacci-Sylvester greedy method. Repeatedly take the largest unit fraction that still fits:
/// 1/d with d = ceil(b / a). What remains, a/b - 1/d = (a*d - b) / (b*d), has a strictly smaller numerator
/// than a, so the numerators shrink and the process must stop, in at most a steps (the remainder reaches 0).
/// The denominators come out strictly increasing, so all terms are distinct. For 4/13 it yields the prompt's
/// 1/4 + 1/18 + 1/468.
///
/// Returns the list of denominators [d1, d2, ...] meaning 1/d1 + 1/d2 + .... Requires 0 < a < b
/// (`Err` otherwise). The fraction need not be in lowest terms: 2/4 gives [2].
///
/// The denominators can grow very fast (doubly exponentially in the worst case), so they are returned as
/// `BigUint`s, which are exact like Python's unbounded integers.
///
/// Time Complexity: O(a) steps, each on possibly large integers
/// Space Complexity: O(a) terms
pub fn egyptian_fraction(a: i64, b: i64) -> Result<Vec<BigUint>, String> {
    if !(0 < a && a < b) {
        return Err("need integers with 0 < a < b".to_string());
    }
    // The numerator strictly shrinks (always < a), so it always fits in a u64; only the denominator is big.
    let mut numerator: u64 = a as u64;
    let mut denominator: BigUint = BigUint::from_u64(b as u64);
    let mut denominators: Vec<BigUint> = Vec::new();
    while numerator != 0 {
        let (q, r) = denominator.divmod_small(numerator);
        // ceil(b / a), exactly
        let d: BigUint = if r == 0 { q } else { q.add(&BigUint::from_u64(1)) };
        denominators.push(d.clone());
        let new_numerator_big: BigUint = BigUint::from_u64(numerator).mul(&d).sub(&denominator);
        denominator = denominator.mul(&d);
        numerator = match new_numerator_big.to_u64() {
            Some(v) => v,
            None => return Err("numerator unexpectedly large".to_string()),
        };
    }
    Ok(denominators)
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

/// Is the sum of 1/d over the denominators exactly a/b? (exact big integer arithmetic)
fn sums_to(denominators: &[BigUint], a: i64, b: i64) -> bool {
    let mut num: BigUint = BigUint::zero();
    let mut den: BigUint = BigUint::from_u64(1);
    for d in denominators.iter() {
        num = num.mul(d).add(&den);
        den = den.mul(d);
    }
    let lhs = num.mul(&BigUint::from_u64(b as u64));
    let rhs = BigUint::from_u64(a as u64).mul(&den);
    lhs == rhs
}

fn strictly_increasing(denominators: &[BigUint]) -> bool {
    let one = BigUint::from_u64(1);
    for i in 0..denominators.len() {
        if denominators[i].compare(&one) == Ordering::Less
            || (i > 0 && denominators[i - 1].compare(&denominators[i]) != Ordering::Less)
        {
            return false;
        }
    }
    true
}

fn list_to_string(denominators: &[BigUint]) -> String {
    let mut parts: Vec<String> = Vec::new();
    for d in denominators.iter() {
        parts.push(format!("{}", d));
    }
    format!("[{}]", parts.join(", "))
}

fn equals_list(result: &[BigUint], expected: &[u64]) -> bool {
    if result.len() != expected.len() {
        return false;
    }
    for i in 0..result.len() {
        if result[i] != BigUint::from_u64(expected[i]) {
            return false;
        }
    }
    true
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: Vec<BigUint> = egyptian_fraction(4, 13).unwrap();
    t.check(
        1,
        equals_list(&result, &[4, 18, 468]),
        &format!(
            "prompt example 4/13 = 1/4 + 1/18 + 1/468 | Expected: [4, 18, 468], Got: {}",
            list_to_string(&result)
        ),
    );

    let test_cases: Vec<(i64, i64)> = vec![
        (1, 2),
        (1, 7), // 1/7 is already a unit fraction
        (2, 3),
        (3, 4),
        (6, 7),
        (2, 4), // not in lowest terms
        (5, 6),
        (7, 15),
    ];
    let expecteds: Vec<Vec<u64>> = vec![
        vec![2],
        vec![7],
        vec![2, 6],
        vec![2, 4],
        vec![2, 3, 42],
        vec![2],
        vec![2, 3],
        vec![3, 8, 120],
    ];
    let mut number: u32 = 1;
    for i in 0..test_cases.len() {
        number += 1;
        result = egyptian_fraction(test_cases[i].0, test_cases[i].1).unwrap();
        t.check(
            number,
            equals_list(&result, &expecteds[i]),
            &format!(
                "{}/{} | Expected: {:?}, Got: {}",
                test_cases[i].0,
                test_cases[i].1,
                expecteds[i],
                list_to_string(&result)
            ),
        );
    }

    number += 1;
    result = egyptian_fraction(5, 121).unwrap();
    let ok = sums_to(&result, 5, 121) && strictly_increasing(&result) && result.len() > 3;
    let largest_digits = format!("{}", result[result.len() - 1]).len();
    t.check(
        number,
        ok,
        &format!(
            "5/121 needs huge denominators; the exact sum still matches | Largest denominator has {} digits",
            largest_digits
        ),
    );

    number += 1;
    let mut bad: Vec<String> = Vec::new();
    for b in 2..80i64 {
        for a in 1..b {
            let denominators: Vec<BigUint> = egyptian_fraction(a, b).unwrap();
            if !sums_to(&denominators, a, b) || !strictly_increasing(&denominators) {
                bad.push(format!("{}/{}", a, b));
            }
        }
    }
    let shown = if bad.len() < 3 { bad.len() } else { 3 };
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "every a/b with b < 80: the exact sum equals a/b and the denominators are distinct and increasing | Bad: {:?}",
            &bad[..shown]
        ),
    );

    let invalid: Vec<(i64, i64)> = vec![(0, 5), (5, 5), (6, 5), (-1, 3)];
    for pair in invalid.iter() {
        number += 1;
        let r = egyptian_fraction(pair.0, pair.1);
        if r.is_ok() {
            t.check(number, false, &format!("{}/{} | Expected: error (IllegalArgumentException)", pair.0, pair.1));
        } else {
            t.check(number, true, &format!("{}/{} raises an error (IllegalArgumentException)", pair.0, pair.1));
        }
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
