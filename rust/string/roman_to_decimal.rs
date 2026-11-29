// This problem was asked by Facebook.
//
// Given a number in Roman numeral format, convert it to decimal.
//
// The values of Roman numerals are as follows:
//
// {
//     'M': 1000,
//     'D': 500,
//     'C': 100,
//     'L': 50,
//     'X': 10,
//     'V': 5,
//     'I': 1
// }
//
// In addition, note that the Roman numeral system uses subtractive notation
// for numbers such as IV and XL.
//
// For the input XIV, for instance, you should return 14

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Value of one of the seven Roman symbols, or None for anything else (lower case included).
fn roman_value(symbol: char) -> Option<i64> {
    match symbol {
        'M' => Some(1000),
        'D' => Some(500),
        'C' => Some(100),
        'L' => Some(50),
        'X' => Some(10),
        'V' => Some(5),
        'I' => Some(1),
        _ => None,
    }
}

/// Scan from the right, remembering the largest symbol value seen so far. A symbol smaller than that value is
/// subtracted (the subtractive notation: IV = 5 - 1, XC = 100 - 10); otherwise it is added. Going right to
/// left means everything to the right is already known, so a single pass suffices.
///
/// Only the seven symbols are checked: the result for non-canonical numerals like "IIII" or "VX" is
/// whatever the rule above yields, and the function does not verify that the input is a properly formed
/// numeral. Lower-case or unknown characters, and the empty string (or None), return `Err`
/// (Java threw IllegalArgumentException). The total is an i64, so even absurdly long numerals cannot overflow.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn roman_to_decimal(numeral: Option<&str>) -> Result<i64, String> {
    let text: &str = match numeral {
        None => return Err("numeral must not be empty".to_string()),
        Some(s) => s,
    };
    if text.is_empty() {
        return Err("numeral must not be empty".to_string());
    }

    let mut total: i64 = 0;
    let mut previous: i64 = 0;
    for symbol in text.chars().rev() {
        let value: i64 = match roman_value(symbol) {
            None => return Err(format!("invalid Roman numeral symbol '{}'", symbol)),
            Some(v) => v,
        };
        if value >= previous {
            total += value;
        } else {
            total -= value;
        }
        if value > previous {
            previous = value;
        }
    }
    Ok(total)
}

/// Independent encoder (greedy over the standard value table) used by the round-trip test.
pub fn decimal_to_roman(number: i32) -> String {
    let values: [i32; 13] = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
    let symbols: [&str; 13] = [
        "M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I",
    ];
    let mut remaining = number;
    let mut sb = String::new();
    for i in 0..values.len() {
        let count = remaining / values[i];
        remaining %= values[i];
        sb.push_str(&symbols[i].repeat(count as usize));
    }
    sb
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

fn throws_illegal_argument(text: Option<&str>) -> bool {
    roman_to_decimal(text).is_err()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let numerals: Vec<&str> = vec![
        "XIV", "I", "III", "IV", "IX", "LVIII", "XL", "XC", "CD", "CM", "MCMXCIV", "MMXXVI", "MMMCMXCIX",
    ];
    let expecteds: Vec<i64> = vec![14, 1, 3, 4, 9, 58, 40, 90, 400, 900, 1994, 2026, 3999];

    let mut test_number: u32 = 0;
    for i in 0..numerals.len() {
        test_number += 1;
        let result: i64 = match roman_to_decimal(Some(numerals[i])) {
            Ok(v) => v,
            Err(_) => -1,
        };
        t.check(
            test_number,
            result == expecteds[i],
            &format!("{} | Expected: {}, Got: {}", numerals[i], expecteds[i], result),
        );
    }

    test_number += 1;
    let mut bad: Vec<i32> = Vec::new();
    for n in 1..4000 {
        let encoded: String = decimal_to_roman(n);
        let ok = match roman_to_decimal(Some(encoded.as_str())) {
            Ok(v) => v == n as i64,
            Err(_) => false,
        };
        if !ok {
            bad.push(n);
        }
    }
    let shown = std::cmp::min(3, bad.len());
    t.check(
        test_number,
        bad.is_empty(),
        &format!("round trip for every number 1..3999 | Bad: {:?}", &bad[..shown]),
    );

    let invalid: Vec<&str> = vec!["", "ABC", "xiv"];
    for text in invalid.iter() {
        test_number += 1;
        t.check(
            test_number,
            throws_illegal_argument(Some(*text)),
            &format!("'{}' raises IllegalArgumentException", text),
        );
    }

    test_number += 1;
    t.check(
        test_number,
        throws_illegal_argument(None),
        "null raises IllegalArgumentException",
    );

    test_number += 1;
    t.check(
        test_number,
        roman_to_decimal(Some("IIII")) == Ok(4) && roman_to_decimal(Some("VX")) == Ok(5),
        "non-canonical numerals are not rejected: IIII = 4, VX = 5 (the single right-to-left rule)",
    );

    test_number += 1;
    let big_text = "M".repeat(3_000_000);
    let big: i64 = match roman_to_decimal(Some(big_text.as_str())) {
        Ok(v) => v,
        Err(_) => -1,
    };
    t.check(
        test_number,
        big == 3_000_000_000i64,
        "3,000,000 M's = 3000000000 (the total does not overflow an int)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
