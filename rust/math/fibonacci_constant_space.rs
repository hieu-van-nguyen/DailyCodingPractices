// This problem was asked by Apple.
//
// Implement the function fib(n), which returns the nth number in the
// Fibonacci sequence, using only O(1) space.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::fmt;

/// Minimal unsigned big integer in base 2^32 (little-endian limbs, no trailing zero limbs, zero = empty),
/// standing in for Java's BigInteger. Only the operations needed here are provided.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigUint {
    limbs: Vec<u32>,
}

impl BigUint {
    pub fn zero() -> BigUint {
        BigUint { limbs: Vec::new() }
    }

    pub fn from_u64(v: u64) -> BigUint {
        let mut limbs: Vec<u32> = Vec::new();
        let mut x: u64 = v;
        while x > 0 {
            limbs.push((x & 0xFFFF_FFFF) as u32);
            x >>= 32;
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

    pub fn add(&self, o: &BigUint) -> BigUint {
        let len = if self.limbs.len() > o.limbs.len() { self.limbs.len() } else { o.limbs.len() };
        let mut res: Vec<u32> = Vec::with_capacity(len + 1);
        let mut carry: u64 = 0;
        for i in 0..len {
            let a: u64 = if i < self.limbs.len() { self.limbs[i] as u64 } else { 0 };
            let b: u64 = if i < o.limbs.len() { o.limbs[i] as u64 } else { 0 };
            let cur: u64 = a + b + carry;
            res.push((cur & 0xFFFF_FFFF) as u32);
            carry = cur >> 32;
        }
        if carry > 0 {
            res.push(carry as u32);
        }
        let mut r = BigUint { limbs: res };
        r.trim();
        r
    }

    /// Subtraction; requires self >= o (the caller guarantees it).
    pub fn sub(&self, o: &BigUint) -> BigUint {
        let mut res: Vec<u32> = Vec::with_capacity(self.limbs.len());
        let mut borrow: i64 = 0;
        for i in 0..self.limbs.len() {
            let b: i64 = if i < o.limbs.len() { o.limbs[i] as i64 } else { 0 };
            let mut d: i64 = self.limbs[i] as i64 - b - borrow;
            if d < 0 {
                d += 1i64 << 32;
                borrow = 1;
            } else {
                borrow = 0;
            }
            res.push(d as u32);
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
        let mut res: Vec<u32> = vec![0; la + lb];
        for i in 0..la {
            let mut carry: u64 = 0;
            let ai: u64 = self.limbs[i] as u64;
            for j in 0..lb {
                let cur: u64 = res[i + j] as u64 + ai * (o.limbs[j] as u64) + carry;
                res[i + j] = (cur & 0xFFFF_FFFF) as u32;
                carry = cur >> 32;
            }
            res[i + lb] = carry as u32;
        }
        let mut r = BigUint { limbs: res };
        r.trim();
        r
    }

    /// Doubling (shift left by one bit).
    pub fn shift_left_1(&self) -> BigUint {
        self.add(self)
    }

    /// Number of bits in the binary representation (0 for zero).
    pub fn bit_length(&self) -> u64 {
        if self.limbs.is_empty() {
            return 0;
        }
        let top: u32 = self.limbs[self.limbs.len() - 1];
        (self.limbs.len() as u64 - 1) * 32 + (32 - top.leading_zeros()) as u64
    }
}

impl fmt::Display for BigUint {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if self.limbs.is_empty() {
            return write!(f, "0");
        }
        // Repeated division by 10^9 (quadratic; only used to print small values).
        let mut work: Vec<u32> = self.limbs.clone();
        let mut chunks: Vec<u64> = Vec::new();
        while !work.is_empty() {
            let mut rem: u64 = 0;
            for i in (0..work.len()).rev() {
                let cur: u64 = (rem << 32) | (work[i] as u64);
                work[i] = (cur / 1_000_000_000) as u32;
                rem = cur % 1_000_000_000;
            }
            while let Some(&last) = work.last() {
                if last == 0 {
                    work.pop();
                } else {
                    break;
                }
            }
            chunks.push(rem);
        }
        let mut s = String::new();
        let top = chunks.len() - 1;
        s.push_str(&format!("{}", chunks[top]));
        for i in (0..top).rev() {
            s.push_str(&format!("{:09}", chunks[i]));
        }
        write!(f, "{}", s)
    }
}

/// Keep just the last two numbers and slide them forward, so memory use is two integers however large n is (no
/// list, no recursion stack, no memo table). Indexing: fib(0) = 0, fib(1) = 1, fib(2) = 1, ... The values are
/// `BigUint`s because Fibonacci numbers outgrow a u64 after fib(93).
///
/// Time Complexity: O(n) additions
/// Space Complexity: O(1) (the numbers themselves grow, but only two are held)
///
/// Returns `Err` for negative n.
pub fn fib(n: i32) -> Result<BigUint, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }
    let mut previous: BigUint = BigUint::zero();
    let mut current: BigUint = BigUint::from_u64(1);
    for _ in 0..n {
        let next = previous.add(&current);
        previous = current;
        current = next;
    }
    Ok(previous)
}

