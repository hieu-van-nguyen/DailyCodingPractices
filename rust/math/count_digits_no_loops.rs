// This problem was asked by Amazon.
//
// Write a function that takes a natural number as input and returns the number of digits the input has.
//
// Constraint: don't use any loops.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::fmt;

// --- Minimal big integer support (stand-in for java.math.BigInteger; std has no bignum) ---
// These helpers are outside the solution section: they are the "library", loops are fine here.

/// Unsigned big integer, little-endian base 2^32 limbs, no trailing zero limbs (zero is the empty vector).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigUint {
    limbs: Vec<u32>,
}

impl BigUint {
    fn normalize(&mut self) {
        while !self.limbs.is_empty() && self.limbs[self.limbs.len() - 1] == 0 {
            self.limbs.pop();
        }
    }

    pub fn zero() -> BigUint {
        BigUint { limbs: Vec::new() }
    }

    pub fn from_u64(value: u64) -> BigUint {
        let mut r = BigUint { limbs: vec![value as u32, (value >> 32) as u32] };
        r.normalize();
        r
    }

    /// Value of a number known to fit in 64 bits (at most two limbs).
    pub fn to_u64(&self) -> u64 {
        let mut v: u64 = 0;
        if self.limbs.len() > 0 {
            v |= self.limbs[0] as u64;
        }
        if self.limbs.len() > 1 {
            v |= (self.limbs[1] as u64) << 32;
        }
        v
    }

    pub fn to_f64(&self) -> f64 {
        self.to_u64() as f64
    }

    pub fn from_decimal(text: &str) -> BigUint {
        let mut value = BigUint::zero();
        for ch in text.chars() {
            let digit = ch.to_digit(10).unwrap();
            value = value.mul_small(10).add_small(digit);
        }
        value
    }

    pub fn is_zero(&self) -> bool {
        self.limbs.is_empty()
    }

    pub fn mul_small(&self, m: u32) -> BigUint {
        let mut out: Vec<u32> = Vec::new();
        let mut carry: u64 = 0;
        for i in 0..self.limbs.len() {
            let cur = (self.limbs[i] as u64) * (m as u64) + carry;
            out.push(cur as u32);
            carry = cur >> 32;
        }
        if carry > 0 {
            out.push(carry as u32);
        }
        let mut r = BigUint { limbs: out };
        r.normalize();
        r
    }

    pub fn add_small(&self, a: u32) -> BigUint {
        let mut out: Vec<u32> = self.limbs.clone();
        let mut carry: u64 = a as u64;
        let mut i: usize = 0;
        while carry > 0 && i < out.len() {
            let cur = (out[i] as u64) + carry;
            out[i] = cur as u32;
            carry = cur >> 32;
            i += 1;
        }
        if carry > 0 {
            out.push(carry as u32);
        }
        let mut r = BigUint { limbs: out };
        r.normalize();
        r
    }

    /// Subtracts s; the caller guarantees self >= s.
    pub fn sub_small(&self, s: u32) -> BigUint {
        let mut out: Vec<u32> = self.limbs.clone();
        let mut borrow: i64 = s as i64;
        let mut i: usize = 0;
        while borrow > 0 && i < out.len() {
            let cur = (out[i] as i64) - borrow;
            if cur < 0 {
                out[i] = (cur + (1i64 << 32)) as u32;
                borrow = 1;
            } else {
                out[i] = cur as u32;
                borrow = 0;
            }
            i += 1;
        }
        let mut r = BigUint { limbs: out };
        r.normalize();
        r
    }

    /// Quotient and remainder of division by a small non-zero number.
    pub fn divmod_small(&self, d: u32) -> (BigUint, u32) {
        let mut q: Vec<u32> = vec![0; self.limbs.len()];
        let mut rem: u64 = 0;
        let mut i = self.limbs.len();
        while i > 0 {
            i -= 1;
            let cur = (rem << 32) | (self.limbs[i] as u64);
            q[i] = (cur / (d as u64)) as u32;
            rem = cur % (d as u64);
        }
        let mut r = BigUint { limbs: q };
        r.normalize();
        (r, rem as u32)
    }

    pub fn compare(&self, other: &BigUint) -> Ordering {
        if self.limbs.len() != other.limbs.len() {
            return self.limbs.len().cmp(&other.limbs.len());
        }
        let mut i = self.limbs.len();
        while i > 0 {
            i -= 1;
            if self.limbs[i] != other.limbs[i] {
                return self.limbs[i].cmp(&other.limbs[i]);
            }
        }
        Ordering::Equal
    }

