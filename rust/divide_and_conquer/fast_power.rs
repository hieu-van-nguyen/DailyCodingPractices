// This problem was asked by Google.
//
// Implement integer exponentiation. That is, implement the pow(x, y)
// function, where x and y are integers and returns x^y.
//
// Do this faster than the naive method of repeated multiplication.
//
// For example, pow(2, 10) should return 1024.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::fmt;

/// Minimal arbitrary-precision signed integer (stands in for Java's BigInteger): a sign flag plus a
/// little-endian magnitude of base-2^32 limbs with no trailing zero limbs (zero is the empty magnitude and
/// is never negative).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigInt {
    neg: bool,
    mag: Vec<u32>,
}

impl BigInt {
    pub fn zero() -> BigInt {
        BigInt { neg: false, mag: Vec::new() }
    }

    pub fn one() -> BigInt {
        BigInt::from_i64(1)
    }

    pub fn from_i64(v: i64) -> BigInt {
        let mut m: u64 = v.unsigned_abs();
        let mut mag: Vec<u32> = Vec::new();
        while m > 0 {
            mag.push((m & 0xFFFF_FFFF) as u32);
            m >>= 32;
        }
        let neg: bool = v < 0;
        BigInt { neg, mag }
    }

    /// 2^bits as a non-negative BigInt (the equivalent of BigInteger.ONE.shiftLeft(bits)).
    pub fn pow_of_two(bits: usize) -> BigInt {
        let limbs: usize = bits / 32;
        let rem: usize = bits % 32;
        let mut mag: Vec<u32> = vec![0; limbs];
        mag.push(1u32 << rem);
        BigInt { neg: false, mag }
    }

    fn normalize(&mut self) {
        while let Some(&last) = self.mag.last() {
            if last == 0 {
                self.mag.pop();
            } else {
                break;
            }
        }
        if self.mag.is_empty() {
            self.neg = false;
        }
    }

    pub fn is_zero(&self) -> bool {
        self.mag.is_empty()
    }

    pub fn mul(&self, other: &BigInt) -> BigInt {
        if self.mag.is_empty() || other.mag.is_empty() {
            return BigInt::zero();
        }
        let a: &Vec<u32> = &self.mag;
        let b: &Vec<u32> = &other.mag;
        let mut res: Vec<u32> = vec![0; a.len() + b.len()];
        for i in 0..a.len() {
            let mut carry: u64 = 0;
            for j in 0..b.len() {
                let cur: u64 = (res[i + j] as u64) + (a[i] as u64) * (b[j] as u64) + carry;
                res[i + j] = (cur & 0xFFFF_FFFF) as u32;
                carry = cur >> 32;
            }
            res[i + b.len()] = carry as u32;
        }
        let mut out = BigInt { neg: self.neg != other.neg, mag: res };
        out.normalize();
        out
    }

    /// Decimal text, e.g. "-243".
    pub fn to_decimal(&self) -> String {
        if self.mag.is_empty() {
            return "0".to_string();
        }
        let mut m: Vec<u32> = self.mag.clone();
        let mut chunks: Vec<u32> = Vec::new();
        while !m.is_empty() {
            let mut rem: u64 = 0;
            let mut idx: usize = m.len();
            while idx > 0 {
                idx -= 1;
                let cur: u64 = (rem << 32) | (m[idx] as u64);
                m[idx] = (cur / 1_000_000_000) as u32;
                rem = cur % 1_000_000_000;
            }
            while let Some(&last) = m.last() {
                if last == 0 {
                    m.pop();
                } else {
                    break;
                }
            }
            chunks.push(rem as u32);
        }
        let mut s = String::new();
        if self.neg {
            s.push('-');
        }
        let mut idx: usize = chunks.len();
        let mut first: bool = true;
        while idx > 0 {
            idx -= 1;
            if first {
                s.push_str(&format!("{}", chunks[idx]));
                first = false;
            } else {
                s.push_str(&format!("{:09}", chunks[idx]));
            }
        }
        s
    }

    /// Nearest-ish f64 (like BigInteger.doubleValue); too-large values become +/- infinity.
    pub fn to_f64(&self) -> f64 {
        let mut acc: f64 = 0.0;
        let mut idx: usize = self.mag.len();
        while idx > 0 {
            idx -= 1;
            acc = acc * 4294967296.0 + (self.mag[idx] as f64);
        }
        if self.neg {
            -acc
        } else {
            acc
        }
    }
}

impl fmt::Display for BigInt {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.to_decimal())
    }
}

/// Exponentiation by squaring: x^y = (x^(y/2))^2, with an extra factor of x folded in when y is odd. Halving the
/// exponent each recursive call turns O(y) multiplications into O(log y). Python integers are unbounded, so the
/// result is a BigInt (exact for any size). A negative exponent is not an integer result; use
/// `fast_pow_double` for that case (Err here).
///
/// Time Complexity: O(log y) multiplications
/// Space Complexity: O(log y) recursion depth
pub fn fast_pow(x: &BigInt, y: i64) -> Result<BigInt, String> {
    if y < 0 {
        return Err("negative exponent has no integer result; use fast_pow_double".to_string());
    }
    if y == 0 {
        return Ok(BigInt::one());
    }
    let half: BigInt = fast_pow(x, y / 2)?;
    let squared: BigInt = half.mul(&half);
    if y % 2 == 0 {
        return Ok(squared);
    }
    Ok(squared.mul(x))
}

