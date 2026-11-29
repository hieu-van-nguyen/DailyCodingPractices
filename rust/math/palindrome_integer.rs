// This problem was asked by Palantir.
//
// Write a program that checks whether an integer is a palindrome. For
// example, 121 is a palindrome, as well as 888. 678 is not a palindrome. Do
// not convert the integer into a string.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Reverse only the second half of the digits and compare it with the first half. Repeatedly move the last
/// digit of n onto `reversed_half` until reversed_half >= n, which happens after half the digits have
/// moved; an odd digit count leaves the middle digit in reversed_half, so drop it with / 10 before comparing.
/// Reversing just half also means there is no overflow risk with fixed-width integers (this holds for every
/// i64, including i64::MAX).
///
/// Negative numbers are not palindromes (the minus sign has no mirror). A number ending in 0 can't be one
/// either, unless it is 0 itself.
///
/// Time Complexity: O(log10 n)
/// Space Complexity: O(1)
pub fn is_palindrome_number(n: i64) -> bool {
    if n < 0 || (n % 10 == 0 && n != 0) {
        return false;
    }

    let mut rest: i64 = n;
    let mut reversed_half: i64 = 0;
    while rest > reversed_half {
        reversed_half = reversed_half * 10 + rest % 10;
        rest /= 10;
    }
    rest == reversed_half || rest == reversed_half / 10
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

/// The prompt forbids converting to a string in the solution; a string oracle is fine in a test.
fn palindrome_by_string(n: i64) -> bool {
    let s: String = n.to_string();
    let reversed: String = s.chars().rev().collect();
    n >= 0 && s == reversed
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<i64> = vec![
        121, 888, 678, 0, 7, 10, 100, 11, 12, 1221, 12321, 123321, -121, 1000021,
        2147447412,                // larger than a 32-bit-safe full reversal
        1000000000000000001,
    ];
    let expected: Vec<bool> = vec![
        true, true, false, true, true, false, false, true, false, true, true, true, false, false,
        true, true,
    ];
    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: bool = is_palindrome_number(inputs[i]);
        t.check(
            number,
            result == expected[i],
            &format!("n={} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    number += 1;
    let mut bad: Vec<i64> = Vec::new();
    for n in -50i64..20000i64 {
        if is_palindrome_number(n) != palindrome_by_string(n) {
            bad.push(n);
        }
    }
    let bad_head: usize = std::cmp::min(5, bad.len());
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "every integer from -50 to 19999 matches a string-based oracle | Bad: {:?}",
            &bad[..bad_head]
        ),
    );

    // Fixed-width extremes must neither overflow nor misreport.
    number += 1;
    let near_max: i64 = 9_223_372_036_302_763_229;
    t.check(
        number,
        !is_palindrome_number(i64::MAX)
            && !is_palindrome_number(i64::MIN)
            && is_palindrome_number(9_000_000_000_000_000_009)
            && is_palindrome_number(near_max) == palindrome_by_string(near_max),
        "extreme i64 values (i64::MAX, i64::MIN, 19-digit palindrome) are handled without overflow",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