    pub fn bit_length(&self) -> usize {
        if self.limbs.is_empty() {
            return 0;
        }
        let top = self.limbs[self.limbs.len() - 1];
        32 * (self.limbs.len() - 1) + (32 - top.leading_zeros() as usize)
    }

    pub fn shift_right(&self, bits: usize) -> BigUint {
        let limb_shift = bits / 32;
        let bit_shift = (bits % 32) as u32;
        let mut out: Vec<u32> = Vec::new();
        let mut i = limb_shift;
        while i < self.limbs.len() {
            let lo = self.limbs[i] >> bit_shift;
            let hi = if bit_shift > 0 && i + 1 < self.limbs.len() {
                self.limbs[i + 1] << (32 - bit_shift)
            } else {
                0
            };
            out.push(lo | hi);
            i += 1;
        }
        let mut r = BigUint { limbs: out };
        r.normalize();
        r
    }

    pub fn pow10(exponent: usize) -> BigUint {
        let mut result = BigUint::from_u64(1);
        let mut rem = exponent;
        while rem >= 9 {
            result = result.mul_small(1_000_000_000);
            rem -= 9;
        }
        for _ in 0..rem {
            result = result.mul_small(10);
        }
        result
    }

    pub fn to_decimal(&self) -> String {
        if self.limbs.is_empty() {
            return "0".to_string();
        }
        let mut chunks: Vec<u32> = Vec::new();
        let mut cur = self.clone();
        while !cur.is_zero() {
            let (q, r) = cur.divmod_small(1_000_000_000);
            chunks.push(r);
            cur = q;
        }
        let mut out = String::new();
        let mut idx = chunks.len();
        while idx > 0 {
            idx -= 1;
            if idx == chunks.len() - 1 {
                out.push_str(&format!("{}", chunks[idx]));
            } else {
                out.push_str(&format!("{:09}", chunks[idx]));
            }
        }
        out
    }
}

/// Signed big integer: sign flag plus magnitude (zero is never negative).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigInt {
    negative: bool,
    mag: BigUint,
}

impl BigInt {
    pub fn from_i64(value: i64) -> BigInt {
        BigInt { negative: value < 0, mag: BigUint::from_u64(value.unsigned_abs()) }
    }

    pub fn from_mag(mag: BigUint) -> BigInt {
        BigInt { negative: false, mag: mag }
    }

    pub fn negate(&self) -> BigInt {
        BigInt { negative: !self.negative && !self.mag.is_zero(), mag: self.mag.clone() }
    }
}

impl fmt::Display for BigInt {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if self.negative {
            write!(f, "-{}", self.mag.to_decimal())
        } else {
            write!(f, "{}", self.mag.to_decimal())
        }
    }
}

// SOLUTION-BEGIN (the loop-free scan in the test suite looks at the source between the two markers)

/// The decimal representation of n is a string, and its length is the answer: `n.to_string().len()`.
/// No loop appears in the source, and 0 correctly has one digit. Natural numbers only (a negative input is an
/// Err). The input is a big integer because Python's ints are unbounded; there is no limit on the size of a
/// number converted to text here, so the arithmetic version below is not needed as a fallback and is provided
/// as an alternative. (Java's null input has no Rust equivalent: a reference cannot be null.)
///
/// Time Complexity: O(d^2) for d digits in the conversion to text (O(d) for ordinary sizes)
/// Space Complexity: O(d)
pub fn count_digits(n: &BigInt) -> Result<i32, String> {
    check_natural(n)?;
    Ok(n.mag.to_decimal().len() as i32)
}

/// The arithmetic route: a positive n has floor(log10(n)) + 1 digits. A floating-point log10 can be off by one
/// right at a power of ten for very large numbers, so the estimate d is verified with exact integer comparisons
/// against 10^(d-1) <= n < 10^d and corrected by one step each way (no loop: the error is never more than one).
/// n = 0 is handled separately because log10(0) is undefined. The big integer has no log10, so log10 is taken of
/// the top 60 bits and the dropped bits are added back as `shift * log10(2)` (this also works for numbers far
/// beyond the range of a double).
///
/// Time Complexity: O(1) arithmetic operations on d-digit integers (big powers cost more)
/// Space Complexity: O(1)
pub fn count_digits_log(n: &BigInt) -> Result<i32, String> {
    check_natural(n)?;
    if n.mag.is_zero() {
        return Ok(1);
    }
    let bits = n.mag.bit_length();
    let shift: usize = if bits > 60 { bits - 60 } else { 0 };
    let top: f64 = n.mag.shift_right(shift).to_f64();
    let log10: f64 = top.log10() + (shift as f64) * 2.0_f64.log10();
    let mut d: i32 = (log10 as i32) + 1;
    // estimate too high by one
    d -= if BigUint::pow10((d - 1) as usize).compare(&n.mag) == Ordering::Greater { 1 } else { 0 };
    // estimate too low by one
    d += if BigUint::pow10(d as usize).compare(&n.mag) != Ordering::Greater { 1 } else { 0 };
    Ok(d)
}

