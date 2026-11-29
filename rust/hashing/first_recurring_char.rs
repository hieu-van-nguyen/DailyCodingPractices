// This problem was asked by Google.
//
// Given a string, return the first recurring character in it, or None if
// there is no recurring character.
//
// For example, given the string "acbbac", return "b". Given the string
// "abcdef", return None

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// "First recurring" means the character whose second occurrence comes earliest in the string, so
/// "acbbac" gives "b" (its repeat at index 3 comes before the repeats of 'a' and 'c' at indices 4 and 5), even
/// though 'a' appeared first overall. Scan left to right with a set of characters seen so far and return the
/// first one already in it.
///
/// Characters are Unicode code points (Rust `char`), so an emoji counts as one character. The result is
/// a one-character string, or None if there is no recurring character.
///
/// Time Complexity: O(n)
/// Space Complexity: O(k), where k is the number of distinct characters
pub fn first_recurring_char(s: &str) -> Option<String> {
    let mut seen: HashSet<char> = HashSet::new();
    for c in s.chars() {
        if !seen.insert(c) {
            return Some(c.to_string());
        }
    }
    None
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

    let test_cases: Vec<(&str, Option<&str>)> = vec![
        ("acbbac", Some("b")),
        ("abcdef", None),
        ("", None),
        ("a", None),
        ("aa", Some("a")),
        ("abcba", Some("b")), // 'b' repeats (idx 3) before 'a' does (idx 4)
        ("abab", Some("a")),  // 'a' repeats at idx 2, 'b' at idx 3
        ("Aa", None),         // case-sensitive
        ("1231", Some("1")),
        ("  ", Some(" ")), // whitespace counts as a character
        // two different emoji share a high surrogate in UTF-16: no repeat
        ("\u{1F600}\u{1F601}", None),
        // the same emoji twice
        ("\u{1F600}x\u{1F600}", Some("\u{1F600}")),
    ];

    for i in 0..test_cases.len() {
        let s: &str = test_cases[i].0;
        let expected: Option<&str> = test_cases[i].1;
        let result: Option<String> = first_recurring_char(s);
        let ok = result.as_deref() == expected;
        t.check(
            (i + 1) as u32,
            ok,
            &format!("s=\"{}\" | Expected: {:?}, Got: {:?}", s, expected, result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
