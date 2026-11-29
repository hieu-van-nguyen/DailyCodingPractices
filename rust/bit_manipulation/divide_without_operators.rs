// This problem was asked by ContextLogic.
//
// Implement division of two positive integers without using the division,
// multiplication, or modulus operators. Return the quotient as an integer,
// ignoring the remainder.
//
// This problem was asked by Nextdoor.
//
// Implement integer division without using the division operator.
//
// Your function should return a tuple of (dividend, remainder) and it should take two numbers, the product and divisor.
//
// For example, calling divide(10, 3) should return (3, 1) since the divisor is 3 and the remainder is 1.
//
// Bonus: Can you do it in O(log n) time?
//
// (The second prompt's "(dividend, remainder)" and "the product" mean (quotient, remainder) and the dividend.
// divide_with_remainder_* below solve the second prompt and return the pair as a tuple.)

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

    fn normalize(&mut self) {
        while !self.limbs.is_empty() && self.limbs[self.limbs.len() - 1] == 0 {
            self.limbs.pop();
        }
    }

    fn is_zero(&self) -> bool {
        self.limbs.is_empty()
    }

    fn bit_length(&self) -> usize {
        if self.limbs.is_empty() {
            return 0;
        }
        let top: u32 = self.limbs[self.limbs.len() - 1];
        (self.limbs.len() - 1) * 32 + (32 - top.leading_zeros() as usize)
    }

    fn test_bit(&self, bit: usize) -> bool {
        let idx: usize = bit / 32;
        if idx >= self.limbs.len() {
            return false;
        }
        ((self.limbs[idx] >> (bit % 32)) & 1) == 1
    }

    fn set_bit(&mut self, bit: usize) {
        let idx: usize = bit / 32;
        while self.limbs.len() <= idx {
            self.limbs.push(0);
        }
        self.limbs[idx] |= 1u32 << (bit % 32);
    }

    fn shl1(&self) -> BigUint {
        let mut res: Vec<u32> = Vec::with_capacity(self.limbs.len() + 1);
        let mut carry: u32 = 0;
        for &limb in self.limbs.iter() {
            res.push((limb << 1) | carry);
            carry = limb >> 31;
        }
        if carry != 0 {
            res.push(carry);
        }
        BigUint { limbs: res }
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

    /// self - other; requires self >= other.
    fn sub(&self, other: &BigUint) -> BigUint {
        let mut res: Vec<u32> = Vec::with_capacity(self.limbs.len());
        let mut borrow: i64 = 0;
        for i in 0..self.limbs.len() {
            let b: i64 = if i < other.limbs.len() { other.limbs[i] as i64 } else { 0 };
            let mut d: i64 = (self.limbs[i] as i64) - borrow - b;
            if d < 0 {
                d += 1i64 << 32;
                borrow = 1;
            } else {
                borrow = 0;
            }
            res.push(d as u32);
        }
        let mut out = BigUint { limbs: res };
        out.normalize();
        out
    }

    fn mul(&self, other: &BigUint) -> BigUint {
        if self.is_zero() || other.is_zero() {
            return BigUint::zero();
        }
        let mut res: Vec<u32> = vec![0; self.limbs.len() + other.limbs.len()];
        for i in 0..self.limbs.len() {
            let mut carry: u64 = 0;
            for j in 0..other.limbs.len() {
                let cur: u64 = (res[i + j] as u64) + (self.limbs[i] as u64) * (other.limbs[j] as u64) + carry;
                res[i + j] = (cur & 0xFFFF_FFFF) as u32;
                carry = cur >> 32;
            }
            res[i + other.limbs.len()] = carry as u32;
        }
        let mut out = BigUint { limbs: res };
        out.normalize();
        out
    }

    /// Divides in place by a small divisor and returns the remainder (test/formatting helper only).
    fn div_small(&mut self, d: u32) -> u32 {
        let mut rem: u64 = 0;
        let mut i: usize = self.limbs.len();
        while i > 0 {
            i -= 1;
            let cur: u64 = (rem << 32) | (self.limbs[i] as u64);
            self.limbs[i] = (cur / (d as u64)) as u32;
            rem = cur % (d as u64);
        }
        self.normalize();
        rem as u32
    }

    fn to_decimal(&self) -> String {
        if self.is_zero() {
            return "0".to_string();
        }
        let mut copy: BigUint = self.clone();
        let mut chunks: Vec<u32> = Vec::new();
        while !copy.is_zero() {
            chunks.push(copy.div_small(1_000_000_000));
        }
        let mut s = String::new();
        let mut idx: usize = chunks.len();
        let mut first = true;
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

    /// Uniform random value in [0, 2^bits - 1] (like new BigInteger(numBits, rng)).
    fn random(bits: usize, rng: &mut Rng) -> BigUint {
        let n_limbs: usize = (bits + 31) / 32;
        let mut limbs: Vec<u32> = Vec::new();
        for _ in 0..n_limbs {
            limbs.push((rng.next_u64() & 0xFFFF_FFFF) as u32);
        }
        let extra: usize = bits % 32;
        if extra != 0 && !limbs.is_empty() {
            let last: usize = limbs.len() - 1;
            limbs[last] &= (1u32 << extra) - 1;
        }
        let mut out = BigUint { limbs };
        out.normalize();
        out
    }
}

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        (self.next_u64() % (bound as u64)) as u32
    }
}