/// The same count by recursion (still no loop): every division by ten drops one digit.
pub fn count_digits_recursive(n: &BigInt) -> Result<i32, String> {
    check_natural(n)?;
    if n.mag.compare(&BigUint::from_u64(10)) == Ordering::Less {
        return Ok(1);
    }
    let (quotient, _remainder) = n.mag.divmod_small(10);
    let rest = BigInt::from_mag(quotient);
    let inner = count_digits_recursive(&rest)?;
    Ok(1 + inner)
}

fn check_natural(n: &BigInt) -> Result<(), String> {
    if n.negative && !n.mag.is_zero() {
        return Err("n must be a natural number (0 or a positive integer)".to_string());
    }
    Ok(())
}

// SOLUTION-END

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        ((self.next_u64() >> 11) % (bound as u64)) as usize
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

fn big(value: i64) -> BigInt {
    BigInt::from_i64(value)
}

fn pow10_int(exponent: usize) -> BigInt {
    BigInt::from_mag(BigUint::pow10(exponent))
}

/// Removes line comments and string literals so only code remains.
fn strip_comments_and_strings(source: &str) -> String {
    let chars: Vec<char> = source.chars().collect();
    let mut out = String::new();
    let mut i: usize = 0;
    while i < chars.len() {
        let c = chars[i];
        if c == '/' && i + 1 < chars.len() && chars[i + 1] == '/' {
            while i < chars.len() && chars[i] != '\n' {
                i += 1;
            }
            out.push(' ');
        } else if c == '"' {
            i += 1;
            while i < chars.len() && chars[i] != '"' {
                if chars[i] == '\\' {
                    i += 1;
                }
                i += 1;
            }
            i += 1;
            out.push_str("\"\"");
        } else {
            out.push(c);
            i += 1;
        }
    }
    out
}

fn is_word_char(c: char) -> bool {
    c.is_alphanumeric() || c == '_'
}

/// True if `word` occurs in `code` as a whole identifier.
fn contains_word(code: &str, word: &str) -> bool {
    let chars: Vec<char> = code.chars().collect();
    let w: Vec<char> = word.chars().collect();
    if w.len() > chars.len() {
        return false;
    }
    let mut i: usize = 0;
    while i + w.len() <= chars.len() {
        if chars[i..i + w.len()] == w[..] {
            let before_ok = i == 0 || !is_word_char(chars[i - 1]);
            let after_ok = i + w.len() == chars.len() || !is_word_char(chars[i + w.len()]);
            if before_ok && after_ok {
                return true;
            }
        }
        i += 1;
    }
    false
}

