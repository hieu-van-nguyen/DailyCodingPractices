// This problem was asked by LinkedIn.
//
// Given a set of characters C and an integer k, a De Bruijn sequence is a
// cyclic sequence in which every possible k-length string of characters in C
// occurs exactly once.
//
// For example, suppose C = {0, 1} and k = 3. Then our sequence should
// contain the substrings {'000', '001', '010', '011', '100', '101', '110',
// '111'}, and one possible solution would be 00010111.
//
// Create an algorithm that finds a De Bruijn sequence.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;
use std::collections::HashSet;

/// The classic recursive construction from Lyndon words (the Fredricksen-Kessler-Maiorana algorithm). The
/// sequence is the concatenation, in lexicographic order, of every Lyndon word (a word strictly smaller than
/// all of its rotations) whose length divides k. The recursion below generates exactly those words:
/// `work[1..t]` is the word under construction, `period` the length of the Lyndon prefix it
/// repeats, and a full-length word is emitted only when its period divides k. The result has length
/// |alphabet|^k and, read cyclically, contains each possible k-letter word exactly once.
///
/// `alphabet` is a string of single characters (duplicates are ignored; the characters are used in
/// sorted order), and k >= 1 (Err for an empty alphabet or k < 1). Returns the
/// sequence as a string. For "01" and k = 3 this is exactly the prompt's 00010111.
///
/// Time Complexity: O(|alphabet|^k) to produce the output
/// Space Complexity: O(k) recursion plus the output
pub fn de_bruijn(alphabet: &str, k: i32) -> Result<String, String> {
    let mut sorted: BTreeSet<char> = BTreeSet::new();
    for c in alphabet.chars() {
        sorted.insert(c);
    }
    if sorted.is_empty() {
        return Err("alphabet must not be empty".to_string());
    }
    if k < 1 {
        return Err("k must be at least 1".to_string());
    }
    let k = k as usize;
    let mut symbols: Vec<char> = Vec::new();
    for &c in sorted.iter() {
        symbols.push(c);
    }

    let mut work: Vec<usize> = vec![0; symbols.len() * k + 1];
    let mut sequence = String::new();
    build(1, 1, k, &symbols, &mut work, &mut sequence);
    Ok(sequence)
}

fn build(
    t: usize,
    period: usize,
    k: usize,
    symbols: &Vec<char>,
    work: &mut Vec<usize>,
    sequence: &mut String,
) {
    if t > k {
        if k % period == 0 {
            for i in 1..=period {
                sequence.push(symbols[work[i]]);
            }
        }
        return;
    }
    work[t] = work[t - period];
    build(t + 1, period, k, symbols, work, sequence);
    let start = work[t - period] + 1;
    for symbol in start..symbols.len() {
        work[t] = symbol;
        build(t + 1, t, k, symbols, work, sequence);
    }
}

/// Independent check: every cyclic window of length k is distinct, and there are |alphabet|^k of them.
pub fn covers_every_word_once(sequence: &str, alphabet: &str, k: usize) -> bool {
    let mut letters: HashSet<char> = HashSet::new();
    for c in alphabet.chars() {
        letters.insert(c);
    }
    let mut expected: u64 = 1;
    for _ in 0..k {
        expected *= letters.len() as u64;
    }
    let chars: Vec<char> = sequence.chars().collect();
    let length = chars.len();
    if length as u64 != expected {
        return false;
    }
    let mut windows: HashSet<String> = HashSet::new();
    for i in 0..length {
        let mut window = String::new();
        for j in 0..k {
            let c = chars[(i + j) % length];
            if !letters.contains(&c) {
                return false;
            }
            window.push(c);
        }
        windows.insert(window);
    }
    windows.len() as u64 == expected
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

fn throws_illegal_argument(alphabet: &str, k: i32) -> bool {
    de_bruijn(alphabet, k).is_err()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result = de_bruijn("01", 3).unwrap();
    t.check(1, result == "00010111", &format!("prompt example | Expected: 00010111, Got: {}", result));

    result = de_bruijn("01", 1).unwrap();
    t.check(2, result == "01", &format!("k = 1 lists the alphabet | Got: {}", result));

    result = de_bruijn("ab", 2).unwrap();
    t.check(3, result == "aabb", &format!("two letters, k = 2 | Got: {}", result));

    result = de_bruijn("a", 4).unwrap();
    t.check(
        4,
        result == "a" && covers_every_word_once(&result, "a", 4),
        &format!("a one-letter alphabet | Got: {}", result),
    );

    result = de_bruijn("cba", 2).unwrap();
    let ok = result == de_bruijn("abc", 2).unwrap() && covers_every_word_once(&result, "abc", 2);
    t.check(
        5,
        ok,
        &format!("the alphabet order of the input does not matter | Got: {}", result),
    );

    let mut bad: u32 = 0;
    for alphabet in ["01", "012", "0123", "abcde"].iter() {
        for k in 1..=5i32 {
            let size = (alphabet.len() as f64).powi(k);
            if size <= 4096.0 {
                let seq = de_bruijn(alphabet, k).unwrap();
                if !covers_every_word_once(&seq, alphabet, k as usize) {
                    bad += 1;
                }
            }
        }
    }
    t.check(
        6,
        bad == 0,
        &format!(
            "binary to 5-letter alphabets, k up to 5: every k-letter word appears exactly once cyclically | Bad: {}",
            bad
        ),
    );

    result = de_bruijn("0123456789", 4).unwrap();
    t.check(
        7,
        covers_every_word_once(&result, "0123456789", 4),
        &format!("a 4-digit PIN lock: all 10000 PINs in a 10000-digit sequence | Length: {}", result.len()),
    );

    t.check(8, throws_illegal_argument("", 2), "alphabet='', k=2 returns an error (IllegalArgumentException in Java)");
    t.check(9, throws_illegal_argument("01", 0), "alphabet='01', k=0 returns an error (IllegalArgumentException in Java)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
