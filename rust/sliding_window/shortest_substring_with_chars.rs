// This problem was asked by Square.
//
// Given a string and a set of characters, return the shortest substring
// containing all the characters in the set.
//
// For example, given the string "figehaeci" and the set of characters
// {a, e, i}, you should return "aeci".
//
// If there is no substring containing all the characters in the set,
// return None (null in the Java version).

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeSet, HashMap, HashSet};

/// Variable-size sliding window. Expand `right` one character at a time, tracking how many times each
/// needed character appears in the window and how many distinct needed characters are currently
/// covered (`formed`). Whenever every needed character is covered, record the window if it's the
/// shortest so far, then shrink from `left` until coverage breaks, and keep expanding.
///
/// An empty character set is trivially satisfied by the empty string. Ties for shortest return the
/// leftmost window. Returns `None` when no substring contains every character of the set.
///
/// Time Complexity: O(n)
/// Space Complexity: O(k), where k is the size of the character set
pub fn shortest_substring(s: &str, chars: &HashSet<char>) -> Option<String> {
    if chars.is_empty() {
        return Some(String::new());
    }
    let sv: Vec<char> = s.chars().collect();
    let need_size: usize = chars.len();

    let mut counts: HashMap<char, i32> = HashMap::new();
    let mut formed: usize = 0;
    let mut best_start: i64 = -1;
    let mut best_end: i64 = -1;
    let mut left: usize = 0;

    for right in 0..sv.len() {
        let ch: char = sv[right];
        if chars.contains(&ch) {
            let c = counts.entry(ch).or_insert(0);
            *c += 1;
            if *c == 1 {
                formed += 1;
            }
        }

        while formed == need_size {
            if best_start < 0 || ((right - left + 1) as i64) < best_end - best_start {
                best_start = left as i64;
                best_end = right as i64 + 1;
            }
            let left_ch: char = sv[left];
            if chars.contains(&left_ch) {
                let c = counts.entry(left_ch).or_insert(0);
                *c -= 1;
                if *c == 0 {
                    formed -= 1;
                }
            }
            left += 1;
        }
    }

    if best_start < 0 {
        None
    } else {
        let piece: String = sv[(best_start as usize)..(best_end as usize)].iter().collect();
        Some(piece)
    }
}

/// Independent oracle: check every substring, shortest first, leftmost first.
pub fn shortest_substring_brute_force(s: &str, chars: &HashSet<char>) -> Option<String> {
    if chars.is_empty() {
        return Some(String::new());
    }
    let sv: Vec<char> = s.chars().collect();
    let n: usize = sv.len();
    for length in 1..=n {
        for start in 0..(n - length + 1) {
            let candidate: &[char] = &sv[start..start + length];
            let mut all = true;
            for c in chars.iter() {
                if !candidate.contains(c) {
                    all = false;
                    break;
                }
            }
            if all {
                let piece: String = candidate.iter().collect();
                return Some(piece);
            }
        }
    }
    None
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

fn set_of(items: &[char]) -> HashSet<char> {
    let mut set: HashSet<char> = HashSet::new();
    for c in items.iter() {
        set.insert(*c);
    }
    set
}

fn main() {
    let mut t = Tester { failures: 0 };

    let strings: Vec<&str> = vec!["figehaeci", "abc", "a", "aab", "", "abc", "ADOBECODEBANC"];
    let sets: Vec<HashSet<char>> = vec![
        set_of(&['a', 'e', 'i']),
        set_of(&['z']),
        set_of(&['a']),
        set_of(&['a', 'b']),
        set_of(&['a']),
        set_of(&[]),
        set_of(&['A', 'B', 'C']),
    ];
    // "aab" shrinks past the duplicate 'a'
    let expecteds: Vec<Option<&str>> = vec![Some("aeci"), None, Some("a"), Some("ab"), None, Some(""), Some("BANC")];

    let mut number: u32 = 0;
    for i in 0..strings.len() {
        number += 1;
        let result: Option<String> = shortest_substring(strings[i], &sets[i]);
        let ok: bool = result.as_deref() == expecteds[i];
        let shown_set: BTreeSet<char> = sets[i].iter().cloned().collect();
        t.check(
            number,
            ok,
            &format!(
                "s=\"{}\", chars={:?} | Expected: {:?}, Got: {:?}",
                strings[i], shown_set, expecteds[i], result
            ),
        );
    }

    // Extra (Java): seeded random strings match the exhaustive oracle.
    number += 1;
    let mut rng = Rng::new(61);
    let mut bad: u32 = 0;
    for _round in 0..1000 {
        let mut s = String::new();
        let length: u64 = rng.next_int(16);
        for _i in 0..length {
            s.push((b'a' + rng.next_int(5) as u8) as char);
        }
        let mut chars: HashSet<char> = HashSet::new();
        let count: u64 = rng.next_int(4);
        for _i in 0..count {
            chars.insert((b'a' + rng.next_int(5) as u8) as char);
        }
        let got: Option<String> = shortest_substring(&s, &chars);
        let want: Option<String> = shortest_substring_brute_force(&s, &chars);
        if got != want {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("1000 seeded random strings match the exhaustive oracle | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
