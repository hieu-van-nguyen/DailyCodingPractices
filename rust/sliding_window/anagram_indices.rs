// This problem was asked by Google.
//
// Given a word W and a string S, find all starting indices in S which are
// anagrams of W.
//
// For example, given that W is "ab", and S is "abxaba", return 0, 3, and 4.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Fixed-size sliding window of length len(W) over S. Keep a character count for the window and update it
/// incrementally (add the entering character, drop the leaving one) instead of recounting from scratch; the
/// window is an anagram whenever its counts equal W's. Zero counts are removed so map equality compares only
/// real entries. Characters are Unicode code points (`char`), not UTF-16 units.
///
/// An empty W has no meaningful anagram positions, so it returns an empty list.
///
/// Time Complexity: O(n * k) in the worst case where k is the number of distinct characters (each step
/// compares two small count tables)
/// Space Complexity: O(k)
pub fn find_anagram_indices(w: &str, s: &str) -> Vec<usize> {
    let wc: Vec<char> = w.chars().collect();
    let sc: Vec<char> = s.chars().collect();
    let size = wc.len();
    let mut indices: Vec<usize> = Vec::new();
    if size == 0 || size > sc.len() {
        return indices;
    }

    let mut need: HashMap<char, i32> = HashMap::new();
    for i in 0..size {
        *need.entry(wc[i]).or_insert(0) += 1;
    }
    let mut window: HashMap<char, i32> = HashMap::new();
    for i in 0..size {
        *window.entry(sc[i]).or_insert(0) += 1;
    }

    for start in 0..=(sc.len() - size) {
        if start > 0 {
            let leaving = sc[start - 1];
            let remaining = {
                let counter = window.entry(leaving).or_insert(0);
                *counter -= 1;
                *counter
            };
            if remaining == 0 {
                window.remove(&leaving);
            }
            *window.entry(sc[start + size - 1]).or_insert(0) += 1;
        }
        if window == need {
            indices.push(start);
        }
    }
    indices
}

/// Independent oracle: sort every window and compare it with the sorted word.
pub fn find_anagram_indices_by_sorting(w: &str, s: &str) -> Vec<usize> {
    let mut indices: Vec<usize> = Vec::new();
    let wc: Vec<char> = w.chars().collect();
    let sc: Vec<char> = s.chars().collect();
    let size = wc.len();
    if size == 0 || size > sc.len() {
        return indices;
    }
    let mut sorted_w: Vec<char> = wc.clone();
    sorted_w.sort();
    let mut start = 0;
    while start + size <= sc.len() {
        let mut window: Vec<char> = sc[start..start + size].to_vec();
        window.sort();
        if window == sorted_w {
            indices.push(start);
        }
        start += 1;
    }
    indices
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

    let ws: Vec<&str> = vec!["ab", "aa", "abc", "", "a", "abc", "ab"];
    let ss: Vec<&str> = vec!["abxaba", "aaaa", "ab", "abc", "", "cbaebabacd", "abab"];
    let expecteds: Vec<Vec<usize>> = vec![
        vec![0, 3, 4],
        vec![0, 1, 2], // overlapping matches
        vec![],        // W longer than S
        vec![],
        vec![],
        vec![0, 6],
        vec![0, 1, 2],
    ];

    let mut number: u32 = 0;
    for i in 0..ws.len() {
        number += 1;
        let result = find_anagram_indices(ws[i], ss[i]);
        t.check(
            number,
            result == expecteds[i],
            &format!(
                "W=\"{}\", S=\"{}\" | Expected: {:?}, Got: {:?}",
                ws[i], ss[i], expecteds[i], result
            ),
        );
    }

    // Extra (Java): seeded random strings match the sort-every-window oracle.
    number += 1;
    let mut rng = Rng::new(33);
    let mut bad: u32 = 0;
    for _round in 0..1000 {
        let mut w = String::new();
        let mut s = String::new();
        let wl = rng.next_int(5);
        let sl = rng.next_int(16);
        for _i in 0..wl {
            w.push((b'a' + rng.next_int(3) as u8) as char);
        }
        for _i in 0..sl {
            s.push((b'a' + rng.next_int(3) as u8) as char);
        }
        if find_anagram_indices(&w, &s) != find_anagram_indices_by_sorting(&w, &s) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("1000 seeded random strings match sorting every window | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