/// Same as `fast_pow` for i64 arguments, but a negative exponent is handled by computing
/// the positive-exponent result and inverting it (1 / x^|y|), which gives an f64, the only sensible meaning for
/// integer x and negative integer y. For a non-negative exponent the exact integer is converted to f64, so
/// only values below 2^53 stay exact there (use the BigInt version for exact big results). 0 raised to a
/// negative exponent is an Err (Python's ZeroDivisionError); a reciprocal too small
/// for an f64 becomes 0.0 (1 / infinity).
///
/// Time Complexity: O(log |y|) multiplications
/// Space Complexity: O(log |y|) recursion depth
pub fn fast_pow_double(x: i64, y: i64) -> Result<f64, String> {
    let bx: BigInt = BigInt::from_i64(x);
    if y >= 0 {
        let p: BigInt = fast_pow(&bx, y)?;
        return Ok(p.to_f64());
    }
    let neg_y: i64 = match y.checked_neg() {
        Some(v) => v,
        None => return Err("exponent negation overflows".to_string()),
    };
    let positive: BigInt = fast_pow(&bx, neg_y)?;
    if positive.is_zero() {
        return Err("0 cannot be raised to a negative power".to_string());
    }
    Ok(1.0 / positive.to_f64())
}

/// Independent oracle: x^e by plain repeated multiplication (the equivalent of BigInteger.pow).
fn pow_naive(x: &BigInt, e: u32) -> BigInt {
    let mut result: BigInt = BigInt::one();
    for _ in 0..e {
        result = result.mul(x);
    }
    result
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    /// Uniform-ish integer in [0, bound).
    fn next_int(&mut self, bound: i32) -> i32 {
        (self.next_u64() % (bound as u64)) as i32
    }
}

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

    let int_cases: Vec<(i64, i64, i64)> = vec![
        (2, 10, 1024),
        (2, 0, 1),
        (5, 1, 5),
        (3, 4, 81),
        (-2, 3, -8),
        (-2, 2, 4),
        (0, 5, 0),
    ];
    let mut number: u32 = 0;
    for i in 0..int_cases.len() {
        number += 1;
        if i == 4 {
            // Python's 5th case is (2, -2) -> 0.25, a float result; keep its position in the numbering.
            let result: f64 = fast_pow_double(2, -2).unwrap();
            t.check(
                number,
                result == 0.25,
                &format!("fastPow(2, -2) | Expected: 0.25, Got: {}", result),
            );
            number += 1;
        }
        let x: i64 = int_cases[i].0;
        let y: i64 = int_cases[i].1;
        let expected: i64 = int_cases[i].2;
        let result: BigInt = fast_pow(&BigInt::from_i64(x), y).unwrap();
        t.check(
            number,
            result == BigInt::from_i64(expected),
            &format!("fastPow({}, {}) | Expected: {}, Got: {}", x, y, expected, result),
        );
    }

    number += 1;
    let two_to_1000: BigInt = fast_pow(&BigInt::from_i64(2), 1000).unwrap();
    let neg3_777: BigInt = fast_pow(&BigInt::from_i64(-3), 777).unwrap();
    let neg3_777_oracle: BigInt = pow_naive(&BigInt::from_i64(-3), 777);
    t.check(
        number,
        two_to_1000 == BigInt::pow_of_two(1000) && neg3_777 == neg3_777_oracle,
        "huge results are exact (2^1000, (-3)^777), as with Python ints",
    );

    number += 1;
    let zero_ok: bool = fast_pow(&BigInt::zero(), 0).unwrap() == BigInt::one();
    let errors: bool = fast_pow_double(0, -1).is_err();
    let negative_integer_rejected: bool = fast_pow(&BigInt::from_i64(2), -1).is_err();
    t.check(
        number,
        zero_ok && errors && negative_integer_rejected,
        "edge cases: 0^0 is 1, 0^-1 is an error (ArithmeticException in Java), the integer API rejects negative exponents",
    );

    number += 1;
    let mut rng = Rng(2468);
    let mut bad: i32 = 0;
    for _round in 0..2000 {
        let x: i64 = (rng.next_int(41) - 20) as i64;
        let y: i64 = rng.next_int(60) as i64;
        let bx: BigInt = BigInt::from_i64(x);
        let oracle: BigInt = pow_naive(&bx, y as u32);
        if fast_pow(&bx, y).unwrap() != oracle {
            bad += 1;
        }
        if x != 0 && y > 0 {
            let reciprocal: f64 = fast_pow_double(x, -y).unwrap();
            let expected: f64 = 1.0 / oracle.to_f64();
            if (reciprocal - expected).abs() > expected.abs() * 1e-12 {
                bad += 1;
            }
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "2000 seeded random bases/exponents match BigInteger.pow and the reciprocal for negative exponents | Mismatches: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
