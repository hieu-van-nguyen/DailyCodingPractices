// This problem was asked by LinkedIn.
//
// Given a string, return whether it represents a number. Here are the
// different kinds of numbers:
//
// - "10", a positive integer
// - "-10", a negative integer
// - "10.1", a positive real number
// - "-10.1", a negative real number
// - "1e5", a number in scientific notation
//
// And here are examples of non-numbers:
//
// - "a"
// - "x 1"
// - "a -2"
// - "-"

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

fn is_digit(c: char) -> bool {
    c >= '0' && c <= '9'
}

/// Hand-written scanner for: [sign] digits-with-optional-dot [e [sign] digits].
///
/// Decisions where the prompt is silent: a leading '+' is allowed; "5." and ".5" are numbers but "." alone
/// is not (at least one digit must appear around the dot); 'e' or 'E' must be followed by an optionally signed
/// run of at least one digit; no whitespace is tolerated. Only the ASCII digits 0-9 count (not other Unicode
/// digits). The scanner is deliberately not `str::parse::<f64>`, which would also accept things like
/// "inf", "NaN" and "infinity".
///
/// Time Complexity: O(n)
/// Space Complexity: O(n) for the char buffer (O(1) extra beyond it)
pub fn is_number(s: &str) -> bool {
    let chars: Vec<char> = s.chars().collect();
    let n = chars.len();
    let mut i: usize = 0;

    if i < n && (chars[i] == '+' || chars[i] == '-') {
        i += 1;
    }

    let mut digits_before: usize = 0;
    while i < n && is_digit(chars[i]) {
        i += 1;
        digits_before += 1;
    }

    let mut digits_after: usize = 0;
    if i < n && chars[i] == '.' {
        i += 1;
        while i < n && is_digit(chars[i]) {
            i += 1;
            digits_after += 1;
        }
    }

    if digits_before + digits_after == 0 {
        return false;
    }

    if i < n && (chars[i] == 'e' || chars[i] == 'E') {
        i += 1;
        if i < n && (chars[i] == '+' || chars[i] == '-') {
            i += 1;
        }
        let mut exponent_digits: usize = 0;
        while i < n && is_digit(chars[i]) {
            i += 1;
            exponent_digits += 1;
        }
        if exponent_digits == 0 {
            return false;
        }
    }

    i == n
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

    let valid: Vec<&str> = vec!["10", "-10", "10.1", "-10.1", "1e5", "+3", "5.", ".5", "1e+5", "-1.5E-3", "0"];
    let invalid: Vec<&str> = vec![
        "a", "x 1", "a -2", "-", "", ".", " 1", "1 ", "1e", "e5", "1e5.5", "--1", "1_0", "inf", "nan", "+.",
        "1.2.3", "-e3", "1e-",
    ];

    let mut test_number: u32 = 0;
    for s in valid.iter() {
        test_number += 1;
        let result = is_number(s);
        t.check(
            test_number,
            result,
            &format!("isNumber(\"{}\") | Expected: true, Got: {}", s, result),
        );
    }

    for s in invalid.iter() {
        test_number += 1;
        let result = is_number(s);
        t.check(
            test_number,
            !result,
            &format!("isNumber(\"{}\") | Expected: false, Got: {}", s, result),
        );
    }

    // Java-specific: Unicode digits and Java's own float syntax are not numbers here.
    test_number += 1;
    t.check(
        test_number,
        !is_number("\u{0661}\u{0662}")
            && !is_number("1d")
            && !is_number("0x10")
            && !is_number("Infinity")
            && !is_number("NaN")
            && !is_number("1f"),
        "non-ASCII digits and Java literal syntax (1d, 0x10, Infinity, NaN, 1f) are rejected",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
