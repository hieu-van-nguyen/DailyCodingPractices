// This problem was asked by Microsoft.
//
// Given a string and a pattern, find the starting indices of all
// occurrences of the pattern in the string. For example, given the string
// "abracadabra" and the pattern "abr", you should return [0, 7]
//
// This problem was asked by Dropbox.
//
// Implement an efficient string matching algorithm.
//
// That is, given a string of length N and a pattern of length k, write a
// program that searches for the pattern in the string with less than
// O(N * k) worst-case time complexity.
//
// If the pattern is found, return the start index of its location. If not,
// return False.
//
// (The second prompt is the same KMP search, stopping at the first match:
// `find_first_occurrence`. In Rust "False" is expressed as `None`.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::time::Instant;

/// fail[i] = length of the longest proper prefix of pattern[0..=i] that is also its suffix.
fn failure_table(pattern: &[char]) -> Vec<usize> {
    let mut fail: Vec<usize> = vec![0; pattern.len()];
    let mut k: usize = 0;
    for i in 1..pattern.len() {
        while k > 0 && pattern[i] != pattern[k] {
            k = fail[k - 1];
        }
        if pattern[i] == pattern[k] {
            k += 1;
        }
        fail[i] = k;
    }
    fail
}

/// Knuth-Morris-Pratt. First build `fail`, where fail[i] is the length of the longest proper prefix of
/// pattern[0..=i] that is also its suffix. While scanning the text, a mismatch falls back to fail[matched - 1]
/// instead of restarting, so no text character is examined twice. After a full match, fall back the same way
/// so overlapping occurrences are found too ("aa" occurs three times in "aaaa").
///
/// Returns the start indices in increasing order. An empty pattern is rejected with
/// `Err` because it matches at every position and the intended answer is unclear.
///
/// Time Complexity: O(n + m)
/// Space Complexity: O(m)
pub fn find_all_occurrences(text: &str, pattern: &str) -> Result<Vec<usize>, String> {
    if pattern.is_empty() {
        return Err("pattern must not be empty".to_string());
    }
    let t: Vec<char> = text.chars().collect();
    let p: Vec<char> = pattern.chars().collect();
    let fail = failure_table(&p);
    let mut matches: Vec<usize> = Vec::new();
    let mut matched: usize = 0;
    for i in 0..t.len() {
        let c = t[i];
        while matched > 0 && c != p[matched] {
            matched = fail[matched - 1];
        }
        if c == p[matched] {
            matched += 1;
        }
        if matched == p.len() {
            matches.push(i + 1 - p.len());
            matched = fail[matched - 1];
        }
    }
    Ok(matches)
}

/// The same Knuth-Morris-Pratt scan, stopping at the first full match, so the worst case stays O(N + k)
/// (never O(N * k)) and a match near the start returns without reading the rest of the text. Returns the
/// start index of the first occurrence, or `None` when there is none (the Python returns False; an Option
/// keeps index 0 distinct from "not found"). An empty pattern returns `Err`, as in `find_all_occurrences`.
///
/// Time Complexity: O(N + k)
/// Space Complexity: O(k)
pub fn find_first_occurrence(text: &str, pattern: &str) -> Result<Option<usize>, String> {
    if pattern.is_empty() {
        return Err("pattern must not be empty".to_string());
    }
    let t: Vec<char> = text.chars().collect();
    let p: Vec<char> = pattern.chars().collect();
    let fail = failure_table(&p);
    let mut matched: usize = 0;
    for i in 0..t.len() {
        let c = t[i];
        while matched > 0 && c != p[matched] {
            matched = fail[matched - 1];
        }
        if c == p[matched] {
            matched += 1;
        }
        if matched == p.len() {
            return Ok(Some(i + 1 - p.len()));
        }
    }
    Ok(None)
}

