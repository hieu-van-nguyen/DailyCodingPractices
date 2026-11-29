// This problem was asked by Apple.
//
// Gray code is a binary code where each successive value differ in only
// one bit, as well as when wrapping around. Gray code is common in
// hardware so that we don't see temporary spurious values during
// transitions.
//
// Given a number of bits n, generate a possible gray code for it.
//
// For example, for n = 2, one gray code would be [00, 01, 11, 10].

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// The i-th Gray code is `i ^ (i >> 1)`: flipping the bit that changes between i and i + 1 in the binary
/// counter turns every step into a single-bit change, and the last value (100..0 -> 10..0 pattern) differs
/// from the first (0) in exactly one bit, so it wraps too.
///
/// Returns the 2^n codes as i32 values (format them with `to_bit_strings` for n-bit strings).
/// n = 0 gives [0]. A negative n returns Err, and so does n above 30 (kept from the Java version, where the
/// 2^n codes would not fit in an int array).
///
/// Time Complexity: O(2^n)
/// Space Complexity: O(2^n)
pub fn gray_code(n: i32) -> Result<Vec<i32>, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }
    if n > 30 {
        return Err("n must be at most 30".to_string());
    }
    let size: usize = 1usize << (n as u32);
    let mut codes: Vec<i32> = Vec::with_capacity(size);
    for i in 0..size {
        let v: i32 = i as i32;
        codes.push(v ^ (v >> 1));
    }
    Ok(codes)
}

/// Formats each code as a zero-padded n-bit binary string (the empty string when n = 0).
pub fn to_bit_strings(codes: &[i32], n: i32) -> Vec<String> {
    let mut result: Vec<String> = Vec::with_capacity(codes.len());
    for &c in codes.iter() {
        if n > 0 {
            let bits: String = format!("{:b}", c);
            let width: usize = n as usize;
            let pad: usize = if width > bits.len() { width - bits.len() } else { 0 };
            result.push(format!("{}{}", "0".repeat(pad), bits));
        } else {
            result.push(String::new());
        }
    }
    result
}

/// Independent check of the defining properties, including wrap-around.
pub fn is_valid_gray_code(codes: &[i32], n: i32) -> bool {
    if n < 0 || n > 30 {
        return false;
    }
    let size: usize = 1usize << (n as u32);
    if codes.len() != size {
        return false;
    }
    let mut distinct: HashSet<i32> = HashSet::new();
    for &c in codes.iter() {
        distinct.insert(c);
    }
    if distinct.len() != codes.len() {
        return false;
    }
    let limit: i32 = 1i32 << (n as u32);
    for &c in codes.iter() {
        if c < 0 || c >= limit {
            return false;
        }
    }
    for i in 0..codes.len() {
        let next: i32 = codes[(i + 1) % codes.len()];
        let differing_bits: u32 = (codes[i] ^ next).count_ones();
        if codes.len() > 1 && differing_bits != 1 {
            return false;
        }
    }
    true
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

fn strs(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: Vec<String> = to_bit_strings(&gray_code(2).unwrap(), 2);
    t.check(
        1,
        result == strs(&["00", "01", "11", "10"]),
        &format!("n=2 matches the prompt | Expected: [00, 01, 11, 10], Got: {:?}", result),
    );

    result = to_bit_strings(&gray_code(3).unwrap(), 3);
    let expected: Vec<String> = strs(&["000", "001", "011", "010", "110", "111", "101", "100"]);
    t.check(
        2,
        result == expected,
        &format!("n=3 | Expected: {:?}, Got: {:?}", expected, result),
    );

    let g1: Vec<i32> = gray_code(1).unwrap();
    t.check(3, g1 == vec![0, 1], &format!("n=1 | Got: {:?}", g1));
    let g0: Vec<i32> = gray_code(0).unwrap();
    t.check(4, g0 == vec![0], &format!("n=0 | Got: {:?}", g0));

    let mut ok = true;
    for n in 0..=10 {
        ok &= is_valid_gray_code(&gray_code(n).unwrap(), n);
    }
    t.check(
        5,
        ok,
        "n=0..10 are valid Gray codes: all distinct, one-bit steps, wraps around",
    );

    // The validator itself must reject a bad sequence (plain binary counting).
    t.check(
        6,
        !is_valid_gray_code(&[0, 1, 2, 3], 2),
        "validator rejects plain binary 0,1,2,3",
    );

    let threw: bool = gray_code(-1).is_err();
    t.check(7, threw, "n=-1 returns Err (Java: IllegalArgumentException)");

    // Kept from the Java version: n is capped at 30 (the Java codes live in an int[]).
    let threw31: bool = gray_code(31).is_err();
    t.check(
        8,
        threw31,
        "n=31 (more codes than the Java int[] could hold) returns Err",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
