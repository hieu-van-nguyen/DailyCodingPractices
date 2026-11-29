// This problem was asked by Amazon.
//
// Given a string, find the length of the smallest window that contains every
// distinct character. Characters may appear more than once in the window.
//
// For example, given "jiujitsu", you should return 5, corresponding to the
// final five letters.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet};

/// A window's length together with its text (the Python version returns the tuple (length, window)).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Window {
    pub length: usize,
    pub text: String,
}

fn window_of(length: usize, text: &str) -> Window {
    Window { length: length, text: text.to_string() }
}

/// Variable-size sliding window. Let D be the number of distinct characters in the whole string. Grow the
/// window on the right, counting how many distinct characters it currently contains; whenever it holds all D,
/// record its size and then shrink it from the left as far as it still holds all D (dropping a character that
/// occurs more than once in the window keeps it valid; dropping the last copy of one breaks it, which ends the
/// shrinking). Every character is added once and removed at most once.
///
/// Returns the shortest window, the leftmost one if several tie (for the prompt's "jiujitsu" that is
/// "ujits"; the final five letters "jitsu" are an equally short window); an empty string gives (0, "").
/// Characters are Rust `char`s (Unicode scalar values).
///
/// Time Complexity: O(n)
/// Space Complexity: O(D)
pub fn smallest_window(text: &str) -> Window {
    let tv: Vec<char> = text.chars().collect();
    let mut all: HashSet<char> = HashSet::new();
    for c in tv.iter() {
        all.insert(*c);
    }
    let distinct: usize = all.len();
    let mut counts: HashMap<char, usize> = HashMap::new();
    let mut held: usize = 0;
    let mut best_length: usize = usize::MAX;
    let mut best_start: usize = 0;
    let mut left: usize = 0;
    for right in 0..tv.len() {
        let c: char = tv[right];
        let count = counts.entry(c).or_insert(0);
        *count += 1;
        if *count == 1 {
            held += 1;
        }
        while held == distinct {
            if right - left + 1 < best_length {
                best_length = right - left + 1;
                best_start = left;
            }
            let leaving: char = tv[left];
            let remaining = counts.entry(leaving).or_insert(0);
            *remaining -= 1;
            if *remaining == 0 {
                held -= 1;
            }
            left += 1;
        }
    }
    if tv.is_empty() {
        return window_of(0, "");
    }
    let piece: String = tv[best_start..best_start + best_length].iter().collect();
    Window { length: best_length, text: piece }
}

/// The number the prompt asks for.
///
/// Time Complexity: O(n)
/// Space Complexity: O(D)
pub fn smallest_window_length(text: &str) -> usize {
    smallest_window(text).length
}

/// Independent oracle: examine every substring from shortest to longest and take the first that has every
/// distinct character.
pub fn smallest_window_by_brute_force(text: &str) -> Window {
    let tv: Vec<char> = text.chars().collect();
    let mut distinct: HashSet<char> = HashSet::new();
    for c in tv.iter() {
        distinct.insert(*c);
    }
    for length in 1..=tv.len() {
        for start in 0..(tv.len() - length + 1) {
            let mut inside: HashSet<char> = HashSet::new();
            for i in start..(start + length) {
                inside.insert(tv[i]);
            }
            if inside == distinct {
                let piece: String = tv[start..start + length].iter().collect();
                return Window { length: length, text: piece };
            }
        }
    }
    window_of(0, "")
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u64) -> u64 {
        self.next_u64() % bound
    }
}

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

    let result: Window = smallest_window("jiujitsu");
    let jiujitsu_set: HashSet<char> = "jitsu".chars().collect();
    let ok: bool = result == window_of(5, "ujits") && jiujitsu_set.len() == 5 && "jitsu".len() == result.length;
    t.check(
        1,
        ok,
        &format!(
            "prompt example: length 5. The prompt's window (the final five letters, 'jitsu') is one of two shortest; the leftmost, 'ujits', is returned | Got: {:?}",
            result
        ),
    );

    let texts: Vec<&str> = vec![
        "", "a", "aaaa", "abc", "abcabc", "aabcbcdbca", "abbbbbbbc", "aaabbbaaa", "xyyzyzyx", "aabbaabb",
    ];
    let expecteds: Vec<Window> = vec![
        window_of(0, ""),
        window_of(1, "a"),
        window_of(1, "a"),
        window_of(3, "abc"),
        window_of(3, "abc"),
        window_of(4, "dbca"),
        window_of(9, "abbbbbbbc"),
        window_of(2, "ab"),
        window_of(3, "zyx"),
        window_of(2, "ab"),
    ];
    let mut number: u32 = 1;
    for i in 0..texts.len() {
        number += 1;
        let got: Window = smallest_window(texts[i]);
        let oracle: Window = smallest_window_by_brute_force(texts[i]);
        t.check(
            number,
            got.length == oracle.length && got == expecteds[i],
            &format!(
                "\"{}\" | Expected: {:?}, Got: {:?}, brute force: {:?}",
                texts[i], expecteds[i], got, oracle
            ),
        );
    }

    number += 1;
    t.check(
        number,
        smallest_window_length("jiujitsu") == 5,
        "the length helper returns just the number",
    );

    number += 1;
    let mut rng = Rng::new(132);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..1500 {
        let alphabet: u64 = 1 + rng.next_int(5);
        let mut text = String::new();
        let length: u64 = rng.next_int(15);
        for _i in 0..length {
            text.push((b'a' + rng.next_int(alphabet) as u8) as char);
        }
        if smallest_window(&text) != smallest_window_by_brute_force(&text) {
            bad.push(text.clone());
        }
    }
    let shown: Vec<String> = bad.iter().take(3).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "1500 seeded random strings match trying every substring (length and leftmost window) | Bad: {:?}",
            shown
        ),
    );

    number += 1;
    let big: String = format!("{}c{}", "ab".repeat(100_000), "ba".repeat(100_000));
    t.check(
        number,
        smallest_window(&big).length == 3,
        "a 400001-character string is handled in linear time",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
