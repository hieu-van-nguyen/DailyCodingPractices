// This problem was asked by Amazon.
//
// Given a string s and an integer k, break up the string into multiple
// lines such that each line has a length of k or less. You must break it
// up so that words don't break across lines. Each line has to have the
// maximum possible amount of words. If there's no way to break the text
// up, then return None.
//
// You can assume that there are no spaces at the ends of the string and
// that there is exactly one space between each word.
//
// For example, given the string "the quick brown fox jumps over the lazy
// dog" and k = 10, you should return: ["the quick", "brown fox", "jumps
// over", "the lazy", "dog"]. No string in the list has a length of more
// than 10.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Not the same problem as `text_justification` -- there is no space padding here, lines are just the
/// greedy maximal run of words that fits within k characters (plus the single separating spaces).
///
/// Greedy: walk the words left to right, packing as many as possible onto the current line (1 space
/// between consecutive words) before it would exceed k, then start a new line. If any single word is longer
/// than k, it can never fit on a line by itself, so return None.
///
/// Time Complexity: O(n), where n is the length of s
/// Space Complexity: O(n) for the output lines
pub fn wrap_lines(s: &str, k: usize) -> Option<Vec<String>> {
    let words: Vec<&str> = s.split(' ').collect();

    for w in words.iter() {
        if w.chars().count() > k {
            return None;
        }
    }

    let mut lines: Vec<String> = Vec::new();
    let mut current_line: Vec<&str> = Vec::new();
    let mut current_length: usize = 0;

    for w in words.iter() {
        let word: &str = *w;
        let word_len: usize = word.chars().count();
        let extra: usize = if current_line.is_empty() { word_len } else { word_len + 1 };
        if current_length + extra > k {
            lines.push(current_line.join(" "));
            current_line = Vec::new();
            current_line.push(word);
            current_length = word_len;
        } else {
            current_line.push(word);
            current_length += extra;
        }
    }

    if !current_line.is_empty() {
        lines.push(current_line.join(" "));
    }

    Some(lines)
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

fn sv(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for item in items.iter() {
        out.push(item.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<&str> = vec!["the quick brown fox jumps over the lazy dog", "a", "a b c", "hello", "one two three"];
    let ks: Vec<usize> = vec![10, 1, 1, 3, 100];
    let expecteds: Vec<Option<Vec<String>>> = vec![
        Some(sv(&["the quick", "brown fox", "jumps over", "the lazy", "dog"])),
        Some(sv(&["a"])),
        Some(sv(&["a", "b", "c"])),
        None, // word longer than k
        Some(sv(&["one two three"])),
    ];

    for i in 0..inputs.len() {
        let result: Option<Vec<String>> = wrap_lines(inputs[i], ks[i]);
        let ok = result == expecteds[i];
        t.check(
            (i + 1) as u32,
            ok,
            &format!("s=\"{}\", k={} | Expected: {:?}, Got: {:?}", inputs[i], ks[i], expecteds[i], result),
        );
    }

    let lines: Vec<String> = wrap_lines("the quick brown fox jumps over the lazy dog", 10).unwrap_or_default();
    let mut all_within_limit = !lines.is_empty();
    for line in lines.iter() {
        all_within_limit = all_within_limit && line.chars().count() <= 10;
    }
    t.check(6, all_within_limit, &format!("All lines <= k=10 chars | Lines: {:?}", lines));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