// ---------------------------------------------------------------------------------------------
// Solutions
// ---------------------------------------------------------------------------------------------

/// Quotient of two positive integers, without the division, multiplication or modulus operators (and without
/// any big-integer division method). Positive integers only, per the prompt: divisor == 0 returns
/// Err("division by zero") (Java: ArithmeticException), and a dividend that is zero gives 0. (The Java negative
/// divisor IllegalArgumentException cannot occur for the unsigned BigUint type.)
///
/// Repeated-subtraction-by-doubling: instead of subtracting the divisor one at a time
/// (O(dividend / divisor)), double the divisor (via a left shift) each round to find the largest multiple that
/// still fits in what is left, subtract that chunk, add the corresponding power of two to the quotient, and
/// repeat on the remainder. Arbitrary sizes are supported through the in-file BigUint.
///
/// Time Complexity: O(log(dividend) ^ 2) -- O(log dividend) outer rounds, each scanning up to
/// O(log dividend) shifts
/// Space Complexity: O(1)
pub fn divide_big(dividend: &BigUint, divisor: &BigUint) -> Result<BigUint, String> {
    if divisor.is_zero() {
        return Err("division by zero".to_string());
    }
    if dividend.is_zero() {
        return Ok(BigUint::zero());
    }

    let mut quotient: BigUint = BigUint::zero();
    let mut remaining: BigUint = dividend.clone();

    while remaining.compare(divisor) != Ordering::Less {
        let mut chunk: BigUint = divisor.clone();
        let mut multiple: BigUint = BigUint::from_u128(1);
        while chunk.shl1().compare(&remaining) != Ordering::Greater {
            chunk = chunk.shl1();
            multiple = multiple.shl1();
        }
        remaining = remaining.sub(&chunk);
        quotient = quotient.add(&multiple);
    }

    Ok(quotient)
}

/// Same algorithm on i64 (same validation as the Java long overload): divisor == 0 returns
/// Err("division by zero"), a negative divisor returns Err("divisor must be positive"), and a dividend that is
/// zero or negative gives 0. The doubling step stays in range because the chunk is only doubled while the
/// doubled value is still at most the remaining dividend, which is at most i64::MAX; the doubling is done on
/// the unsigned bit pattern so that no signed overflow can occur.
///
/// Time Complexity: O(log(dividend) ^ 2)
/// Space Complexity: O(1)
pub fn divide_long(dividend: i64, divisor: i64) -> Result<i64, String> {
    if divisor == 0 {
        return Err("division by zero".to_string());
    }
    if divisor < 0 {
        return Err("divisor must be positive".to_string());
    }
    if dividend <= 0 {
        return Ok(0);
    }

    let mut quotient: i64 = 0;
    let mut remaining: i64 = dividend;

    while remaining >= divisor {
        let mut chunk: i64 = divisor;
        let mut multiple: i64 = 1;
        // chunk <= remaining <= i64::MAX, so chunk << 1 fits in 64 unsigned bits: compare unsigned.
        loop {
            let doubled: u64 = (chunk as u64).wrapping_shl(1);
            if doubled <= (remaining as u64) && (doubled as i64) > 0 {
                chunk = doubled as i64;
                multiple = multiple.wrapping_shl(1);
            } else {
                break;
            }
        }
        remaining -= chunk;
        quotient += multiple;
    }

    Ok(quotient)
}

