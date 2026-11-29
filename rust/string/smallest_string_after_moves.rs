// This problem was asked by Yahoo.
//
// You are given a string of length N and a parameter k. The string can be
// manipulated by taking one of the first k letters and moving it to the end.
//
// Write a program to determine the lexicographically smallest string that can
// be created after an unlimited number of moves.
//
// For example, suppose we are given the string daily and k = 1. The best we
// can create in this case is ailyd

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Two cases.
/// - k = 1: the only move takes the FIRST letter to the end, i.e. a rotation, and repeated moves reach every
///   rotation. So the answer is the smallest rotation. It is found in linear time with the classic
///   two-candidate scan (like comparing two rotation starts i and j and skipping ahead past a common prefix).
/// - k >= 2: any letter among the first two can be sent to the end, which is enough to perform an
///   adjacent swap anywhere (rotate so the pair sits at the front, send them to the end in the order wanted,
///   rotate back), so every permutation is reachable and the answer is just the letters sorted. A larger k only
///   adds moves.
///
/// k larger than the string is treated as the string's length. k < 1 returns `Err` (Java threw
/// IllegalArgumentException). Characters are compared as Unicode code points (Java compared UTF-16 units;
/// the tests are ASCII-only so the results are identical).
///
/// Time Complexity: O(N) for k = 1, O(N log N) for k >= 2
/// Space Complexity: O(N)
pub fn smallest_string(text: &str, k: i32) -> Result<String, String> {
    if k < 1 {
        return Err("k must be at least 1".to_string());
    }
    let chars: Vec<char> = text.chars().collect();
    let n = chars.len();
    if n < 2 {
        return Ok(text.to_string());
    }
    if k >= 2 {
        let mut letters: Vec<char> = chars.clone();
        letters.sort();
        let sorted: String = letters.iter().collect();
        return Ok(sorted);
    }

    let mut i: usize = 0;
    let mut j: usize = 1;
    let mut length: usize = 0; // candidate starts i and j, `length` matched characters so far
    while i < n && j < n && length < n {
        let a = chars[(i + length) % n];
        let b = chars[(j + length) % n];
        if a == b {
            length += 1;
            continue;
        }
        if a > b {
            i += length + 1;
        } else {
            j += length + 1;
        }
        if i == j {
            j += 1;
        }
        length = 0;
    }
    let start = std::cmp::min(i, j);
    let mut out = String::new();
    for c in chars[start..].iter() {
        out.push(*c);
    }
    for c in chars[..start].iter() {
        out.push(*c);
    }
    Ok(out)
}

/// Independent oracle: breadth-first search over every string reachable by the moves.
pub fn smallest_string_by_search(text: &str, k: usize) -> String {
    let start: Vec<char> = text.chars().collect();
    let mut seen: HashSet<Vec<char>> = HashSet::new();
    seen.insert(start.clone());
    let mut frontier: Vec<Vec<char>> = Vec::new();
    frontier.push(start.clone());
    while !frontier.is_empty() {
        let mut next: Vec<Vec<char>> = Vec::new();
        for current in frontier.iter() {
            let limit = std::cmp::min(k, current.len());
            for index in 0..limit {
                let mut moved: Vec<char> = Vec::new();
                moved.extend_from_slice(&current[..index]);
                moved.extend_from_slice(&current[index + 1..]);
                moved.push(current[index]);
                if seen.insert(moved.clone()) {
                    next.push(moved);
                }
            }
        }
        frontier = next;
    }
    let mut best: Vec<char> = start.clone();
    for s in seen.iter() {
        if *s < best {
            best = s.clone();
        }
    }
    best.iter().collect()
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

fn smallest_or_marker(text: &str, k: i32) -> String {
    match smallest_string(text, k) {
        Ok(v) => v,
        Err(e) => format!("<error: {}>", e),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result = smallest_or_marker("daily", 1);
    t.check(
        1,
        result == "ailyd",
        &format!("prompt example: daily, k = 1 | Expected: ailyd, Got: {}", result),
    );

    result = smallest_or_marker("daily", 2);
    t.check(
        2,
        result == "adily",
        &format!("k = 2 allows any order: the letters sorted | Expected: adily, Got: {}", result),
    );

    let texts: Vec<&str> = vec!["", "a", "ba", "cba", "cba", "aaaa", "abab", "baba", "zzza", "dcba"];
    let ks: Vec<i32> = vec![1, 1, 1, 1, 2, 1, 1, 1, 1, 100];
    let expecteds: Vec<&str> = vec!["", "a", "ab", "acb", "abc", "aaaa", "abab", "abab", "azzz", "abcd"];
    let mut test_number: u32 = 2;
    for i in 0..texts.len() {
        test_number += 1;
        result = smallest_or_marker(texts[i], ks[i]);
        let len = texts[i].chars().count();
        let oracle_k: usize = std::cmp::min(ks[i] as usize, std::cmp::max(len, 1));
        let ok = result == expecteds[i] && expecteds[i] == smallest_string_by_search(texts[i], oracle_k);
        t.check(
            test_number,
            ok,
            &format!(
                "'{}', k={} | Expected: '{}', Got: '{}'",
                texts[i], ks[i], expecteds[i], result
            ),
        );
    }

    test_number += 1;
    let rejected: bool = smallest_string("abc", 0).is_err();
    t.check(test_number, rejected, "k < 1 raises IllegalArgumentException");

    test_number += 1;
    let mut rng = Rng::new(154);
    let mut bad: Vec<String> = Vec::new();
    for round in 0..1500 {
        let alphabet = 1 + rng.next_int(3);
        let mut sb = String::new();
        let length = rng.next_int(8);
        for _ in 0..length {
            let offset = rng.next_int(alphabet) as u8;
            sb.push((b'a' + offset) as char);
        }
        let text = sb;
        let k: usize = 1 + rng.next_int(4);
        if smallest_or_marker(&text, k as i32) != smallest_string_by_search(&text, k) {
            bad.push(format!("{}/{}", text, k));
        }
    }
    let shown = std::cmp::min(2, bad.len());
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "1500 seeded random strings and values of k match the exhaustive search over reachable strings | Bad: {:?}",
            &bad[..shown]
        ),
    );

    test_number += 1;
    let mut big = String::new();
    for _ in 0..200_000 {
        let offset = rng.next_int(2) as u8;
        big.push((b'a' + offset) as char);
    }
    let rotation = smallest_or_marker(&big, 1);
    let doubled = format!("{}{}", big, big);
    t.check(
        test_number,
        rotation.len() == big.len() && doubled.contains(rotation.as_str()) && rotation <= big,
        "200000 characters, k = 1, in linear time: a rotation no larger than the original",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
