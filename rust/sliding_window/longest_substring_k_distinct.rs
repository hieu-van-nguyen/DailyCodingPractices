// This problem was asked by Amazon.
//
// Given an integer k and a string s, find the length of the longest substring
// that contains at most k distinct characters.
//
// For example, given s = "abcba" and k = 2, the longest substring with k
// distinct characters is "bcb".
//
// This problem was asked by Google.
//
// A girl is walking along an apple orchard with a bag in each hand. She
// likes to pick apples from each tree as she goes along, but is meticulous
// about not putting different kinds of apples in the same bag.
//
// Given an input describing the types of apples she will pass on her path,
// in order, determine the length of the longest portion of her path that
// consists of just two types of apple trees.
//
// For example, given the input [2, 1, 2, 3, 3, 1, 3, 5], the longest
// portion will involve types 1 and 3, with a length of four.
//
// (The orchard is the same problem with k = 2 and a list of tree types
// instead of a string: the function only indexes and iterates, so any
// slice of items that are Eq + Hash works.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet};
use std::hash::Hash;

/// Classic variable-size sliding window: expand the right edge, and while the window holds more than k
/// distinct items, shrink from the left until it's back within budget. Returns 0 when k is not positive or
/// the input is empty. Works on any slice of items (the orchard version); the `_str` variant treats each
/// char (code point) as an item.
///
/// Time Complexity: O(n)
/// Space Complexity: O(k) for the item-count window
pub fn longest_substring_k_distinct<T: Clone + Eq + Hash>(s: &[T], k: i32) -> usize {
    if k <= 0 || s.is_empty() {
        return 0;
    }
    let limit: usize = k as usize;

    let mut counts: HashMap<T, usize> = HashMap::new();
    let mut left: usize = 0;
    let mut best: usize = 0;

    for right in 0..s.len() {
        *counts.entry(s[right].clone()).or_insert(0) += 1;

        while counts.len() > limit {
            let left_item: T = s[left].clone();
            let mut gone = false;
            if let Some(c) = counts.get_mut(&left_item) {
                *c -= 1;
                if *c == 0 {
                    gone = true;
                }
            }
            if gone {
                counts.remove(&left_item);
            }
            left += 1;
        }

        let width: usize = right - left + 1;
        if width > best {
            best = width;
        }
    }

    best
}

/// The string version of the problem.
pub fn longest_substring_k_distinct_str(s: &str, k: i32) -> usize {
    let chars: Vec<char> = s.chars().collect();
    longest_substring_k_distinct(&chars, k)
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

    let strings: Vec<&str> = vec!["abcba", "aa", "", "abc", "eceba", "aaaa"];
    let ks: Vec<i32> = vec![2, 1, 2, 0, 2, 5];
    // "bcb", "aa", -, -, "ece", k larger than distinct chars present
    let expecteds: Vec<usize> = vec![3, 2, 0, 0, 3, 4];

    let mut number: u32 = 0;
    for i in 0..strings.len() {
        number += 1;
        let result: usize = longest_substring_k_distinct_str(strings[i], ks[i]);
        t.check(
            number,
            result == expecteds[i],
            &format!("s: \"{}\", k: {} | Expected: {}, Got: {}", strings[i], ks[i], expecteds[i], result),
        );
    }

    let orchards: Vec<Vec<i32>> = vec![
        vec![2, 1, 2, 3, 3, 1, 3, 5], // the prompt: trees 1 and 3
        vec![1, 2, 1],
        vec![0, 1, 2, 2],
        vec![1, 2, 3, 2, 2],
        vec![7],
        Vec::new(),
    ];
    let orchard_expected: Vec<usize> = vec![4, 3, 3, 4, 1, 0];
    for i in 0..orchards.len() {
        number += 1;
        let result: usize = longest_substring_k_distinct(&orchards[i], 2);
        t.check(
            number,
            result == orchard_expected[i],
            &format!(
                "orchard {:?}, k=2 | Expected: {}, Got: {}",
                orchards[i], orchard_expected[i], result
            ),
        );
    }

    let mut rng = Rng::new(81);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..500 {
        let mut trees: Vec<i32> = Vec::new();
        let length: u64 = rng.next_int(13);
        for _i in 0..length {
            trees.push(rng.next_int(5) as i32);
        }
        let k: i32 = 1 + rng.next_int(3) as i32;
        let mut expected: usize = 0;
        for i in 0..trees.len() {
            for j in i..=trees.len() {
                let distinct: HashSet<i32> = trees[i..j].iter().cloned().collect();
                if distinct.len() <= k as usize {
                    if j - i > expected {
                        expected = j - i;
                    }
                }
            }
        }
        if longest_substring_k_distinct(&trees, k) != expected {
            bad.push(format!("{:?} k={}", trees, k));
        }
    }
    number += 1;
    let shown: Vec<String> = bad.iter().take(2).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!("500 seeded random orchards match checking every window | Bad: {:?}", shown),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