/// Returns (quotient, remainder) for non-negative integers without using /, * or %, in O(log n) steps: binary
/// long division. Walk the bits of the dividend from the most significant down; shift the running remainder
/// left, bring in the next bit, and whenever it is at least the divisor subtract it and set that bit of the
/// quotient. That is exactly school long division in base 2, one step per bit. Only shifts, comparisons,
/// additions and subtractions are used.
///
/// divisor == 0 returns Err("division by zero"). (Negative arguments are impossible for the unsigned BigUint
/// type; see divide_with_remainder_checked for the signed entry point.)
///
/// Time Complexity: O(log dividend)
/// Space Complexity: O(1)
pub fn divide_with_remainder_big(dividend: &BigUint, divisor: &BigUint) -> Result<(BigUint, BigUint), String> {
    if divisor.is_zero() {
        return Err("division by zero".to_string());
    }
    let mut quotient: BigUint = BigUint::zero();
    let mut remainder: BigUint = BigUint::zero();
    let mut bit: i64 = (dividend.bit_length() as i64) - 1;
    while bit >= 0 {
        remainder = remainder.shl1();
        if dividend.test_bit(bit as usize) {
            remainder.set_bit(0);
        }
        if remainder.compare(divisor) != Ordering::Less {
            remainder = remainder.sub(divisor);
            quotient.set_bit(bit as usize);
        }
        bit -= 1;
    }
    Ok((quotient, remainder))
}

/// Signed entry point standing in for the Java BigInteger overload's argument validation: a negative dividend
/// or divisor returns Err("dividend and divisor must be non-negative integers") (Java: IllegalArgumentException),
/// a zero divisor returns Err("division by zero") (Java: ArithmeticException); otherwise delegates to
/// divide_with_remainder_big.
///
/// Time Complexity: O(log dividend)
/// Space Complexity: O(1)
pub fn divide_with_remainder_checked(dividend: i128, divisor: i128) -> Result<(BigUint, BigUint), String> {
    if dividend < 0 || divisor < 0 {
        return Err("dividend and divisor must be non-negative integers".to_string());
    }
    divide_with_remainder_big(&BigUint::from_u128(dividend as u128), &BigUint::from_u128(divisor as u128))
}