/// Independent oracle: compare the pattern at every start position.
pub fn find_all_occurrences_brute_force(text: &str, pattern: &str) -> Vec<usize> {
    let t: Vec<char> = text.chars().collect();
    let p: Vec<char> = pattern.chars().collect();
    let mut result: Vec<usize> = Vec::new();
    if p.len() > t.len() {
        return result;
    }
    for i in 0..=(t.len() - p.len()) {
        if t[i..i + p.len()] == p[..] {
            result.push(i);
        }
    }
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

/// Small splitmix64 generator (std has no random numbers).
struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

fn random_string(rng: &mut Rng, length: usize) -> String {
    let mut sb = String::new();
    for _ in 0..length {
        if rng.next_int(2) == 0 {
            sb.push('a');
        } else {
            sb.push('b');
        }
    }
    sb
}

fn main() {
    let mut t = Tester { failures: 0 };

    let cases: Vec<(&str, &str)> = vec![
        ("abracadabra", "abr"),
        ("abracadabra", "a"),
        ("aaaa", "aa"),
        ("abcdef", "xyz"),
        ("abc", "abc"),
        ("abc", "abcd"),
        ("", "a"),
        ("ababababab", "abab"),
        ("aabaaabaaac", "aabaaac"),
        ("mississippi", "issi"),
    ];
    let expecteds: Vec<Vec<usize>> = vec![
        vec![0, 7],
        vec![0, 3, 5, 7, 10],
        vec![0, 1, 2], // overlapping matches
        vec![],
        vec![0],
        vec![], // pattern longer than text
        vec![],
        vec![0, 2, 4, 6],
        vec![4], // forces KMP fallbacks
        vec![1, 4],
    ];
    let mut number: u32 = 0;
    for i in 0..cases.len() {
        number += 1;
        let result: Vec<usize> = find_all_occurrences(cases[i].0, cases[i].1).unwrap();
        t.check(
            number,
            result == expecteds[i],
            &format!(
                "text='{}', pattern='{}' | Expected: {:?}, Got: {:?}",
                cases[i].0, cases[i].1, expecteds[i], result
            ),
        );
    }

    number += 1;
    let threw = find_all_occurrences("abc", "").is_err();
    t.check(number, threw, "empty pattern returns an error (IllegalArgumentException in Java)");

    number += 1;
    let mut rng = Rng::new(36);
    let mut bad: u32 = 0;
    for round in 0..600 {
        let tl = rng.next_int(17);
        let text = random_string(&mut rng, tl);
        let pl = 1 + rng.next_int(5);
        let pattern = random_string(&mut rng, pl);
        if find_all_occurrences(&text, &pattern).unwrap() != find_all_occurrences_brute_force(&text, &pattern) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("600 seeded random cases match the brute-force scan | Bad: {}", bad),
    );

    let first_cases: Vec<(&str, &str, Option<usize>)> = vec![
        ("abracadabra", "cad", Some(4)),
        ("abracadabra", "abr", Some(0)),
        ("abracadabra", "xyz", None),
        ("aaaa", "aa", Some(0)),
        ("mississippi", "issip", Some(4)),
        ("abc", "abcd", None),
        ("", "a", None),
    ];
    for c in first_cases.iter() {
        number += 1;
        let expected: Option<usize> = c.2;
        let result: Option<usize> = find_first_occurrence(c.0, c.1).unwrap();
        let ok = expected == result;
        t.check(
            number,
            ok,
            &format!(
                "first occurrence of '{}' in '{}' | Expected: {:?}, Got: {:?}",
                c.1, c.0, expected, result
            ),
        );
    }

    number += 1;
    bad = 0;
    for round in 0..600 {
        let tl = rng.next_int(17);
        let text = random_string(&mut rng, tl);
        let pl = 1 + rng.next_int(5);
        let pattern = random_string(&mut rng, pl);
        let expected: Option<usize> = text.find(pattern.as_str());
        let result: Option<usize> = find_first_occurrence(&text, &pattern).unwrap();
        if result != expected {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "600 seeded random cases match str::find, with None (not 0) for no match | Bad: {}",
            bad
        ),
    );

    number += 1;
    // Worst case for a naive scan: "aaaa...ab" against "aaaa...b" re-reads the pattern at every start.
    let text = "a".repeat(200000);
    let pattern = format!("{}b", "a".repeat(1000));
    let started = Instant::now();
    let result: Option<usize> = find_first_occurrence(&text, &pattern).unwrap();
    let elapsed: f64 = started.elapsed().as_secs_f64();
    t.check(
        number,
        result.is_none() && elapsed < 2.0,
        &format!(
            "a naive-scan worst case (200000 x 1001) finishes in linear time | {:.3}s",
            elapsed
        ),
    );

    number += 1;
    let threw = find_first_occurrence("abc", "").is_err();
    t.check(number, threw, "empty pattern returns an error (IllegalArgumentException in Java)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
