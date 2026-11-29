// This problem was asked by Dropbox.
//
// Spreadsheets often use this alphabetical encoding for its columns: "A",
// "B", "C", ..., "AA", "AB", ..., "ZZ", "AAA", "AAB", ....
//
// Given a column number, return its alphabetical column id. For example,
// given 1, return "A". Given 27, return "AA"

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Bijective base 26: the digits are A..Z standing for 1..26, and there is no zero digit, which is why "Z" is
/// followed by "AA" rather than "BA". Peel off the last letter with (number - 1) % 26 and continue with
/// (number - 1) / 26; subtracting 1 first is what shifts the digit range from 1..26 to 0..25.
///
/// Returns `Err` for numbers below 1. Takes an i64 (any value up to i64::MAX works).
///
/// Time Complexity: O(log26 number)
/// Space Complexity: O(log26 number)
pub fn column_id(number: i64) -> Result<String, String> {
    if number < 1 {
        return Err("column numbers start at 1".to_string());
    }

    let mut number = number;
    let mut letters: Vec<char> = Vec::new();
    while number > 0 {
        let remainder = (number - 1) % 26;
        number = (number - 1) / 26;
        letters.push((b'A' + remainder as u8) as char);
    }
    letters.reverse();
    Ok(letters.into_iter().collect())
}

/// The inverse: "AA" -> 27. Used to verify the round trip. Anything other than a non-empty run of letters
/// A-Z is an `Err`; a column id too large for an i64 is also an `Err` (Java: ArithmeticException).
pub fn column_number(column: &str) -> Result<i64, String> {
    if column.is_empty() {
        return Err("column id must be upper-case letters".to_string());
    }
    let mut number: i64 = 0;
    for letter in column.chars() {
        if letter < 'A' || letter > 'Z' {
            return Err("column id must be upper-case letters".to_string());
        }
        let digit: i64 = (letter as i64) - ('A' as i64) + 1;
        let times = match number.checked_mul(26) {
            Some(v) => v,
            None => return Err("integer overflow".to_string()),
        };
        number = match times.checked_add(digit) {
            Some(v) => v,
            None => return Err("integer overflow".to_string()),
        };
    }
    Ok(number)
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

fn id_or_err(n: i64) -> String {
    match column_id(n) {
        Ok(s) => s,
        Err(e) => format!("ERR({})", e),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    // 16384: the last column of a modern spreadsheet
    let numbers: Vec<i64> = vec![1, 2, 26, 27, 28, 52, 53, 702, 703, 704, 16384];
    let expecteds: Vec<&str> = vec!["A", "B", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA", "AAB", "XFD"];

    let mut test_number: u32 = 0;
    for i in 0..numbers.len() {
        test_number += 1;
        let result = id_or_err(numbers[i]);
        t.check(
            test_number,
            result == expecteds[i],
            &format!("{} | Expected: {}, Got: {}", numbers[i], expecteds[i], result),
        );
    }

    test_number += 1;
    let mut bad: Vec<i64> = Vec::new();
    for n in 1..20000i64 {
        let id = id_or_err(n);
        if column_number(&id) != Ok(n) {
            bad.push(n);
        }
    }
    let shown = if bad.len() > 3 { &bad[..3] } else { &bad[..] };
    t.check(
        test_number,
        bad.is_empty(),
        &format!("round trip through columnNumber for 1..19999 | Bad: {:?}", shown),
    );

    test_number += 1;
    let mut ids: Vec<String> = Vec::new();
    for n in 1..1000i64 {
        ids.push(id_or_err(n));
    }
    let unique: HashSet<String> = ids.iter().cloned().collect();
    let mut ok = unique.len() == ids.len();
    let mut i = 0;
    while i + 1 < ids.len() && ok {
        let a = ids[i].as_str();
        let b = ids[i + 1].as_str();
        // shorter first, then alphabetical
        ok = a.len() < b.len() || (a.len() == b.len() && a < b);
        i += 1;
    }
    t.check(test_number, ok, "ids are unique and ordered by (length, alphabetical)");

    for number in [0i64, -3i64].iter() {
        test_number += 1;
        let rejected = column_id(*number).is_err();
        t.check(test_number, rejected, &format!("{} is rejected (Err)", number));
    }

    test_number += 1;
    let huge = id_or_err(i64::MAX);
    t.check(
        test_number,
        column_number(&huge) == Ok(i64::MAX),
        &format!("i64::MAX round-trips ({})", huge),
    );

    test_number += 1;
    let rejected = column_number("aa").is_err();
    t.check(test_number, rejected, "columnNumber rejects lower-case input");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