fn main() {
    let mut t = Tester { failures: 0 };

    let test_cases: Vec<(i64, i32)> = vec![
        (0, 1),
        (1, 1),
        (9, 1),
        (10, 2),
        (99, 2),
        (100, 3),
        (12345, 5),
        (999999, 6),
        (1_000_000_000_000_000_000, 19),
        (999_999_999_999_999_999, 18),
    ];
    let mut number: u32 = 0;
    for tc in test_cases.iter() {
        number += 1;
        let n = big(tc.0);
        let results: [i32; 3] = [
            count_digits(&n).unwrap(),
            count_digits_log(&n).unwrap(),
            count_digits_recursive(&n).unwrap(),
        ];
        let expected = tc.1;
        t.check(
            number,
            results[0] == expected && results[1] == expected && results[2] == expected,
            &format!("n={} | Expected: {}, Got: {:?}", n, expected, results),
        );
    }

    number += 1;
    // The Python test inspects the AST; here the source text of the solution functions is scanned instead.
    let source: &str = include_str!("count_digits_no_loops.rs");
    let begin_marker = concat!("// SOLUTION-", "BEGIN");
    let end_marker = concat!("// SOLUTION-", "END");
    match (source.find(begin_marker), source.find(end_marker)) {
        (Some(begin), Some(end)) if begin < end => {
            let code = strip_comments_and_strings(&source[begin..end]);
            let mut loop_free = true;
            for word in ["for", "while", "loop"].iter() {
                if contains_word(&code, *word) {
                    loop_free = false;
                }
            }
            for pattern in [".iter(", ".for_each(", ".map(", ".fold(", ".chars("].iter() {
                if code.contains(*pattern) {
                    loop_free = false;
                }
            }
            t.check(
                number,
                loop_free,
                "the solution functions contain no for/while/loop or iterator chains (checked on the source)",
            );
        }
        _ => {
            t.check(number, false, "the solution functions contain no loops (source scan failed: markers not found)");
        }
    }

    number += 1;
    let mut bad: u32 = 0;
    for exponent in 0..400usize {
        let p = BigUint::pow10(exponent);
        let candidates: Vec<BigUint> = vec![p.sub_small(1), p.clone(), p.add_small(1)];
        for c in candidates.iter() {
            let n = BigInt::from_mag(c.clone());
            if count_digits_log(&n).unwrap() as usize != c.to_decimal().len() {
                bad += 1;
            }
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "the log10 version is exact on, just below and just above every power of ten up to 10^399 | Bad: {}",
            bad
        ),
    );

    number += 1;
    // Java drew a random BigInteger below 10^k + 1; here k random decimal digits are drawn instead (same intent:
    // random numbers of up to 60 digits, including ones with fewer digits thanks to leading zeros).
    let mut rng = Rng::new(181);
    let mut mismatches: u32 = 0;
    for _round in 0..3000 {
        let k = rng.next_int(60) + 1;
        let mut text = String::new();
        for _ in 0..k {
            text.push_str(&format!("{}", rng.next_int(10)));
        }
        let n = BigInt::from_mag(BigUint::from_decimal(&text));
        let mut digits: i32 = 0;
        let mut m = n.mag.clone();
        loop {
            // the test itself may loop: this is the independent count
            digits += 1;
            m = m.divmod_small(10).0;
            if m.is_zero() {
                break;
            }
        }
        if !(count_digits(&n).unwrap() == digits && count_digits_log(&n).unwrap() == digits) {
            mismatches += 1;
        }
    }
    t.check(
        number,
        mismatches == 0,
        &format!("3000 seeded random numbers up to 60 digits agree with a counting loop | Bad: {}", mismatches),
    );

    number += 1;
    let huge: Vec<BigInt> = vec![
        pow10_int(5000),
        BigInt::from_mag(BigUint::pow10(5000).sub_small(1)),
        BigInt::from_mag(BigUint::pow10(20000).add_small(1)),
    ];
    let expected_digits: Vec<i32> = vec![5001, 5000, 20001];
    let mut ok = true;
    let mut got = String::new();
    for i in 0..huge.len() {
        let a = count_digits(&huge[i]).unwrap();
        let b = count_digits_log(&huge[i]).unwrap();
        ok = ok && a == expected_digits[i] && b == expected_digits[i];
        got.push_str(&format!("({}, {}) ", a, b));
    }
    t.check(
        number,
        ok,
        &format!("huge numbers still work (10^5000, 10^5000 - 1, 10^20000 + 1) | Got: {}", got.trim()),
    );

    number += 1;
    let mut accepted: Vec<String> = Vec::new();
    // Java also tried null here; a Rust reference cannot be null, so only the negative inputs remain.
    let bad_inputs: Vec<BigInt> = vec![big(-1), big(i64::MIN), pow10_int(50).negate()];
    let names: Vec<&str> = vec!["count_digits", "count_digits_log", "count_digits_recursive"];
    for bad_input in bad_inputs.iter() {
        for f in 0..names.len() {
            let r: Result<i32, String> = if f == 0 {
                count_digits(bad_input)
            } else if f == 1 {
                count_digits_log(bad_input)
            } else {
                count_digits_recursive(bad_input)
            };
            if let Ok(v) = r {
                accepted.push(format!("{}({}) -> {}", names[f], bad_input, v));
            }
        }
    }
    t.check(
        number,
        accepted.is_empty(),
        &format!(
            "negative input raises an Err (the type checks of the Python test have no Rust equivalent) | Accepted: {:?}",
            accepted
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
