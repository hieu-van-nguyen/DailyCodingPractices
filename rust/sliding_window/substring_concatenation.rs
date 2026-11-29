// This problem was asked by Dropbox.
//
// Given a string s and a list of words words, where each word is the same
// length, find all starting indices of substrings in s that is a
// concatenation of every word in words exactly once.
//
// For example, given s = "dogcatcatcodecatdog" and words = ["cat", "dog"],
// return [0, 13], since "dogcat" starts at index 0 and "catdog" starts at
// index 13.
//
// Given s = "barfoobazbitbyte" and words = ["dog", "cat"], return [] since
// there are no substrings composed of "dog" and "cat" in s.
//
// The order of the indices does not matter.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

fn count_words(words: &[String]) -> HashMap<String, i32> {
    let mut counts: HashMap<String, i32> = HashMap::new();
    for word in words.iter() {
        *counts.entry(word.clone()).or_insert(0) += 1;
    }
    counts
}

fn sub(chars: &[char], from: usize, to: usize) -> String {
    let piece: String = chars[from..to].iter().collect();
    piece
}

/// Let L be the common word length and m the number of words. A match is a window of length L * m that splits
/// into m consecutive L-sized chunks whose multiset equals `words`. Any start index falls into one of L
/// residue classes mod L, so slide a word-sized window separately within each class: add the word entering on
/// the right, and whenever a word is over-represented drop words from the left until it is fine again. When
/// the window holds exactly m valid words, record the start. Repeated words in `words` are handled by
/// counting multiplicities, and a word must be used exactly as many times as it appears.
///
/// Returns the matching start indices in increasing order. An empty `words` list (or an empty
/// string) returns an empty list. (Words of length zero also return an empty list; the Java version
/// would loop forever on them.)
///
/// Time Complexity: O(n * L) (each of the L offsets scans n / L words in O(L) each)
/// Space Complexity: O(m)
pub fn find_concatenations(s: &str, words: &[String]) -> Vec<usize> {
    let mut results: Vec<usize> = Vec::new();
    if words.is_empty() || s.is_empty() {
        return results;
    }

    let sv: Vec<char> = s.chars().collect();
    let n: usize = sv.len();
    let word_len: usize = words[0].chars().count();
    if word_len == 0 {
        return results;
    }
    let total_words: usize = words.len();
    let need: HashMap<String, i32> = count_words(words);

    for offset in 0..word_len {
        let mut left: usize = offset;
        let mut window: HashMap<String, i32> = HashMap::new();
        let mut matched: usize = 0;
        let mut right: usize = offset;
        while right + word_len <= n {
            let word: String = sub(&sv, right, right + word_len);
            if need.contains_key(&word) {
                *window.entry(word.clone()).or_insert(0) += 1;
                matched += 1;
                while *window.get(&word).unwrap() > *need.get(&word).unwrap() {
                    let dropped: String = sub(&sv, left, left + word_len);
                    *window.entry(dropped).or_insert(0) -= 1;
                    matched -= 1;
                    left += word_len;
                }
                if matched == total_words {
                    results.push(left);
                    let dropped: String = sub(&sv, left, left + word_len);
                    *window.entry(dropped).or_insert(0) -= 1;
                    matched -= 1;
                    left += word_len;
                }
            } else {
                window.clear();
                matched = 0;
                left = right + word_len;
            }
            right += word_len;
        }
    }

    results.sort();
    results
}

/// Independent oracle: test every start by chunking and comparing multisets.
pub fn find_concatenations_brute_force(s: &str, words: &[String]) -> Vec<usize> {
    let mut results: Vec<usize> = Vec::new();
    if words.is_empty() || s.is_empty() {
        return results;
    }
    let sv: Vec<char> = s.chars().collect();
    let n: usize = sv.len();
    let word_len: usize = words[0].chars().count();
    let total: usize = words.len();
    if word_len == 0 {
        return results;
    }
    let need: HashMap<String, i32> = count_words(words);
    let span: usize = word_len * total;
    if span > n {
        return results;
    }
    for i in 0..(n - span + 1) {
        let mut chunks: Vec<String> = Vec::new();
        for k in 0..total {
            chunks.push(sub(&sv, i + k * word_len, i + (k + 1) * word_len));
        }
        if count_words(&chunks) == need {
            results.push(i);
        }
    }
    results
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

    fn next_bool(&mut self) -> bool {
        (self.next_u64() >> 32) & 1 == 1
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

fn w(list: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for item in list.iter() {
        out.push(item.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let cases: Vec<(&str, Vec<String>, Vec<usize>)> = vec![
        ("dogcatcatcodecatdog", w(&["cat", "dog"]), vec![0, 13]),
        ("barfoobazbitbyte", w(&["dog", "cat"]), vec![]),
        ("barfoothefoobarman", w(&["foo", "bar"]), vec![0, 9]),
        ("wordgoodgoodgoodbestword", w(&["word", "good", "best", "word"]), vec![]),
        ("wordgoodgoodgoodbestword", w(&["word", "good", "best", "good"]), vec![8]),
        ("aaaa", w(&["aa", "aa"]), vec![0]), // non-overlapping chunks only
        ("aaa", w(&["a", "a"]), vec![0, 1]), // overlapping windows both count
        ("", w(&["a"]), vec![]),
        ("abc", w(&[]), vec![]),
        (
            "lingmindraboofooowingdingbarrwingmonkeypoundcake",
            w(&["fooo", "barr", "wing", "ding", "wing"]),
            vec![13],
        ),
        ("catcat", w(&["cat", "dog"]), vec![]), // each word must be used exactly once
    ];
    let mut number: u32 = 0;
    for c in cases.iter() {
        number += 1;
        let s: &str = c.0;
        let words: &Vec<String> = &c.1;
        let expected: &Vec<usize> = &c.2;
        let result: Vec<usize> = find_concatenations(s, words);
        t.check(
            number,
            result == *expected,
            &format!(
                "s=\"{}\", words={:?} | Expected: {:?}, Got: {:?}",
                s, words, expected, result
            ),
        );
    }

    number += 1;
    let mut rng = Rng::new(4);
    let mut mismatches: Vec<String> = Vec::new();
    for _round in 0..400 {
        let mut s = String::new();
        let length: u64 = rng.next_int(15);
        for _i in 0..length {
            s.push(if rng.next_bool() { 'a' } else { 'b' });
        }
        let word_len: u64 = 1 + rng.next_int(2);
        let mut words: Vec<String> = Vec::new();
        let count: u64 = 1 + rng.next_int(3);
        for _w in 0..count {
            let mut word = String::new();
            for _i in 0..word_len {
                word.push(if rng.next_bool() { 'a' } else { 'b' });
            }
            words.push(word);
        }
        if find_concatenations(&s, &words) != find_concatenations_brute_force(&s, &words) {
            mismatches.push(format!("{} {:?}", s, words));
        }
    }
    let shown: Vec<String> = mismatches.iter().take(2).cloned().collect();
    t.check(
        number,
        mismatches.is_empty(),
        &format!(
            "400 seeded random cases (repeated words included) match the oracle | Mismatches: {:?}",
            shown
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
