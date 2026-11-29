// This problem was asked by Pivotal.
//
// A step word is formed by taking a given word, adding a letter, and
// anagramming the result. For example, starting with the word "APPLE", you
// can add an "A" and anagram to get "APPEAL".
//
// Given a dictionary of words and an input word, create a function that
// returns all valid step words.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::collections::HashSet;

fn letter_counts(s: &str) -> HashMap<char, i32> {
    let mut counts: HashMap<char, i32> = HashMap::new();
    for c in s.to_lowercase().chars() {
        *counts.entry(c).or_insert(0) += 1;
    }
    counts
}

/// A dictionary word is a step word of `word` exactly when it is one letter longer and its multiset of
/// letters contains all of the input's letters plus one extra. Compare letter counts rather than trying
/// every added letter and every anagram: subtracting the input's counts from the candidate's must leave
/// exactly one letter, and the input must have nothing left over. An anagram may be the identity
/// arrangement, so "APPLES" (APPLE plus S, in order) counts.
///
/// Matching is case-insensitive; words are returned as spelled in the dictionary, in dictionary order,
/// without duplicates.
///
/// Time Complexity: O(D * L) for D dictionary words of length about L
/// Space Complexity: O(alphabet) per comparison
pub fn step_words(dictionary: &[String], word: &str) -> Vec<String> {
    let target = letter_counts(word);
    let size: usize = word.chars().count() + 1;
    let mut found: Vec<String> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    for candidate in dictionary.iter() {
        if candidate.chars().count() != size || seen.contains(candidate) {
            continue;
        }
        let counts = letter_counts(candidate);
        let mut target_covered = true; // target - counts is empty
        for (letter, &needed) in target.iter() {
            let have: i32 = match counts.get(letter) {
                Some(&c) => c,
                None => 0,
            };
            if have < needed {
                target_covered = false;
                break;
            }
        }
        let mut extra: i32 = 0; // sum of (counts - target)
        for (letter, &have) in counts.iter() {
            let needed: i32 = match target.get(letter) {
                Some(&c) => c,
                None => 0,
            };
            if have - needed > 0 {
                extra += have - needed;
            }
        }
        if target_covered && extra == 1 {
            found.push(candidate.clone());
            seen.insert(candidate.clone());
        }
    }
    found
}

fn sorted_letters(s: &str) -> String {
    let mut letters: Vec<char> = s.to_lowercase().chars().collect();
    letters.sort();
    let mut out: String = String::new();
    for c in letters {
        out.push(c);
    }
    out
}

/// Independent oracle: add each letter a-z to the word, sort the letters, and compare with sorted dictionary words.
pub fn step_words_by_trying_letters(dictionary: &[String], word: &str) -> Vec<String> {
    let mut reachable: HashSet<String> = HashSet::new();
    for letter in 'a'..='z' {
        let mut extended: String = word.to_lowercase();
        extended.push(letter);
        reachable.insert(sorted_letters(&extended));
    }
    let mut found: Vec<String> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    for candidate in dictionary.iter() {
        if reachable.contains(&sorted_letters(candidate))
            && candidate.chars().count() == word.chars().count() + 1
            && !seen.contains(candidate)
        {
            found.push(candidate.clone());
            seen.insert(candidate.clone());
        }
    }
    found
}

// --- Test Suite ---

/// Java's java.util.Random (48-bit LCG) so the seeded streams match the Java tests.
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: i64) -> Rng {
        Rng { seed: ((seed as u64) ^ 0x5DEECE66Du64) & ((1u64 << 48) - 1) }
    }

    fn next_bits(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66Du64).wrapping_add(0xBu64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if (bound & bound.wrapping_neg()) == bound {
            return (((bound as i64) * (self.next_bits(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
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

fn strings(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

/// Java's List.toString(): [a, b, c] (no quotes).
fn show(items: &[String]) -> String {
    format!("[{}]", items.join(", "))
}

fn main() {
    let mut t = Tester { failures: 0 };

    let dictionary = strings(&["APPEAL", "APPLES", "APPLE", "LAPPED", "PAPALE", "ORANGE", "PEAL", "PAPERS", "APPLY"]);
    let mut result = step_words(&dictionary, "APPLE");
    let expected = strings(&["APPEAL", "APPLES", "LAPPED", "PAPALE"]);
    t.check(
        1,
        result == expected,
        &format!("prompt word APPLE (APPEAL = APPLE + A) | Expected: {}, Got: {}", show(&expected), show(&result)),
    );

    result = step_words(&strings(&["ABC", "ABCD", "ABDC", "XBCD", "ABCDE"]), "ABC");
    t.check(
        2,
        result == strings(&["ABCD", "ABDC"]),
        &format!("same letters plus D, in any order | Got: {}", show(&result)),
    );

    t.check(3, step_words(&dictionary, "ZZZZ").is_empty(), "no step words");
    t.check(4, step_words(&strings(&[]), "APPLE").is_empty(), "empty dictionary");

    result = step_words(&strings(&["aa", "ab", "ba"]), "a");
    t.check(
        5,
        result == strings(&["aa", "ab", "ba"]),
        &format!("a one-letter word | Got: {}", show(&result)),
    );

    result = step_words(&strings(&["Apples", "APPLES", "apples"]), "apple");
    t.check(
        6,
        result == strings(&["Apples", "APPLES", "apples"]),
        &format!("case-insensitive, original spelling kept | Got: {}", show(&result)),
    );

    result = step_words(&strings(&["APPLES", "APPLES"]), "APPLE");
    t.check(
        7,
        result == strings(&["APPLES"]),
        &format!("duplicates in the dictionary appear once | Got: {}", show(&result)),
    );

    let ok = step_words(&strings(&["ABB"]), "AB") == strings(&["ABB"])
        && step_words(&strings(&["AAB"]), "AB") == strings(&["AAB"])
        && step_words(&strings(&["ABC"]), "AA").is_empty();
    t.check(8, ok, "repeated letters need the right counts (ABB from AB, but not ABC from AA)");

    let mut rng = Rng::new(94);
    let mut bad: i32 = 0;
    let abc: Vec<char> = vec!['a', 'b', 'c'];
    let abcd: Vec<char> = vec!['a', 'b', 'c', 'd'];
    for _round in 0..500 {
        let mut sb: String = String::new();
        let length = rng.next_int(4) + 1;
        for _i in 0..length {
            sb.push(abc[rng.next_int(3) as usize]);
        }
        let word: String = sb;
        let mut words: Vec<String> = Vec::new();
        for _w in 0..12 {
            let mut candidate: String = String::new();
            let candidate_length = rng.next_int(6) + 1;
            for _i in 0..candidate_length {
                candidate.push(abcd[rng.next_int(4) as usize]);
            }
            words.push(candidate);
        }
        if step_words(&words, &word) != step_words_by_trying_letters(&words, &word) {
            bad += 1;
        }
    }
    t.check(
        9,
        bad == 0,
        &format!("500 seeded random cases match the add-a-letter-and-sort oracle | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
