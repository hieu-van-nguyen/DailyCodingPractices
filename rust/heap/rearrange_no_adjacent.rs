// This problem was asked by IBM.
//
// Given a string with repeated characters, rearrange the string so that no
// two adjacent characters are the same. If this is not possible, return
// None (null).
//
// For example, given "aaabbc", you could return "ababac". Given "aaab",
// return None (null)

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

/// Greedy with a max-heap of (remaining count, character). Each step takes the most frequent character that is
/// not the one just placed: pop the top, append it, and hold it OUT of the heap for one step so it cannot be
/// chosen twice in a row; the character held from the previous step goes back in. Always spending the most
/// frequent letter first keeps the remaining counts as even as possible, so a valid arrangement is found
/// exactly when one exists. If the heap is empty while a held character still has copies left, only that
/// character remains and it would have to sit next to itself, so the answer is None.
///
/// Ties between equal counts are broken alphabetically, which gives the prompt's "ababac" for "aaabbc".
/// Characters are Unicode scalar values (char).
///
/// Time Complexity: O(n log k) for k distinct characters
/// Space Complexity: O(k)
pub fn rearrange_no_adjacent(s: &str) -> Option<String> {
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
    let mut held: Option<(i32, char)> = None; // (count, char) skipped this step
    while !heap.is_empty() || held.is_some() {
        if heap.is_empty() {
            return None; // only the held character is left
        }
        let (cnt, Reverse(ch)) = heap.pop().unwrap();
        result.push(ch);
        if let Some((hc, hch)) = held {
            heap.push((hc, Reverse(hch)));
        }
        held = if cnt - 1 > 0 { Some((cnt - 1, ch)) } else { None };
    }
    Some(result)
}

/// Independent feasibility rule: the most common character may fill at most every other slot.
pub fn can_rearrange(s: &str) -> bool {
    if s.is_empty() {
        return true;
    }
    let mut counts: HashMap<char, usize> = HashMap::new();
    let mut max: usize = 0;
    let mut len: usize = 0;
    for c in s.chars() {
        len += 1;
        let entry = counts.entry(c).or_insert(0);
        *entry += 1;
        if *entry > max {
            max = *entry;
        }
    }
    max <= (len + 1) / 2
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

fn no_equal_neighbours(text: &str) -> bool {
    let chars: Vec<char> = text.chars().collect();
    for i in 1..chars.len() {
        if chars[i] == chars[i - 1] {
            return false;
        }
    }
    true
}

fn sorted(text: &str) -> Vec<char> {
    let mut chars: Vec<char> = text.chars().collect();
    chars.sort();
    chars
}

fn valid(original: &str, result: &str) -> bool {
    sorted(result) == sorted(original) && no_equal_neighbours(result)
}

/// Exhaustive search over the distinct permutations of s (counts-based; adjacency checked as they are built).
fn exists_by_permutations(s: &str) -> bool {
    let mut counts: Vec<i32> = vec![0; 128];
    let mut len: usize = 0;
    for c in s.chars() {
        counts[c as usize] += 1;
        len += 1;
    }
    search(&mut counts, len, None)
}

fn search(counts: &mut Vec<i32>, remaining: usize, last: Option<usize>) -> bool {
    if remaining == 0 {
        return true;
    }
    for c in 0..counts.len() {
        if counts[c] > 0 && Some(c) != last {
            counts[c] -= 1;
            let found = search(counts, remaining - 1, Some(c));
            counts[c] += 1;
            if found {
                return true;
            }
        }
    }
    false
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result = rearrange_no_adjacent("aaabbc");
    t.check(
        1,
        result.as_deref() == Some("ababac"),
        &format!("prompt example | Expected: ababac, Got: {:?}", result),
    );

    result = rearrange_no_adjacent("aaab");
    t.check(
        2,
        result.is_none(),
        &format!("prompt example, impossible | Expected: None, Got: {:?}", result),
    );

    t.check(3, rearrange_no_adjacent("").as_deref() == Some(""), "empty string");
    t.check(4, rearrange_no_adjacent("a").as_deref() == Some("a"), "single character");
    t.check(
        5,
        rearrange_no_adjacent("aa").is_none(),
        "two equal characters | Expected: None",
    );

    result = rearrange_no_adjacent("aab");
    t.check(
        6,
        result.as_deref() == Some("aba"),
        &format!("the tightest possible fit | Expected: aba, Got: {:?}", result),
    );

    result = rearrange_no_adjacent("abcabc");
    let ok7 = match &result {
        Some(r) => valid("abcabc", r),
        None => false,
    };
    t.check(7, ok7, &format!("already balanced | Got: {:?}", result));

    let mut bad: Vec<String> = Vec::new();
    let letter_sets: Vec<Vec<char>> = vec![vec!['a', 'b'], vec!['a', 'b', 'c']];
    for letters in letter_sets.iter() {
        for length in 0..8u32 {
            let total: usize = letters.len().pow(length);
            for code in 0..total {
                let mut s = String::new();
                let mut rest = code;
                for _i in 0..length {
                    s.push(letters[rest % letters.len()]);
                    rest /= letters.len();
                }
                let r = rearrange_no_adjacent(&s);
                let exists = exists_by_permutations(&s);
                let bad_case = match &r {
                    Some(rs) => !exists || !valid(&s, rs),
                    None => exists,
                };
                if bad_case {
                    bad.push(s);
                }
            }
        }
    }
    let shown8: Vec<String> = bad.iter().take(3).cloned().collect();
    t.check(
        8,
        bad.is_empty(),
        &format!(
            "every string up to length 7 over 'ab' and 'abc' agrees with an exhaustive search over permutations | Bad: {:?}",
            shown8
        ),
    );

    let mut rng = Rng(51);
    let mut bad9: Vec<String> = Vec::new();
    let mut possible: i32 = 0;
    let abcde: Vec<char> = "abcde".chars().collect();
    for _round in 0..500 {
        let mut s = String::new();
        let length = rng.next_int(31);
        for _i in 0..length {
            s.push(abcde[rng.next_int(5)]);
        }
        let r = rearrange_no_adjacent(&s);
        if r.is_some() {
            possible += 1;
        }
        let bad_case = match &r {
            Some(rs) => !can_rearrange(&s) || !valid(&s, rs),
            None => can_rearrange(&s),
        };
        if bad_case {
            bad9.push(s);
        }
    }
    let shown9: Vec<String> = bad9.iter().take(3).cloned().collect();
    t.check(
        9,
        bad9.is_empty(),
        &format!(
            "500 seeded random strings agree with the max-count <= ceil(n/2) rule ({} possible) | Bad: {:?}",
            possible, shown9
        ),
    );

    // Java-specific extra: a large input on the feasibility boundary.
    let mut big = String::new();
    for i in 0..100_000 {
        big.push(if i % 2 == 0 { 'a' } else { 'b' });
    }
    big.push_str(&"c".repeat(99_999));
    let big_result = rearrange_no_adjacent(&big);
    let ok10 = match &big_result {
        Some(r) => valid(&big, r),
        None => false,
    };
    t.check(
        10,
        ok10,
        "199999 characters near the feasibility boundary are rearranged validly",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
