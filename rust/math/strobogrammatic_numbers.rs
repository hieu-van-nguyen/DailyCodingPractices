// This problem was asked by Twitter.
//
// A strobogrammatic number is a positive number that appears the same after being rotated 180 degrees. For example, 16891 is strobogrammatic.
//
// Create a program that finds all strobogrammatic numbers with N digits.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

const PAIRS: [(&str, &str); 5] = [("0", "0"), ("1", "1"), ("8", "8"), ("6", "9"), ("9", "6")];
const CENTERS: [&str; 3] = ["0", "1", "8"]; // digits that look the same upside down

/// Rotating by 180 degrees reverses the digit order and turns each digit upside down: 0, 1, 8 stay, 6 and 9
/// swap, and no other digit is valid. So an N-digit number is strobogrammatic exactly when digit i and digit
/// N-1-i form one of the pairs (0,0), (1,1), (8,8), (6,9), (9,6), and an odd-length number has a
/// self-symmetric middle digit (0, 1 or 8). Build outward from the middle: start with [""] (even) or
/// ["0","1","8"] (odd) and wrap each result in every pair. The outermost pair cannot be (0,0), since the
/// number must not start with 0 ("positive"; a lone "0" is not positive either, so N = 1 gives 1 and 8).
///
/// Returns the numbers as strings, sorted, so that no leading digit is lost. N must be a positive integer,
/// otherwise `Err`. The count is 4 * 5^(N/2 - 1) for even N, and 3 * 4 * 5^((N-3)/2)
/// for odd N >= 3.
///
/// Time Complexity: O(N * count)
/// Space Complexity: O(N * count)
pub fn strobogrammatic_numbers(n: i32) -> Result<Vec<String>, String> {
    if n < 1 {
        return Err("n must be a positive integer".to_string());
    }
    let mut layer: Vec<String> = Vec::new();
    if n % 2 == 0 {
        layer.push(String::new());
    } else {
        for c in CENTERS.iter() {
            layer.push(c.to_string());
        }
    }
    let mut width: i32 = layer[0].len() as i32;
    while width < n {
        let outermost = width + 2 == n;
        let mut next: Vec<String> = Vec::new();
        for middle in layer.iter() {
            for pair in PAIRS.iter() {
                if outermost && pair.0 == "0" {
                    continue;
                }
                let mut s = String::new();
                s.push_str(pair.0);
                s.push_str(middle);
                s.push_str(pair.1);
                next.push(s);
            }
        }
        layer = next;
        width += 2;
    }
    if n == 1 {
        layer.retain(|d| d != "0");
    }
    layer.sort();
    Ok(layer)
}

/// Rotate the digits explicitly and compare.
pub fn is_strobogrammatic(text: &str) -> bool {
    let chars: Vec<char> = text.chars().collect();
    let mut rotated: Vec<char> = Vec::new();
    let mut i = chars.len();
    while i > 0 {
        i -= 1;
        let c = chars[i];
        match c {
            '0' | '1' | '8' => rotated.push(c),
            '6' => rotated.push('9'),
            '9' => rotated.push('6'),
            _ => return false,
        }
    }
    rotated == chars
}

/// Independent oracle: check every N-digit number (N between 1 and 18 so the range fits in a long).
pub fn strobogrammatic_by_brute_force(n: i32) -> Result<Vec<String>, String> {
    if n < 1 || n > 18 {
        return Err("n must be between 1 and 18".to_string());
    }
    let mut low: i64 = 1;
    for _ in 1..n {
        low *= 10;
    }
    let high: i64 = low * 10; // exclusive
    let mut result: Vec<String> = Vec::new();
    let mut v: i64 = low;
    while v < high {
        let s = v.to_string();
        if is_strobogrammatic(&s) {
            result.push(s);
        }
        v += 1;
    }
    Ok(result)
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
    items.iter().map(|s| s.to_string()).collect()
}

fn main() {
    let mut t = Tester { failures: 0 };

    t.check(
        1,
        is_strobogrammatic("16891") && !is_strobogrammatic("1689") && !is_strobogrammatic("12"),
        "prompt example: 16891 is strobogrammatic (sanity check of the rotation test)",
    );

    let ns: Vec<i32> = vec![1, 2, 3];
    let expecteds: Vec<Vec<String>> = vec![
        strs(&["1", "8"]),
        strs(&["11", "69", "88", "96"]),
        strs(&[
            "101", "111", "181", "609", "619", "689", "808", "818", "888", "906", "916", "986",
        ]),
    ];
    let mut number: u32 = 1;
    for i in 0..ns.len() {
        number += 1;
        let result: Vec<String> = strobogrammatic_numbers(ns[i]).unwrap_or_default();
        t.check(
            number,
            result == expecteds[i],
            &format!(
                "N={} | Expected: {:?}, Got: {:?}",
                ns[i], expecteds[i], result
            ),
        );
    }

    number += 1;
    let mut bad: Vec<i32> = Vec::new();
    for n in 1..8 {
        let a = strobogrammatic_numbers(n);
        let b = strobogrammatic_by_brute_force(n);
        if a != b {
            bad.push(n);
        }
    }
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "N = 1..7 equals the brute-force check of every N-digit number | Bad N: {:?}",
            bad
        ),
    );

    number += 1;
    let five: Vec<String> = strobogrammatic_numbers(5).unwrap_or_default();
    t.check(
        number,
        five.contains(&"16891".to_string()) && five.len() == 60,
        &format!("N=5 contains 16891 and has 3 * 4 * 5 = 60 numbers | Got {}", five.len()),
    );

    number += 1;
    let mut counts: Vec<i64> = Vec::new();
    let mut formula: Vec<i64> = Vec::new();
    for n in 2..=12 {
        counts.push(strobogrammatic_numbers(n).unwrap_or_default().len() as i64);
        let mut pow: i64 = 1;
        if n % 2 == 0 {
            for _ in 0..(n / 2 - 1) {
                pow *= 5;
            }
            formula.push(4 * pow);
        } else {
            for _ in 0..((n - 3) / 2) {
                pow *= 5;
            }
            formula.push(12 * pow);
        }
    }
    t.check(
        number,
        counts == formula,
        &format!("counts for N = 2..12 follow the closed form | Got: {:?}", counts),
    );

    number += 1;
    let ten: Vec<String> = strobogrammatic_numbers(10).unwrap_or_default();
    let distinct: HashSet<String> = ten.iter().cloned().collect();
    let mut ok = distinct.len() == ten.len();
    for x in ten.iter() {
        ok = ok && is_strobogrammatic(x) && !x.starts_with('0') && x.len() == 10;
    }
    t.check(
        number,
        ok,
        &format!("N=10: {} distinct valid numbers, none starting with 0", ten.len()),
    );

    // Python also rejects 2.5, "3", None and True here (type errors); in Rust the parameter is an i32, so
    // the nearest meaningful check is the extreme and non-positive values.
    number += 1;
    let mut errors: Vec<i32> = Vec::new();
    let bad_inputs: Vec<i32> = vec![0, -3, i32::MIN, -1];
    for &bad_input in bad_inputs.iter() {
        if strobogrammatic_numbers(bad_input).is_ok() {
            errors.push(bad_input);
        }
    }
    t.check(
        number,
        errors.is_empty(),
        &format!("N below 1 returns Err | Accepted: {:?}", errors),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
