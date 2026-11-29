// This problem was asked by Yelp.
//
// Given a mapping of digits to letters (as in a phone number), and a digit
// string, return all possible letters the number could represent. You can
// assume each valid number in the mapping is a single digit.
//
// For example if {"2": ["a", "b", "c"], "3": ["d", "e", "f"], ...} then
// "23" should return ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"].
//
// (Normalized the prompt's mapping to all-string keys -- the original text
// mixed a string key "2" with an int key 3.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// The standard phone keypad mapping (digit string -> letters).
pub fn default_mapping() -> HashMap<String, Vec<String>> {
    let entries: [(&str, &str); 8] = [
        ("2", "abc"),
        ("3", "def"),
        ("4", "ghi"),
        ("5", "jkl"),
        ("6", "mno"),
        ("7", "pqrs"),
        ("8", "tuv"),
        ("9", "wxyz"),
    ];
    let mut map: HashMap<String, Vec<String>> = HashMap::new();
    for i in 0..entries.len() {
        let mut letters: Vec<String> = Vec::new();
        for ch in entries[i].1.chars() {
            letters.push(ch.to_string());
        }
        map.insert(entries[i].0.to_string(), letters);
    }
    map
}

/// Same as `letter_combinations_with` using `default_mapping()`.
pub fn letter_combinations(digits: &str) -> Vec<String> {
    letter_combinations_with(digits, None)
}

/// Backtracking: build up one combination at a time, choosing each possible letter for the current digit
/// before recursing into the rest of the digit string. The order digits/letters are explored in directly
/// produces the combinations in lexicographic order. A `None` mapping means `default_mapping()`;
/// an empty digit string returns an empty list; a digit missing from the mapping has no letters, so the
/// result is empty.
///
/// Time Complexity: O(4^n), where n is the number of digits (4 is the max letters mapped to any one digit)
/// Space Complexity: O(n) recursion depth, plus O(4^n) for the output
pub fn letter_combinations_with(digits: &str, mapping: Option<&HashMap<String, Vec<String>>>) -> Vec<String> {
    let default_map: HashMap<String, Vec<String>> = default_mapping();
    let map: &HashMap<String, Vec<String>> = match mapping {
        Some(m) => m,
        None => &default_map,
    };
    let mut result: Vec<String> = Vec::new();
    if digits.is_empty() {
        return result;
    }
    let chars: Vec<char> = digits.chars().collect();
    let mut current: String = String::new();
    backtrack(&chars, 0, &mut current, map, &mut result);
    result
}

fn backtrack(
    digits: &Vec<char>,
    index: usize,
    current: &mut String,
    mapping: &HashMap<String, Vec<String>>,
    result: &mut Vec<String>,
) {
    if index == digits.len() {
        result.push(current.clone());
        return;
    }
    let key: String = digits[index].to_string();
    if let Some(letters) = mapping.get(&key) {
        for letter in letters.iter() {
            let length: usize = current.len();
            current.push_str(letter);
            backtrack(digits, index + 1, current, mapping, result);
            current.truncate(length);
        }
    }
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
    let inputs: Vec<&str> = vec!["23", "", "2", "7"];
    let expected: Vec<Vec<&str>> = vec![
        vec!["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"],
        vec![],
        vec!["a", "b", "c"],
        vec!["p", "q", "r", "s"],
    ];
    for i in 0..inputs.len() {
        let result: Vec<String> = letter_combinations(inputs[i]);
        let exp: Vec<String> = expected[i].iter().map(|s| s.to_string()).collect();
        t.check(
            (i + 1) as u32,
            result == exp,
            &format!("digits='{}' | Expected: {:?}, Got: {:?}", inputs[i], exp, result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
