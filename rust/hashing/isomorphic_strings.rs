// This problem was asked by Bloomberg.
//
// Determine whether there exists a one-to-one character mapping from one
// string s1 to another s2.
//
// For example, given s1 = abc and s2 = bcd, return true since we can map a
// to b, b to c, and c to d.
//
// Given s1 = foo and s2 = bar, return false since the o cannot map to two
// characters

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Walk both strings together, recording the forward mapping (s1 char to s2 char) and the reverse mapping
/// (s2 char to s1 char). Both must stay consistent: a character may never map to two different characters
/// (foo to bar fails on the second 'o'), and two different characters may never map to the same one (ab to cc
/// fails, since "one-to-one" also forbids merging). Strings of different lengths can't be mapped position by
/// position. Characters are Unicode code points.
///
/// Time Complexity: O(n)
/// Space Complexity: O(k), k = distinct characters
pub fn has_one_to_one_mapping(s1: &str, s2: &str) -> bool {
    let a: Vec<char> = s1.chars().collect();
    let b: Vec<char> = s2.chars().collect();
    if a.len() != b.len() {
        return false;
    }

    let mut forward: HashMap<char, char> = HashMap::new();
    let mut backward: HashMap<char, char> = HashMap::new();
    for i in 0..a.len() {
        let mapped: Option<char> = forward.get(&a[i]).copied();
        match mapped {
            Some(m) => {
                if m != b[i] {
                    return false;
                }
            }
            None => {
                forward.insert(a[i], b[i]);
            }
        }
        let source: Option<char> = backward.get(&b[i]).copied();
        match source {
            Some(src) => {
                if src != a[i] {
                    return false;
                }
            }
            None => {
                backward.insert(b[i], a[i]);
            }
        }
    }
    true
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

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
    }
}

/// Independent oracle: both strings follow the same first-occurrence pattern.
fn pattern(s: &str) -> String {
    let mut first_seen: HashMap<char, usize> = HashMap::new();
    let mut sb = String::new();
    for c in s.chars() {
        let next_id: usize = first_seen.len();
        let id: usize = *first_seen.entry(c).or_insert(next_id);
        sb.push_str(&id.to_string());
        sb.push(',');
    }
    sb
}

fn main() {
    let mut t = Tester { failures: 0 };

    let test_cases: Vec<(&str, &str, bool)> = vec![
        ("abc", "bcd", true),
        ("foo", "bar", false), // 'o' would map to both 'a' and 'r'
        ("egg", "add", true),
        ("ab", "cc", false), // two characters can't map to one
        ("aa", "bb", true),
        ("", "", true),
        ("abc", "ab", false), // lengths differ
        ("a", "a", true),     // identity mapping
        ("paper", "title", true),
        ("badc", "baba", false),
        ("ab", "ba", true), // a swap is still one-to-one
    ];

    let mut number: u32 = 0;
    for i in 0..test_cases.len() {
        number += 1;
        let s1: &str = test_cases[i].0;
        let s2: &str = test_cases[i].1;
        let expected: bool = test_cases[i].2;
        let result: bool = has_one_to_one_mapping(s1, s2);
        t.check(
            number,
            result == expected,
            &format!("s1=\"{}\", s2=\"{}\" | Expected: {}, Got: {}", s1, s2, expected, result),
        );
    }

    // Extra checks: supplementary characters count as one character, and random strings agree with
    // the first-occurrence-pattern oracle.
    number += 1;
    let smile_a = "\u{1F600}";
    let smile_b = "\u{1F601}";
    let ab = format!("{}{}", smile_a, smile_b);
    let aa = format!("{}{}", smile_a, smile_a);
    t.check(
        number,
        has_one_to_one_mapping(&ab, "ab")
            && !has_one_to_one_mapping(&ab, "aa")
            && !has_one_to_one_mapping(&aa, "ab")
            && !has_one_to_one_mapping(smile_a, "ab"),
        "emoji count as single characters (they share a high surrogate)",
    );

    number += 1;
    let mut rng = Rng(58);
    let mut bad: u32 = 0;
    let mut trues: u32 = 0;
    for _round in 0..3000 {
        let length: u32 = rng.next_int(7);
        let mut x = String::new();
        let mut y = String::new();
        for _i in 0..length {
            x.push((b'a' + rng.next_int(3) as u8) as char);
            y.push((b'p' + rng.next_int(3) as u8) as char);
        }
        let oracle: bool = pattern(&x) == pattern(&y);
        if oracle {
            trues += 1;
        }
        if has_one_to_one_mapping(&x, &y) != oracle {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0 && trues > 100,
        &format!(
            "3000 seeded random string pairs agree with the first-occurrence-pattern oracle ({} isomorphic) | Mismatches: {}",
            trues, bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
