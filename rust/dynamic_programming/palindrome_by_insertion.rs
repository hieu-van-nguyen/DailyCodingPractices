// This problem was asked by Quora.
//
// Given a string, find the palindrome that can be made by inserting the
// fewest number of characters as possible anywhere in the word. If there is
// more than one palindrome of minimum length that can be made, return the
// lexicographically earliest one (the first one alphabetically).
//
// For example, given the string "race", you should return "ecarace", since
// we can add three letters to it (which is the smallest amount to make a
// palindrome). There are seven other palindromes that can be made from
// "race" by adding three letters, but "ecarace" comes first alphabetically.
//
// As another example, given the string "google", you should return
// "elgoogle".

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Recursive, memoized construction over the range [i, j] of the
/// original string. When s[i] == s[j], they can anchor the outer pair of
/// the palindrome directly, so recurse on the inner range. Otherwise one
/// character must be inserted: either mirror s[i] onto the far end
/// (solve the rest as s[i+1..j], then wrap in s[i] on both sides) or
/// mirror s[j] onto the near end (solve s[i..j-1], wrap in s[j]). Both
/// candidates keep every original character in its original order --
/// only a single new character is added at this level. Whichever
/// candidate is shorter wins; ties are broken lexicographically.
///
/// Time Complexity: O(n^2) states, each doing O(n) string concatenation
/// -> O(n^3) worst case.
/// Space Complexity: O(n^2) for the memo (plus O(n) strings per entry).
pub fn shortest_palindrome(s: &str) -> String {
    let chars: Vec<char> = s.chars().collect();
    if chars.is_empty() {
        return String::new();
    }
    let mut memo: HashMap<u64, Vec<char>> = HashMap::new();
    let result: Vec<char> = build(&chars, 0, chars.len() - 1, &mut memo);
    result.into_iter().collect()
}

fn wrap(c: char, inner: &Vec<char>) -> Vec<char> {
    let mut out: Vec<char> = Vec::with_capacity(inner.len() + 2);
    out.push(c);
    out.extend(inner.iter().cloned());
    out.push(c);
    out
}

fn build(s: &Vec<char>, i: usize, j: usize, memo: &mut HashMap<u64, Vec<char>>) -> Vec<char> {
    if i > j {
        return Vec::new();
    }
    if i == j {
        return vec![s[i]];
    }
    let key: u64 = (i as u64) * (s.len() as u64) + (j as u64);
    if let Some(cached) = memo.get(&key) {
        return cached.clone();
    }

    let result: Vec<char>;
    if s[i] == s[j] {
        let inner: Vec<char> = build(s, i + 1, j - 1, memo);
        result = wrap(s[i], &inner);
    } else {
        let after_inner: Vec<char> = build(s, i + 1, j, memo);
        let insert_after: Vec<char> = wrap(s[i], &after_inner);
        let before_inner: Vec<char> = build(s, i, j - 1, memo);
        let insert_before: Vec<char> = wrap(s[j], &before_inner);
        if insert_after.len() < insert_before.len() {
            result = insert_after;
        } else if insert_before.len() < insert_after.len() {
            result = insert_before;
        } else if insert_after <= insert_before {
            result = insert_after;
        } else {
            result = insert_before;
        }
    }

    memo.insert(key, result.clone());
    result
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

    let test_cases: Vec<(&str, &str)> = vec![
        ("race", "ecarace"),
        ("google", "elgoogle"),
        ("", ""),
        ("a", "a"),
        ("aa", "aa"),
        ("ab", "aba"),
    ];

    for i in 0..test_cases.len() {
        let result: String = shortest_palindrome(test_cases[i].0);
        t.check(
            (i + 1) as u32,
            result == test_cases[i].1,
            &format!(
                "Input: '{}' | Expected: '{}', Got: '{}'",
                test_cases[i].0, test_cases[i].1, result
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
