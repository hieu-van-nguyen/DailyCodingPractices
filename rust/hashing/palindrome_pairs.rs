// This problem was asked by Airbnb.
//
// Given a list of words, find all pairs of unique indices such that the
// concatenation of the two words is a palindrome.
//
// For example, given the list ["code", "edoc", "da", "d"], return
// [(0, 1), (1, 0), (2, 3)]
//
// (Each pair is returned as a (usize, usize) tuple (i, j); the result list is sorted.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;
use std::collections::HashMap;

fn is_palindrome(s: &[char]) -> bool {
    if s.is_empty() {
        return true;
    }
    let mut i: usize = 0;
    let mut j: usize = s.len() - 1;
    while i < j {
        if s[i] != s[j] {
            return false;
        }
        i += 1;
        j -= 1;
    }
    true
}

fn reverse_string(s: &[char]) -> String {
    let mut out: String = String::new();
    for &c in s.iter().rev() {
        out.push(c);
    }
    out
}

fn to_string(s: &[char]) -> String {
    let mut out: String = String::new();
    for &c in s.iter() {
        out.push(c);
    }
    out
}

/// Pairs are ordered: (i, j) means words[i] + words[j] is a palindrome, and both (0, 1) and (1, 0) are
/// reported when both orders work. The words are assumed distinct (a duplicate word would collapse in the
/// lookup table).
///
/// For each word, try every split into (left, right). If `left` is itself a palindrome, then any
/// other word equal to reverse(right), placed *before* this word, completes a palindrome:
/// reverse(right) + left + right. Symmetrically, if `right` is a palindrome, a word equal to
/// reverse(left) placed *after* works: left + right + reverse(left). The lookup is a hash map from
/// word to index, so each candidate is O(1). Results are collected in a sorted set (some pairs are
/// discovered from both sides) and returned in order.
///
/// Time Complexity: O(n * k^2), where k is the maximum word length
/// Space Complexity: O(n * k)
pub fn palindrome_pairs(words: &[String]) -> Vec<(usize, usize)> {
    let mut index_of: HashMap<String, usize> = HashMap::new();
    for i in 0..words.len() {
        index_of.insert(words[i].clone(), i);
    }
    let mut pairs: BTreeSet<(usize, usize)> = BTreeSet::new();

    for i in 0..words.len() {
        let word: Vec<char> = words[i].chars().collect();
        for cut in 0..=word.len() {
            let left: &[char] = &word[..cut];
            let right: &[char] = &word[cut..];
            if is_palindrome(left) {
                if let Some(&j) = index_of.get(&reverse_string(right)) {
                    if j != i {
                        pairs.insert((j, i));
                    }
                }
            }
            if is_palindrome(right) {
                if let Some(&j) = index_of.get(&reverse_string(left)) {
                    if j != i {
                        pairs.insert((i, j));
                    }
                }
            }
        }
    }
    pairs.into_iter().collect()
}

/// Independent O(n^2 * k) oracle used only to cross-check small inputs.
pub fn palindrome_pairs_brute_force(words: &[String]) -> Vec<(usize, usize)> {
    let mut pairs: BTreeSet<(usize, usize)> = BTreeSet::new();
    for i in 0..words.len() {
        for j in 0..words.len() {
            if i != j {
                let mut joined: Vec<char> = words[i].chars().collect();
                let second: Vec<char> = words[j].chars().collect();
                joined.extend(second);
                if is_palindrome(&joined) {
                    pairs.insert((i, j));
                }
            }
        }
    }
    pairs.into_iter().collect()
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

fn show(pairs: &[(usize, usize)]) -> String {
    let mut sb: String = String::from("[");
    for i in 0..pairs.len() {
        if i > 0 {
            sb.push_str(", ");
        }
        sb.push_str(&format!("({}, {})", pairs[i].0, pairs[i].1));
    }
    sb.push(']');
    sb
}

/// Java's List.toString(): [a, b, c] (no quotes).
fn show_words(words: &[String]) -> String {
    format!("[{}]", words.join(", "))
}

fn strings(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<String>> = vec![
        strings(&["code", "edoc", "da", "d"]),
        strings(&[]),
        strings(&["a"]),
        strings(&["abc"]),
        strings(&["bat", "tab", "cat"]),
        strings(&["abcd", "dcba", "lls", "s", "sssll"]),
        strings(&["a", ""]),               // the empty word pairs with any palindrome, both orders
        strings(&["race", "car"]),         // only one direction works: racecar, not carrace
    ];
    let expecteds: Vec<&str> = vec![
        "[(0, 1), (1, 0), (2, 3)]",
        "[]",
        "[]",
        "[]",
        "[(0, 1), (1, 0)]",
        "[(0, 1), (1, 0), (2, 4), (3, 2)]",
        "[(0, 1), (1, 0)]",
        "[(0, 1)]",
    ];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result = show(&palindrome_pairs(&inputs[i]));
        t.check(
            number,
            result == expecteds[i],
            &format!("words={} | Expected: {}, Got: {}", show_words(&inputs[i]), expecteds[i], result),
        );
    }

    number += 1;
    let mut rng = Rng::new(8);
    let mut mismatches: i32 = 0;
    let alphabet: Vec<char> = vec!['a', 'b'];
    for _round in 0..300 {
        let mut pool: BTreeSet<String> = BTreeSet::new();
        let draws = rng.next_int(9);
        for _d in 0..draws {
            let mut sb: String = String::new();
            let length = rng.next_int(5);
            for _c in 0..length {
                sb.push(alphabet[rng.next_int(alphabet.len() as i32) as usize]);
            }
            pool.insert(sb);
        }
        let mut words: Vec<String> = pool.into_iter().collect();
        // Fisher-Yates shuffle, same shape as Collections.shuffle(list, rng)
        let mut k = words.len();
        while k > 1 {
            let j = rng.next_int(k as i32) as usize;
            words.swap(k - 1, j);
            k -= 1;
        }
        if show(&palindrome_pairs(&words)) != show(&palindrome_pairs_brute_force(&words)) {
            mismatches += 1;
        }
    }
    t.check(
        number,
        mismatches == 0,
        &format!("300 seeded random distinct-word lists match the brute-force oracle | Mismatches: {}", mismatches),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