/// O(log n) steps, still O(1) extra space. Uses the identities
/// F(2k) = F(k) * (2 * F(k + 1) - F(k)) and F(2k + 1) = F(k)^2 + F(k + 1)^2
/// and walks the bits of n from the most significant down: the pair (F(k), F(k + 1)) is doubled for every bit,
/// then advanced by one when that bit is 1.
///
/// Time Complexity: O(log n) multiplications
/// Space Complexity: O(1)
///
/// Returns `Err` for negative n.
pub fn fib_fast_doubling(n: i32) -> Result<BigUint, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }
    let nn: u32 = n as u32;
    let mut a: BigUint = BigUint::zero(); // F(0)
    let mut b: BigUint = BigUint::from_u64(1); // F(1)
    let mut bit: i32 = 31 - nn.leading_zeros() as i32;
    while bit >= 0 {
        let doubled = a.mul(&b.shift_left_1().sub(&a)); // F(2k)
        let doubled_plus_one = a.mul(&a).add(&b.mul(&b)); // F(2k + 1)
        a = doubled;
        b = doubled_plus_one;
        if ((nn >> (bit as u32)) & 1) == 1 {
            let sum = a.add(&b);
            a = b;
            b = sum;
        }
        bit -= 1;
    }
    Ok(a)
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

    let known: Vec<(i32, u64)> = vec![
        (0, 0),
        (1, 1),
        (2, 1),
        (3, 2),
        (10, 55),
        (20, 6765),
        (50, 12586269025),
        (90, 2880067194370816120),
    ];
    let mut number: u32 = 0;
    for pair in known.iter() {
        number += 1;
        let result: BigUint = fib(pair.0).unwrap();
        t.check(
            number,
            result == BigUint::from_u64(pair.1),
            &format!("fib({}) | Expected: {}, Got: {}", pair.0, pair.1, result),
        );
    }

    number += 1;
    let mut sequence: Vec<BigUint> = Vec::new();
    sequence.push(BigUint::zero());
    sequence.push(BigUint::from_u64(1));
    for i in 2..=300usize {
        let next = sequence[i - 1].add(&sequence[i - 2]); // an array-based reference
        sequence.push(next);
    }
    let mut bad: Vec<i32> = Vec::new();
    for n in 0..=300i32 {
        let loop_value = fib(n).unwrap();
        let fast_value = fib_fast_doubling(n).unwrap();
        if loop_value != sequence[n as usize] || fast_value != sequence[n as usize] {
            bad.push(n);
        }
    }
    let shown = if bad.len() < 3 { bad.len() } else { 3 };
    t.check(
        number,
        bad.is_empty(),
        &format!("both versions match an array-built sequence for n = 0..300 | Bad: {:?}", &bad[..shown]),
    );

    number += 1;
    t.check(
        number,
        fib(20000).unwrap() == fib_fast_doubling(20000).unwrap(),
        "the loop and fast doubling agree at n = 20000",
    );

    number += 1;
    let n: i32 = 1_000_000;
    let value: BigUint = fib_fast_doubling(n).unwrap();
    // Binet's formula gives the digit count without converting the huge integer to text:
    // F(n) is about phi^n / sqrt(5), so it has floor(n*log10(phi) - log10(sqrt(5))) + 1 digits.
    let phi: f64 = (1.0 + 5.0f64.sqrt()) / 2.0;
    let digits: i32 = (n as f64 * phi.log10() - 5.0f64.sqrt().log10()) as i32 + 1;
    let estimated_digits: f64 = value.bit_length() as f64 * 2.0f64.log10();
    let ok = digits == 208988 && (estimated_digits - digits as f64).abs() < 1.5;
    t.check(
        number,
        ok,
        &format!(
            "fast doubling reaches n = 1,000,000 almost instantly; digit count agrees with Binet's formula | Digits: {}",
            digits
        ),
    );

    number += 1;
    if fib(-1).is_err() {
        t.check(number, true, "negative n raises an error (IllegalArgumentException)");
    } else {
        t.check(number, false, "negative n | Expected: error (IllegalArgumentException)");
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
