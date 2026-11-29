// This problem was asked by Twitter.
//
// Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
//
// For example, given the string tweet, return tteew. eettw would also be acceptable
//
// This problem was asked by Twitter.
//
// Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
//
// For example, given the string tweet, return tteew. eettw would also be acceptable

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Count the characters (Unicode code points), then write each character repeated by its count, most frequent
/// first. Equal counts are ordered by first appearance in the input (the prompt allows any order), which makes
/// the output deterministic: "tweet" -> "tteew" (t and e both occur twice, t came first). All copies of a
/// character stay together, as in the prompt's examples.
///
/// Time Complexity: O(n + k log k) for k distinct characters
/// Space Complexity: O(n)
pub fn sort_by_frequency(s: &str) -> String {
    let mut ordered: Vec<(char, usize)> = count_code_points(s); // first-appearance order
    // Vec::sort_by is stable: ties keep first-appearance order
    ordered.sort_by(|a, b| b.1.cmp(&a.1));
    let mut sb = String::new();
    for pair in ordered.iter() {
        for _ in 0..pair.1 {
            sb.push(pair.0);
        }
    }
    sb
}

/// Counts per character, in order of first appearance (the Java LinkedHashMap).
fn count_code_points(s: &str) -> Vec<(char, usize)> {
    let mut pairs: Vec<(char, usize)> = Vec::new();
    let mut position: HashMap<char, usize> = HashMap::new();
    for c in s.chars() {
        let existing: Option<usize> = position.get(&c).copied();
        match existing {
            Some(idx) => {
                pairs[idx].1 += 1;
            }
            None => {
                position.insert(c, pairs.len());
                pairs.push((c, 1));
            }
        }
    }
    pairs
}

/// True if result is a rearrangement of original with each character's copies together and counts never increasing.
pub fn is_valid_frequency_sort(original: &str, result: &str) -> bool {
    let mut a: Vec<char> = original.chars().collect();
    let mut b: Vec<char> = result.chars().collect();
    a.sort();
    b.sort();
    if a != b {
        return false;
    }
    let pairs: Vec<(char, usize)> = count_code_points(original);
    let mut counts: HashMap<char, usize> = HashMap::new();
    for p in pairs.iter() {
        counts.insert(p.0, p.1);
    }
    let mut groups: Vec<char> = Vec::new();
    for cp in result.chars() {
        let same_as_last = match groups.last() {
            Some(last) => *last == cp,
            None => false,
        };
        if !same_as_last {
            groups.push(cp);
        }
    }
    if groups.len() != counts.len() {
        return false;
    }
    for i in 0..groups.len() {
        if i + 1 < groups.len() {
            let first: usize = counts[&groups[i]];
            let second: usize = counts[&groups[i + 1]];
            if first < second {
                return false;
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

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result = sort_by_frequency("tweet");
    t.check(
        1,
        result == "tteew",
        &format!("prompt example: tweet -> tteew | Got: {}", result),
    );

    t.check(
        2,
        is_valid_frequency_sort("tweet", "tteew")
            && is_valid_frequency_sort("tweet", "eettw")
            && !is_valid_frequency_sort("tweet", "tewet")
            && !is_valid_frequency_sort("tweet", "wtteee"),
        "sanity check of the validator (the prompt's two answers are valid; split groups and wrong letters are not)",
    );

    let cases: Vec<(&str, &str)> = vec![
        ("", ""),
        ("a", "a"),
        ("aab", "aab"),
        ("baa", "aab"),
        ("abc", "abc"),
        ("cccaaa", "cccaaa"),
        ("Aabb", "bbAa"),
        ("112233", "112233"),
        ("mississippi", "iiiissssppm"),
    ];
    let mut test_number: u32 = 2;
    for c in cases.iter() {
        test_number += 1;
        result = sort_by_frequency(c.0);
        t.check(
            test_number,
            result == c.1 && is_valid_frequency_sort(c.0, &result),
            &format!("'{}' | Expected: '{}', Got: '{}'", c.0, c.1, result),
        );
    }

    test_number += 1;
    let mut rng = Rng::new(189);
    let alphabet: Vec<char> = "abcdeAB 1".chars().collect();
    let mut bad: Vec<String> = Vec::new();
    for round in 0..2000 {
        let mut sb = String::new();
        let length = rng.next_int(31);
        for _ in 0..length {
            let idx = rng.next_int(alphabet.len());
            sb.push(alphabet[idx]);
        }
        let text = sb;
        if !is_valid_frequency_sort(&text, &sort_by_frequency(&text)) {
            bad.push(text);
        }
    }
    let shown = std::cmp::min(2, bad.len());
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "2000 seeded random strings give a valid frequency ordering | Bad: {:?}",
            &bad[..shown]
        ),
    );

    test_number += 1;
    let mut big_builder = String::new();
    for rep in 0..400 {
        for i in 0..26usize {
            let letter: char = (b'a' + i as u8) as char;
            for _ in 0..(i + 1) {
                big_builder.push(letter);
            }
        }
    }
    let text = big_builder;
    result = sort_by_frequency(&text);
    t.check(
        test_number,
        is_valid_frequency_sort(&text, &result) && result.chars().next() == Some('z'),
        &format!("{} characters in O(n + k log k)", text.chars().count()),
    );

    test_number += 1;
    let emoji = "a\u{1F600}\u{1F600}b";
    let sorted = sort_by_frequency(emoji);
    t.check(
        test_number,
        sorted == "\u{1F600}\u{1F600}ab" && is_valid_frequency_sort(emoji, &sorted),
        "characters outside the BMP (surrogate pairs) are kept whole",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
