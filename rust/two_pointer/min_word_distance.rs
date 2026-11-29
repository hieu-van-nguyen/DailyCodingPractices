// Find an efficient algorithm to find the smallest distance (measured in
// number of words) between any two given words in a string.
//
// For example, given words "hello", and "world" and a text content of
// "dog cat hello cat dog dog hello cat world", return 1 because there's
// only one word "cat" in between the two words.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Single pass, remembering only the most recent position of each target word. Whenever one of them appears,
/// compare it with the last position of the *other* word: that's the closest earlier occurrence of the other
/// word, so checking at every occurrence covers every candidate pair. Distance is the number of words strictly
/// between the two, i.e. |position difference| - 1.
///
/// If word1 and word2 are the same word, the answer is the smallest gap between two different occurrences of
/// it. Returns None if either word is absent (or a repeated word occurs only once). Matching is exact and
/// case-sensitive on whitespace-separated words.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1) beyond the split words
pub fn min_word_distance(text: &str, word1: &str, word2: &str) -> Option<i32> {
    let words: Vec<String> = split_words(text);
    let mut last1: Option<i32> = None;
    let mut last2: Option<i32> = None;
    let mut best: Option<i32> = None;
    let same: bool = word1 == word2;

    for position in 0..words.len() {
        let pos: i32 = position as i32;
        let word: &str = words[position].as_str();
        if same {
            if word == word1 {
                if let Some(l1) = last1 {
                    best = smaller(best, pos - l1 - 1);
                }
                last1 = Some(pos);
            }
            continue;
        }

        if word == word1 {
            last1 = Some(pos);
            if let Some(l2) = last2 {
                best = smaller(best, pos - l2 - 1);
            }
        } else if word == word2 {
            last2 = Some(pos);
            if let Some(l1) = last1 {
                best = smaller(best, pos - l1 - 1);
            }
        }
    }
    best
}

fn smaller(best: Option<i32>, gap: i32) -> Option<i32> {
    match best {
        None => Some(gap),
        Some(b) => Some(if gap < b { gap } else { b }),
    }
}

/// Java's Character.isWhitespace || Character.isSpaceChar, approximated with char::is_whitespace plus the
/// ASCII separator controls U+001C..U+001F that Java also treats as whitespace.
fn is_space(c: char) -> bool {
    c.is_whitespace() || (c >= '\u{1c}' && c <= '\u{1f}')
}

/// Splits on runs of whitespace (like Python's str.split()); no empty words are produced.
fn split_words(text: &str) -> Vec<String> {
    let mut words: Vec<String> = Vec::new();
    let mut current = String::new();
    let mut in_word: bool = false;
    for c in text.chars() {
        if is_space(c) {
            if in_word {
                words.push(current.clone());
                current.clear();
                in_word = false;
            }
        } else {
            current.push(c);
            in_word = true;
        }
    }
    if in_word {
        words.push(current.clone());
    }
    words
}

/// Independent oracle: every pair of distinct positions holding the two words.
pub fn min_word_distance_brute_force(text: &str, word1: &str, word2: &str) -> Option<i32> {
    let words: Vec<String> = split_words(text);
    let mut best: Option<i32> = None;
    for i in 0..words.len() {
        for j in (i + 1)..words.len() {
            let pair: bool = (words[i] == word1 && words[j] == word2) || (words[i] == word2 && words[j] == word1);
            if pair {
                best = smaller(best, (j - i - 1) as i32);
            }
        }
    }
    best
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

    let text: &str = "dog cat hello cat dog dog hello cat world";
    let cases: Vec<(&str, &str, &str, Option<i32>)> = vec![
        (text, "hello", "world", Some(1)),
        (text, "world", "hello", Some(1)), // argument order doesn't matter
        ("a b", "a", "b", Some(0)), // adjacent words
        ("a x y z b", "a", "b", Some(3)),
        ("a x b y a", "a", "b", Some(1)), // both 'a's are one word away from 'b'
        ("a b x x x a", "a", "b", Some(0)),
        (text, "hello", "missing", None),
        (text, "missing", "hello", None),
        ("", "a", "b", None),
        ("a x a", "a", "a", Some(1)), // same word: gap between its two occurrences
        ("a a", "a", "a", Some(0)),
        ("a x y", "a", "a", None), // one occurrence can't pair with itself
        ("hello world", "hell", "world", None), // substring is not a word match
    ];

    let mut number: u32 = 0;
    for c in cases.iter() {
        number += 1;
        let txt: &str = c.0;
        let w1: &str = c.1;
        let w2: &str = c.2;
        let expected: Option<i32> = c.3;
        let result: Option<i32> = min_word_distance(txt, w1, w2);
        t.check(
            number,
            result == expected,
            &format!(
                "text=\"{}\", \"{}\" vs \"{}\" | Expected: {:?}, Got: {:?}",
                txt, w1, w2, expected, result
            ),
        );
    }

    // Extra (Java): random texts over a tiny vocabulary against the all-pairs oracle; irregular whitespace.
    number += 1;
    let mut rng = Rng::new(23);
    let vocabulary: Vec<&str> = vec!["a", "b", "c", "d"];
    let mut bad: u32 = 0;
    for _round in 0..1000 {
        let mut sb = String::new();
        let length: usize = rng.next_int(12) as usize;
        for i in 0..length {
            let idx: usize = rng.next_int(vocabulary.len() as u64) as usize;
            sb.push_str(vocabulary[idx]);
            if i % 3 == 0 {
                sb.push_str(" \t ");
            } else {
                sb.push_str(" ");
            }
        }
        let w1: &str = vocabulary[rng.next_int(vocabulary.len() as u64) as usize];
        let w2: &str = vocabulary[rng.next_int(vocabulary.len() as u64) as usize];
        if min_word_distance(&sb, w1, w2) != min_word_distance_brute_force(&sb, w1, w2) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("1000 seeded random texts match the all-pairs oracle | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
