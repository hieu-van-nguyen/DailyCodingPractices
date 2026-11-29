// This problem was asked by Flexport.
//
// Given a string s, rearrange the characters so that any two adjacent characters are not the same. If this is not possible, return None (null).
//
// For example, if s = yyz then return yzy. If s = yyy then return None (null)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap};

/// Small splitmix64 generator (no `rand` crate available).
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

/// Greedy with a max-heap of (remaining count, character). Repeatedly take the most frequent character that is
/// not the one just placed: pop the top, append it, and hold it back for one step (so it can't be chosen twice
/// in a row) before pushing it back with its count reduced. If the heap is empty while a character is still
/// held back with count left, the same character would have to be adjacent to itself: return None.
/// A rearrangement exists exactly when the most frequent character occurs at most ceil(n / 2) times, i.e.
/// count <= (n + 1) / 2; the greedy achieves it. Ties between characters are broken alphabetically so the
/// result is deterministic (for yyz it is yzy). Characters are Unicode scalar values (char).
///
/// Time Complexity: O(n log k) for k distinct characters
/// Space Complexity: O(n)
pub fn reorganize(s: &str) -> Option<String> {
    let mut counts: HashMap<char, i32> = HashMap::new();
    for c in s.chars() {
        *counts.entry(c).or_insert(0) += 1;
    }
    // Entries are (count, Reverse(char)): larger count first, then smaller char first.
    let mut heap: BinaryHeap<(i32, Reverse<char>)> = BinaryHeap::new();
    for (c, n) in counts.iter() {
        heap.push((*n, Reverse(*c)));
    }

    let mut result = String::new();
    let mut held: Option<(i32, char)> = None; // (count, char) of the last placed character
    while !heap.is_empty() {
        let (cnt, Reverse(ch)) = heap.pop().unwrap();
        result.push(ch);
        if let Some((hc, hch)) = held {
            heap.push((hc, Reverse(hch)));
        }
        held = if cnt - 1 > 0 { Some((cnt - 1, ch)) } else { None };
    }
    if held.is_some() {
        return None;
    }
    Some(result)
}

pub fn has_no_equal_neighbours(text: &str) -> bool {
    let chars: Vec<char> = text.chars().collect();
    for i in 1..chars.len() {
        if chars[i] == chars[i - 1] {
            return false;
        }
    }
    true
}

/// Independent oracle: try every distinct permutation.
pub fn can_reorganize_by_brute_force(s: &str) -> bool {
    let mut counts: Vec<i32> = vec![0; 128];
    let mut len: usize = 0;
    for c in s.chars() {
        counts[c as usize] += 1;
        len += 1;
    }
    any_permutation_valid(&mut counts, len, None)
}

// Enumerates the distinct permutations (by letter counts), abandoning a branch as soon as it puts equal
// letters side by side; no valid permutation is ever skipped, so this is still an exhaustive search.
fn any_permutation_valid(counts: &mut Vec<i32>, remaining: usize, last: Option<usize>) -> bool {
    if remaining == 0 {
        return true;
    }
    for c in 0..counts.len() {
        if counts[c] > 0 && Some(c) != last {
            counts[c] -= 1;
            let found = any_permutation_valid(counts, remaining - 1, Some(c));
            counts[c] += 1;
            if found {
                return true;
            }
        }
    }
    false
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

fn sorted(text: &str) -> Vec<char> {
    let mut chars: Vec<char> = text.chars().collect();
    chars.sort();
    chars
}

fn quote(s: Option<&str>) -> String {
    match s {
        None => "null".to_string(),
        Some(v) => format!("'{}'", v),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result = reorganize("yyz");
    t.check(
        1,
        result.as_deref() == Some("yzy"),
        &format!("prompt example: yyz -> yzy | Got: {:?}", result),
    );

    result = reorganize("yyy");
    t.check(
        2,
        result.is_none(),
        &format!("prompt example: yyy -> None | Got: {:?}", result),
    );

    let test_cases: Vec<(&str, Option<&str>)> = vec![
        ("", Some("")),
        ("a", Some("a")),
        ("ab", Some("ab")),
        ("aab", Some("aba")),
        ("aaab", None),
        ("aabb", Some("abab")),
        ("aaabb", Some("ababa")),
        ("aaaaabbc", None),
        ("aaaabbc", Some("ababaca")),
    ];
    let mut number: u32 = 2;
    for (input, expected) in test_cases.iter() {
        number += 1;
        result = reorganize(input);
        t.check(
            number,
            result.as_deref() == *expected,
            &format!(
                "{} | Expected: {}, Got: {}",
                quote(Some(*input)),
                quote(*expected),
                quote(result.as_deref())
            ),
        );
    }

    number += 1;
    let mut rng = Rng(171);
    let mut bad: Vec<String> = Vec::new();
    let mut solvable: i32 = 0;
    let abcd: Vec<char> = "abcd".chars().collect();
    for _round in 0..1500 {
        let alphabet = 1 + rng.next_int(4);
        let length = rng.next_int(8);
        let mut text = String::new();
        for _i in 0..length {
            text.push(abcd[rng.next_int(alphabet)]);
        }
        result = reorganize(&text);
        let expected = can_reorganize_by_brute_force(&text);
        if expected {
            solvable += 1;
        }
        let bad_case = match &result {
            None => expected,
            Some(r) => !expected || sorted(r) != sorted(&text) || !has_no_equal_neighbours(r),
        };
        if bad_case {
            bad.push(text);
        }
    }
    let shown: Vec<String> = bad.iter().take(3).cloned().collect();
    t.check(
        number,
        bad.is_empty() && solvable > 300,
        &format!(
            "1500 seeded random strings: possible/impossible matches brute force ({} possible) and every answer is a valid rearrangement | Bad: {:?}",
            solvable, shown
        ),
    );

    number += 1;
    let text = format!("{}{}", "ab".repeat(50_000), "c".repeat(49_999));
    result = reorganize(&text);
    let ok = match &result {
        Some(r) => sorted(r) == sorted(&text) && has_no_equal_neighbours(r),
        None => false,
    };
    t.check(
        number,
        ok,
        "150000 characters on the feasibility boundary (a character filling every other slot) in n log k",
    );

    number += 1;
    let over = format!("{}{}", "c".repeat(50_002), "ab".repeat(25_000));
    t.check(
        number,
        reorganize(&over).is_none(),
        "one character just over the limit (50002 of 100002) is impossible",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
