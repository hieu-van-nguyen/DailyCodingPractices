// This problem was asked by Stitch Fix.
//
// Pascal's triangle is a triangular array of integers constructed with the
// following formula:
//
// - The first row consists of the number 1.
// - For each subsequent row, each element is the sum of the numbers directly
//   above it, on either side.
//
// For example, here are the first few rows:
//
//     1
//    1 1
//   1 2 1
//  1 3 3 1
// 1 4 6 4 1
//
// Given an input k, return the kth row of Pascal's triangle.
//
// Bonus: Can you do this using only O(k) space?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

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

    /// Floor division by a small positive number (exact in every use below).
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

    fn pow2(exp: usize) -> BigUint {
        let mut result = BigUint::from_u64(1);
        for _ in 0..exp {
            result = result.mul_small(2);
        }
        result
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

/// Rows are numbered from 1, as in the prompt: row 1 is [1], row 2 is [1, 1], row 5 is [1, 4, 6, 4, 1]. (The
/// common 0-indexed convention would call that row 4.) Entries are big integers because they grow like 2^k
/// (the tests go to row 1001).
///
/// O(k) space, no stored triangle: keep one vector and turn row r into row r + 1 in place. Extend the row
/// by a 0, then walk from the right, adding each element's left neighbour into it (row[j] += row[j - 1]).
/// Going right to left means row[j - 1] is still last row's value when it is used.
///
/// Returns `Err` for k < 1.
///
/// Time Complexity: O(k^2)
/// Space Complexity: O(k)
pub fn pascal_row(k: i32) -> Result<Vec<BigUint>, String> {
    if k < 1 {
        return Err(String::from("k must be at least 1"));
    }
    let size = k as usize;
    let mut row: Vec<BigUint> = vec![BigUint::zero(); size];
    row[0] = BigUint::from_u64(1);
    for length in 1..size {
        // row currently holds `length` entries; the new entry at index `length` starts as 0
        let mut j = length;
        while j > 0 {
            let sum = row[j].add(&row[j - 1]);
            row[j] = sum;
            j -= 1;
        }
    }
    Ok(row)
}

/// The same row in O(k) time and space from the binomial coefficients: entry j of row k is C(k - 1, j), and
/// each coefficient follows from the previous one, C(n, j + 1) = C(n, j) * (n - j) / (j + 1), an exact
/// integer division at every step.
pub fn pascal_row_by_formula(k: i32) -> Result<Vec<BigUint>, String> {
    if k < 1 {
        return Err(String::from("k must be at least 1"));
    }
    let n = (k - 1) as usize;
    let mut row: Vec<BigUint> = Vec::new();
    row.push(BigUint::from_u64(1));
    for j in 0..n {
        let next = row[j].mul_small((n - j) as u32).div_small((j + 1) as u32);
        row.push(next);
    }
    Ok(row)
}

/// Independent oracle: the whole triangle built row by row from the prompt's rule.
pub fn pascal_triangle(rows: usize) -> Vec<Vec<BigUint>> {
    let mut triangle: Vec<Vec<BigUint>> = Vec::new();
    if rows == 0 {
        return triangle;
    }
    triangle.push(vec![BigUint::from_u64(1)]);
    for r in 1..rows {
        let previous: Vec<BigUint> = triangle[r - 1].clone();
        let mut next: Vec<BigUint> = Vec::new();
        next.push(BigUint::from_u64(1));
        for i in 0..(previous.len() - 1) {
            next.push(previous[i].add(&previous[i + 1]));
        }
        next.push(BigUint::from_u64(1));
        triangle.push(next);
    }
    triangle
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

fn big(values: &[u64]) -> Vec<BigUint> {
    let mut result: Vec<BigUint> = Vec::new();
    for v in values {
        result.push(BigUint::from_u64(*v));
    }
    result
}

fn reversed(row: &[BigUint]) -> Vec<BigUint> {
    let mut result: Vec<BigUint> = Vec::new();
    for i in 0..row.len() {
        result.push(row[row.len() - 1 - i].clone());
    }
    result
}

fn show_row(row: &[BigUint]) -> String {
    let mut parts: Vec<String> = Vec::new();
    for v in row {
        parts.push(v.to_dec());
    }
    format!("[{}]", parts.join(", "))
}

fn sum_of(row: &[BigUint]) -> BigUint {
    let mut sum = BigUint::zero();
    for v in row {
        sum = sum.add(v);
    }
    sum
}

fn main() {
    let mut t = Tester { failures: 0 };

    let expected_rows: Vec<Vec<BigUint>> = vec![
        big(&[1]),
        big(&[1, 1]),
        big(&[1, 2, 1]),
        big(&[1, 3, 3, 1]),
        big(&[1, 4, 6, 4, 1]),
    ];
    for k in 1..=expected_rows.len() {
        let result = pascal_row(k as i32).unwrap();
        t.check(
            k as u32,
            result == expected_rows[k - 1],
            &format!(
                "row {} (the prompt's triangle) | Expected: {}, Got: {}",
                k,
                show_row(&expected_rows[k - 1]),
                show_row(&result)
            ),
        );
    }

    let sixth = pascal_row(6).unwrap();
    t.check(
        6,
        sixth == big(&[1, 5, 10, 10, 5, 1]),
        &format!("row 6 | Got: {}", show_row(&sixth)),
    );

    let triangle = pascal_triangle(40);
    let mut ok = true;
    for k in 1..=40usize {
        let by_in_place = pascal_row(k as i32).unwrap();
        let by_formula = pascal_row_by_formula(k as i32).unwrap();
        ok = ok && by_in_place == triangle[k - 1] && triangle[k - 1] == by_formula;
    }
    t.check(7, ok, "rows 1-40 equal the full triangle and the binomial formula");

    ok = true;
    for k in 1..30usize {
        let row = pascal_row(k as i32).unwrap();
        let sum = sum_of(&row);
        ok = ok && sum == BigUint::pow2(k - 1) && row == reversed(&row);
    }
    t.check(8, ok, "each row sums to 2^(k-1) and is symmetric");

    let row = pascal_row_by_formula(1001).unwrap();
    let sum = sum_of(&row);
    // C(1000, 500) = (501 * ... * 1000) / 500!  (divide by 1, 2, ..., 500 one at a time; every step is exact)
    let mut central = BigUint::from_u64(1);
    for i in 1..=500u32 {
        central = central.mul_small(500 + i);
    }
    for i in 1..=500u32 {
        central = central.div_small(i);
    }
    ok = sum == BigUint::pow2(1000) && row == pascal_row(1001).unwrap() && row[500] == central;
    t.check(9, ok, "row 1001: both methods agree, sum 2^1000, middle entry C(1000, 500)");

    let mut errors: Vec<String> = Vec::new();
    for bad in [0i32, -3i32] {
        if pascal_row(bad).is_ok() {
            errors.push(format!("pascalRow({})", bad));
        }
        if pascal_row_by_formula(bad).is_ok() {
            errors.push(format!("pascalRowByFormula({})", bad));
        }
    }
    t.check(
        10,
        errors.is_empty(),
        &format!("k < 1 is rejected (Err) in both versions | Accepted: {:?}", errors),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
