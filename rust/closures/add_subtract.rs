// This problem was asked by Squarespace.
//
// Write a function, add_subtract, which alternately adds and subtracts curried arguments. Here are some sample operations:
//
// add_subtract(7) -> 7
//
// add_subtract(1)(2)(3) -> 1 + 2 - 3 -> 0
//
// add_subtract(-5)(10)(3)(9) -> -5 + 10 - 3 + 9 -> 11
//
// (Rust has no callable numbers, so the curried calls are written add_subtract(1).call(2)?.call(3)?, and the
// running total is read with value(). Each call returns a Result because overflow is reported as an error.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::fmt;

/// The running total together with the sign of the next operation. Python used a callable int subclass; Rust
/// cannot make a number callable, so this small immutable struct plays that role: `value()` is the
/// total and `call(n)` returns a NEW Running with the number added or subtracted, so curried calls
/// look like `add_subtract(1).call(2)?.call(3)?`. Because each call returns a fresh value and nothing is
/// mutated, a partial result can be reused: `f = add_subtract(1); f.call(2)` and `f.call(5)` do not
/// affect each other.
///
/// Arithmetic overflow returns Err instead of silently wrapping around (Java: ArithmeticException).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Running {
    total: i64,
    next_sign: i32,
}

impl Running {
    /// The running total after the arguments seen so far.
    pub fn value(&self) -> i64 {
        self.total
    }

    /// Adds or subtracts the number (alternating, starting with an addition) and returns the new state.
    pub fn call(&self, number: i64) -> Result<Running, String> {
        let delta: i64 = if self.next_sign > 0 {
            number
        } else {
            match number.checked_neg() {
                Some(v) => v,
                None => return Err("long overflow".to_string()),
            }
        };
        match self.total.checked_add(delta) {
            Some(new_total) => Ok(Running {
                total: new_total,
                next_sign: -self.next_sign,
            }),
            None => Err("long overflow".to_string()),
        }
    }
}

impl fmt::Display for Running {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.total)
    }
}

/// The first argument starts the total, then the following arguments are alternately added and subtracted,
/// beginning with an addition: the second is added, the third subtracted, the fourth added, and so on (this
/// is how the prompt's examples work out: 1 + 2 - 3 = 0, -5 + 10 - 3 + 9 = 11). A single argument just gives
/// itself. Read the total with `value()`; continue the chain with `call(next)`.
///
/// Time Complexity: O(1) per call (O(k) for k arguments)
/// Space Complexity: O(1) per call
pub fn add_subtract(first: i64) -> Running {
    Running {
        total: first,
        next_sign: 1,
    }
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

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

/// add_subtract(first).call(rest[0])?.call(rest[1])? ... stopping at the first error.
fn chain(first: i64, rest: &[i64]) -> Result<Running, String> {
    let mut cur: Running = add_subtract(first);
    for &x in rest.iter() {
        cur = cur.call(x)?;
    }
    Ok(cur)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: Running = add_subtract(7);
    t.check(
        1,
        result.value() == 7,
        &format!("add_subtract(7) -> 7 | Got: {}", result),
    );

    result = chain(1, &[2, 3]).unwrap();
    t.check(
        2,
        result.value() == 0,
        &format!("add_subtract(1).call(2).call(3) -> 1 + 2 - 3 -> 0 | Got: {}", result),
    );

    result = chain(-5, &[10, 3, 9]).unwrap();
    t.check(
        3,
        result.value() == 11,
        &format!("add_subtract(-5).call(10).call(3).call(9) -> 11 | Got: {}", result),
    );

    let base: Running = add_subtract(1);
    let two: Running = base.call(2).unwrap();
    let five: Running = base.call(5).unwrap();
    let two_ten: Running = two.call(10).unwrap();
    t.check(
        4,
        base.value() == 1 && two.value() == 3 && five.value() == 6 && two_ten.value() == -7,
        &format!(
            "partial results are not mutated by later calls (1 + 2 = 3, 1 + 5 = 6, 1 + 2 - 10 = -7) | Got: {}, {}, {}, {}",
            base, two, five, two_ten
        ),
    );

    let mut rng = Rng(166);
    let mut bad: u32 = 0;
    for _round in 0..500 {
        let count: usize = rng.next_int(12) + 1;
        let mut numbers: Vec<i64> = Vec::with_capacity(count);
        for _i in 0..count {
            numbers.push((rng.next_int(101) as i64) - 50);
        }
        let mut expected: i64 = numbers[0];
        for i in 1..numbers.len() {
            if i % 2 == 1 {
                expected += numbers[i];
            } else {
                expected -= numbers[i];
            }
        }
        let rest: Vec<i64> = numbers[1..].to_vec();
        let chained: Running = chain(numbers[0], &rest).unwrap();
        if chained.value() != expected {
            bad += 1;
        }
    }
    t.check(
        5,
        bad == 0,
        &format!(
            "500 seeded random chains (first, then + - + - ...) match a direct sum | Bad: {}",
            bad
        ),
    );

    let mut long_chain: Running = add_subtract(0);
    let mut expected_sum: i64 = 0;
    for i in 1..=2000i64 {
        long_chain = long_chain.call(i).unwrap();
        if i % 2 == 1 {
            expected_sum += i;
        } else {
            expected_sum -= i; // 0, then +1 -2 +3 -4 ...
        }
    }
    t.check(
        6,
        long_chain.value() == expected_sum,
        &format!(
            "a chain of 2000 calls (no recursion involved) | Expected: {}, Got: {}",
            expected_sum, long_chain
        ),
    );

    let r123: Running = add_subtract(1).call(2).unwrap().call(3).unwrap();
    let r41: Running = add_subtract(4).call(1).unwrap();
    let r12a: Running = add_subtract(1).call(2).unwrap();
    let r12b: Running = add_subtract(1).call(2).unwrap();
    t.check(
        7,
        r123.to_string() == "0" && r41.value() + 1 == 6 && r12a == r12b,
        "the result prints as a plain number, supports arithmetic on value(), and compares by state",
    );

    // Python rejected floats, strings, None and bools with TypeError because its callable int subclass would
    // silently truncate them. Rust's static types already rule those out, so the nearest meaningful check is
    // that overflow is detected rather than silently wrapping.
    let mut rejected: u32 = 0;
    if add_subtract(i64::MAX).call(1).is_err() {
        rejected += 1;
    }
    if chain(0, &[i64::MIN, 1, i64::MIN]).is_err() {
        rejected += 1;
    }
    if chain(0, &[1, i64::MIN]).is_err() {
        rejected += 1;
    }
    t.check(
        8,
        rejected == 3,
        "overflow returns Err (Java: ArithmeticException) instead of silently wrapping around",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
