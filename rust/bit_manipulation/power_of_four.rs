// This problem was asked by Indeed.
//
// Given a 32-bit positive integer N, determine whether it is a power of four
// in faster than O(log N) time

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

    fn mul_small(&self, m: u32) -> BigUint {
        let mut out: Vec<u32> = Vec::new();
        let mut carry: u64 = 0;
        for &l in self.limbs.iter() {
            let prod: u64 = (l as u64) * (m as u64) + carry;
            out.push((prod & 0xFFFF_FFFF) as u32);
            carry = prod >> 32;
        }
        if carry > 0 {
            out.push(carry as u32);
        }
        let mut r: BigUint = BigUint { limbs: out };
        r.trim();
        r
    }

    fn pow_small(base: u32, exp: u32) -> BigUint {
        let mut r: BigUint = BigUint::from_u64(1);
        for _ in 0..exp {
            r = r.mul_small(base);
        }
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

/// Constant-time bit test, no loop and no division:
/// 1. `n > 0 && (n & (n - 1)) == 0`: exactly one bit is set, so n is a power of two (n - 1 turns that
///    bit off and all lower bits on);
/// 2. `(n & 0x55555555) != 0`: powers of four are 4^k = 2^(2k), so the set bit sits at an EVEN
///    position, and 0x55555555 (binary 0101...01) has ones at exactly the even positions of a 32-bit word.
///
/// Together they mean "a single bit, at an even position".
///
/// Valid for 32-bit positive integers (up to 2^32 - 1, which is why the parameter is an i64: the unsigned
/// 32-bit range does not fit in an i32); a larger value returns Err since the mask would be too short.
/// Zero and negative numbers are simply not powers of four.
///
/// Time Complexity: O(1)
/// Space Complexity: O(1)
pub fn is_power_of_four(n: i64) -> Result<bool, String> {
    if n >= 1i64 << 32 {
        return Err("n must fit in 32 bits".to_string());
    }
    Ok(n > 0 && (n & (n - 1)) == 0 && (n & 0x55555555i64) != 0)
}

/// The same idea for integers of any size: one set bit whose position (bit_length - 1) is even.
fn is_power_of_four_any_size(n: &BigUint) -> bool {
    !n.is_zero() && n.and(&n.sub_one()).is_zero() && (n.bit_length() - 1) % 2 == 0
}

/// Independent oracle: the O(log n) loop the prompt wants to beat.
pub fn is_power_of_four_by_division(n: i64) -> bool {
    let mut n: i64 = n;
    if n < 1 {
        return false;
    }
    while n % 4 == 0 {
        n /= 4;
    }
    n == 1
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

/// Removes `//` comments and replaces every string literal with an empty one.
fn strip_comments_and_strings(code: &str) -> String {
    let chars: Vec<char> = code.chars().collect();
    let mut out: String = String::new();
    let mut i: usize = 0;
    while i < chars.len() {
        let c: char = chars[i];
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

/// Bodies (text between the braces) of every function whose declaration contains the signature text.
/// The source is ASCII, so byte offsets are valid slice boundaries.
fn method_bodies(source: &str, signature: &str) -> Vec<String> {
    let mut bodies: Vec<String> = Vec::new();
    for (pos, _) in source.match_indices(signature) {
        let rest: &str = &source[pos + signature.len()..];
        let open: usize = match rest.find('{') {
            Some(o) => o,
            None => continue,
        };
        let bytes: &[u8] = rest.as_bytes();
        let mut depth: i32 = 0;
        let mut i: usize = open;
        while i < bytes.len() {
            if bytes[i] == b'{' {
                depth += 1;
            } else if bytes[i] == b'}' {
                depth -= 1;
                if depth == 0 {
                    break;
                }
            }
            i += 1;
        }
        bodies.push(strip_comments_and_strings(&rest[open + 1..i]));
    }
    bodies
}

fn main() {
    let four_to_15: i64 = 1i64 << 30;
    let inputs: Vec<i64> = vec![
        1,
        4,
        16,
        64,
        256,
        four_to_15,
        2,
        8,
        32,
        1i64 << 31,
        0,
        -4,
        3,
        5,
        12,
        17,
        four_to_15 + 1,
        (1i64 << 32) - 1,
    ];
    let expected: Vec<bool> = vec![
        true, true, true, true, true, true, false, false, false, false, false, false, false, false,
        false, false, false, false,
    ];

    let mut t = Tester { failures: 0 };

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: bool = is_power_of_four(inputs[i]).unwrap_or(false);
        t.check(
            number,
            result == expected[i],
            &format!("n={} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    number += 1;
    let mut bad: Vec<i64> = Vec::new();
    for n in 0..70000i64 {
        if is_power_of_four(n).unwrap_or(false) != is_power_of_four_by_division(n) {
            bad.push(n);
        }
    }
    let mut shown: usize = min(3, bad.len());
    t.check(
        number,
        bad.is_empty(),
        &format!("0..69999 match the division loop | Bad: {:?}", &bad[..shown]),
    );

    number += 1;
    bad = Vec::new();
    for i in 0..32 {
        let p: i64 = 1i64 << i;
        let bit_length: u32 = 64 - p.leading_zeros();
        if is_power_of_four(p).unwrap_or(false) != (bit_length % 2 == 1) {
            bad.push(p);
        }
    }
    shown = min(3, bad.len());
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "each of the 32 powers of two is a power of four exactly when its exponent is even | Bad: {:?}",
            &bad[..shown]
        ),
    );

    number += 1;
    let four_to_200: BigUint = BigUint::pow_small(4, 200);
    let mut ok: bool =
        is_power_of_four_any_size(&four_to_200) && !is_power_of_four_any_size(&four_to_200.shl(1));
    for n in 0..5000i64 {
        ok &= is_power_of_four_any_size(&BigUint::from_u64(n as u64))
            == is_power_of_four_by_division(n);
    }
    t.check(
        number,
        ok,
        "the any-size variant handles 4^200 and agrees with the loop on 0..4999",
    );

    number += 1;
    let threw: bool = is_power_of_four(1i64 << 32).is_err();
    t.check(
        number,
        threw,
        "a value that does not fit in 32 bits returns Err (Java: IllegalArgumentException)",
    );

    number += 1;
    // The Java test reads its own source file; here the source is embedded with include_str! and the
    // function body is located by its signature (assembled at run time so the test code itself never matches).
    let source: &str = include_str!("power_of_four.rs");
    let signature: String = format!("{}{}", "pub fn is_power_of_four", "(n: i64)");
    let bodies: Vec<String> = method_bodies(source, &signature);
    let mut found: Vec<String> = Vec::new();
    for body in bodies.iter() {
        let padded: String = format!("{} ", body);
        let mut word: String = String::new();
        for ch in padded.chars() {
            if ch.is_alphanumeric() || ch == '_' {
                word.push(ch);
            } else {
                if word == "for" || word == "while" || word == "loop" {
                    found.push(word.clone());
                }
                word.clear();
                if ch == '/' || ch == '%' {
                    found.push(ch.to_string());
                }
            }
        }
    }
    t.check(
        number,
        bodies.len() == 1 && found.is_empty(),
        &format!(
            "the is_power_of_four body ({} found) has no loop and no division or modulo (also inside compound assignments) | Found: {:?}",
            bodies.len(),
            found
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