/// Same algorithm on i64, returning (quotient, remainder). The running remainder is always below the
/// divisor before the shift, so it stays below 2^64 and is held in a u64.
///
/// Time Complexity: O(log dividend)
/// Space Complexity: O(1)
pub fn divide_with_remainder_long(dividend: i64, divisor: i64) -> Result<(i64, i64), String> {
    if dividend < 0 || divisor < 0 {
        return Err("dividend and divisor must be non-negative integers".to_string());
    }
    if divisor == 0 {
        return Err("division by zero".to_string());
    }
    let dividend_u: u64 = dividend as u64;
    let divisor_u: u64 = divisor as u64;
    let mut quotient: u64 = 0;
    let mut remainder: u64 = 0;
    let mut bit: i32 = 63 - (dividend_u.leading_zeros() as i32);
    while bit >= 0 {
        remainder = (remainder << 1) | ((dividend_u >> (bit as u32)) & 1);
        if remainder >= divisor_u {
            remainder -= divisor_u;
            quotient |= 1u64 << (bit as u32);
        }
        bit -= 1;
    }
    Ok((quotient as i64, remainder as i64))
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

    let test_cases: [(i64, i64, i64); 7] = [
        (10, 2, 5),
        (7, 2, 3),
        (1, 1, 1),
        (0, 5, 0),
        (3, 10, 0), // dividend < divisor -> 0
        (100, 3, 33),
        (1000000, 7, 142857),
    ];

    let mut number: u32 = 0;
    for tc in test_cases.iter() {
        number += 1;
        let result: i64 = divide_long(tc.0, tc.1).unwrap();
        let big_result: Result<BigUint, String> = divide_big(&big(tc.0 as u128), &big(tc.1 as u128));
        t.check(
            number,
            result == tc.2 && big_result == Ok(big(tc.2 as u128)),
            &format!("divide({}, {}) | Expected: {}, Got: {}", tc.0, tc.1, tc.2, result),
        );
    }

    // Division by zero is an error, matching Java's own division semantics.
    number += 1;
    let mut threw: bool = divide_long(5, 0).is_err();
    if divide_big(&big(5), &BigUint::zero()).is_ok() {
        threw = false;
    }
    t.check(number, threw, "divide(5, 0) returns Err (Java: ArithmeticException)");

    // --- second prompt: quotient AND remainder in O(log n) ---
    number += 1;
    let second: Result<(i64, i64), String> = divide_with_remainder_long(10, 3);
    t.check(
        number,
        second == Ok((3, 1)),
        &format!("second prompt: divide(10, 3) -> (3, 1) | Got: {:?}", second),
    );

    number += 1;
    let two_to_64: u128 = 1u128 << 64;
    let thirty: u128 = 1000000000000000000000000000007u128;
    let fifteen: u128 = 1000000000000000u128;
    let cases: Vec<(u128, u128)> = vec![
        (0, 5),
        (3, 10),
        (7, 7),
        (1, 1),
        (100, 1),
        (two_to_64, 3),
        (thirty, fifteen),
    ];
    let mut ok = true;
    for c in cases.iter() {
        let expected: (BigUint, BigUint) = (big(c.0 / c.1), big(c.0 % c.1));
        ok &= divide_with_remainder_big(&big(c.0), &big(c.1)) == Ok(expected);
    }
    let long_case: Result<(i64, i64), String> = divide_with_remainder_long(i64::MAX, 1_000_003);
    ok &= long_case == Ok((i64::MAX / 1_000_003, i64::MAX % 1_000_003));
    t.check(number, ok, "zero, dividend below divisor, equal values, huge integers");

    number += 1;
    let mut errors: u32 = 0;
    match divide_with_remainder_long(5, 0) {
        Err(m) => {
            if m.contains("zero") {
                errors += 1;
            }
        }
        Ok(_) => {}
    }
    match divide_with_remainder_long(-5, 2) {
        Err(m) => {
            if m.contains("non-negative") {
                errors += 1;
            }
        }
        Ok(_) => {}
    }
    match divide_with_remainder_long(5, -2) {
        Err(m) => {
            if m.contains("non-negative") {
                errors += 1;
            }
        }
        Ok(_) => {}
    }
    match divide_with_remainder_checked(-5, 2) {
        Err(m) => {
            if m.contains("non-negative") {
                errors += 1;
            }
        }
        Ok(_) => {}
    }
    match divide_with_remainder_big(&big(5), &BigUint::zero()) {
        Err(m) => {
            if m.contains("zero") {
                errors += 1;
            }
        }
        Ok(_) => {}
    }
    t.check(
        number,
        errors == 5,
        "zero divisor and negative arguments each return the matching Err",
    );

    number += 1;
    let mut rng = Rng(380);
    let mut bad: Vec<String> = Vec::new();
    for round in 0..5000 {
        let a: BigUint = BigUint::random(1 + (rng.next_int(133) as usize), &mut rng);
        let b: BigUint = BigUint::random(1 + (rng.next_int(66) as usize), &mut rng).add(&big(1));
        // Independent oracle (no big-integer division available): q * b + r == a and r < b pin down the
        // quotient and remainder uniquely.
        let mut good = false;
        if let Ok((q, r)) = divide_with_remainder_big(&a, &b) {
            let recomposed: BigUint = q.mul(&b).add(&r);
            let q_plain: Result<BigUint, String> = divide_big(&a, &b);
            good = recomposed == a && r.compare(&b) == Ordering::Less && q_plain == Ok(q.clone());
        }
        if !good {
            bad.push(format!("{}/{}", a.to_decimal(), b.to_decimal()));
        }
    }
    let bad_head: Vec<String> = bad.iter().take(1).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "5000 seeded random pairs up to 40 digits satisfy q*b + r == a, r < b, and agree with divide() | Bad: {:?}",
            bad_head
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
