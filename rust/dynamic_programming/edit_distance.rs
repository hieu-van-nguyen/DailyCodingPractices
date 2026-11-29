// This problem was asked by Google.
//
// The edit distance between two strings refers to the minimum number of
// character insertions, deletions, and substitutions required to change one
// string to the other. For example, the edit distance between "kitten" and
// "sitting" is three: substitute the "k" for "s", substitute the "e" for
// "i", and append a "g".
//
// Given two strings, compute the edit distance between them.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::min;

/// Bottom-up DP where dp[i][j] is the edit distance between a[:i] and b[:j]. Matching characters cost nothing
/// (diagonal carry-over); otherwise the cheapest of substitute/delete/insert plus one. Only two rows are kept
/// at a time since each row only depends on the row above it. Strings are compared char by char (Unicode
/// scalar values here; the Java compared UTF-16 code units).
///
/// Time Complexity: O(len(a) * len(b))
/// Space Complexity: O(len(b))
pub fn edit_distance(a: &str, b: &str) -> i32 {
    if a == b {
        return 0;
    }

    let a_chars: Vec<char> = a.chars().collect();
    let b_chars: Vec<char> = b.chars().collect();

    let mut prev: Vec<i32> = vec![0; b_chars.len() + 1];
    for j in 0..=b_chars.len() {
        prev[j] = j as i32;
    }

    for i in 1..=a_chars.len() {
        let mut curr: Vec<i32> = vec![0; b_chars.len() + 1];
        curr[0] = i as i32;
        for j in 1..=b_chars.len() {
            if a_chars[i - 1] == b_chars[j - 1] {
                curr[j] = prev[j - 1];
            } else {
                curr[j] = 1 + min(prev[j - 1], min(prev[j], curr[j - 1]));
            }
        }
        prev = curr;
    }

    prev[b_chars.len()]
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

    let pairs: Vec<(&str, &str)> = vec![
        ("kitten", "sitting"),
        ("", ""),
        ("", "abc"),
        ("abc", ""),
        ("abc", "abc"),
        ("horse", "ros"),
        ("intention", "execution"),
    ];
    let expected: Vec<i32> = vec![3, 0, 3, 3, 0, 3, 5];
    for i in 0..pairs.len() {
        let result: i32 = edit_distance(pairs[i].0, pairs[i].1);
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!(
                "a='{}', b='{}' | Expected: {}, Got: {}",
                pairs[i].0, pairs[i].1, expected[i], result
            ),
        );
    }

    let number: u32 = pairs.len() as u32 + 1;
    t.check(
        number,
        edit_distance("sunday", "saturday") == edit_distance("saturday", "sunday")
            && edit_distance("sunday", "saturday") == 3,
        "the distance is symmetric (sunday <-> saturday = 3)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
