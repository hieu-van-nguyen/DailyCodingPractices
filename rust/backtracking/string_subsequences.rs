// This problem was asked by Microsoft.
//
// Given a string, generate all possible subsequences of the string.
//
// For example, given the string xyz, return an array or set with the following strings:
//
// ```
// x
// y
// z
// xy
// xz
// yz
// xyz
// ```
//
// Note that zx is not a valid subsequence since it is not in the order of the given string.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// A subsequence keeps some of the characters in their original order, so it is a choice of positions: for
/// each length 1..n take every combination of that many positions (generated in increasing position order,
/// which preserves the string's order). Results come out by length, then left to right, exactly as listed in
/// the prompt for "xyz".
///
/// The empty subsequence is left out, as in the prompt. When characters repeat ("aab") different position
/// sets can spell the same text, so duplicates are dropped, keeping the first occurrence; the result is the
/// list of DISTINCT non-empty subsequences. A string of n different characters has 2^n - 1 of them, so n
/// beyond about 20 is impractical.
///
/// Time Complexity: O(n * 2^n)
/// Space Complexity: O(n * 2^n) for the result
pub fn subsequences(s: &str) -> Vec<String> {
    let chars: Vec<char> = s.chars().collect();
    let n = chars.len();
    let mut seen: HashSet<String> = HashSet::new();
    let mut ordered: Vec<String> = Vec::new();
    for length in 1..=n {
        let mut positions: Vec<usize> = Vec::new();
        for i in 0..length {
            positions.push(i);
        }
        loop {
            let mut text = String::new();
            for &position in positions.iter() {
                text.push(chars[position]);
            }
            if !seen.contains(&text) {
                seen.insert(text.clone());
                ordered.push(text);
            }

            // advance to the next combination of positions in lexicographic order
            let mut i: i64 = length as i64 - 1;
            while i >= 0 && positions[i as usize] == n - length + (i as usize) {
                i -= 1;
            }
            if i < 0 {
                break;
            }
            let iu = i as usize;
            positions[iu] += 1;
            for j in (iu + 1)..length {
                positions[j] = positions[j - 1] + 1;
            }
        }
    }
    ordered
}

/// Independent oracle: every bitmask over the positions selects one subsequence; collect the distinct
/// non-empty ones as a set. Requires `s.len() <= 30` (otherwise Err).
pub fn subsequences_by_bitmask(s: &str) -> Result<HashSet<String>, String> {
    let chars: Vec<char> = s.chars().collect();
    if chars.len() > 30 {
        return Err("string too long for the bitmask oracle".to_string());
    }
    let mut result: HashSet<String> = HashSet::new();
    let total: u64 = 1u64 << chars.len();
    let mut mask: u64 = 1;
    while mask < total {
        let mut text = String::new();
        for i in 0..chars.len() {
            if (mask >> i) & 1 == 1 {
                text.push(chars[i]);
            }
        }
        result.insert(text);
        mask += 1;
    }
    Ok(result)
}

/// True if candidate's characters appear in s in the same order.
pub fn is_subsequence(candidate: &str, s: &str) -> bool {
    let cand: Vec<char> = candidate.chars().collect();
    let chars: Vec<char> = s.chars().collect();
    let mut next: usize = 0;
    let mut i: usize = 0;
    while i < chars.len() && next < cand.len() {
        if chars[i] == cand[next] {
            next += 1;
        }
        i += 1;
    }
    next == cand.len()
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

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

fn strs(items: &[&str]) -> Vec<String> {
    let mut v: Vec<String> = Vec::new();
    for item in items.iter() {
        v.push(item.to_string());
    }
    v
}

fn main() {
    let mut t = Tester { failures: 0 };

    let result: Vec<String> = subsequences("xyz");
    t.check(
        1,
        result == strs(&["x", "y", "z", "xy", "xz", "yz", "xyz"]),
        &format!("prompt example in the prompt's order | Got: {:?}", result),
    );

    t.check(
        2,
        !result.contains(&"zx".to_string()) && !is_subsequence("zx", "xyz") && is_subsequence("xz", "xyz"),
        "zx is not a subsequence (order matters)",
    );

    let texts: Vec<&str> = vec!["", "a", "ab", "aa", "aab"];
    let expected: Vec<Vec<String>> = vec![
        strs(&[]),
        strs(&["a"]),
        strs(&["a", "b", "ab"]),
        strs(&["a", "aa"]),
        strs(&["a", "b", "aa", "ab", "aab"]),
    ];
    let mut number: u32 = 2;
    for i in 0..texts.len() {
        number += 1;
        let got: Vec<String> = subsequences(texts[i]);
        t.check(
            number,
            got == expected[i],
            &format!("'{}' | Expected: {:?}, Got: {:?}", texts[i], expected[i], got),
        );
    }

    number += 1;
    let mut sizes: Vec<usize> = Vec::new();
    let mut sizes_ok = true;
    let alphabet = "abcdefghij";
    for n in 0..=10usize {
        let size = subsequences(&alphabet[0..n]).len();
        sizes.push(size);
        sizes_ok &= size == (1usize << n) - 1;
    }
    t.check(
        number,
        sizes_ok,
        &format!("n distinct characters give 2^n - 1 subsequences (n = 0..10) | Got: {:?}", sizes),
    );

    number += 1;
    let mut rng = Rng(185);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..500 {
        let mut text = String::new();
        let length = rng.next_int(10);
        for _i in 0..length {
            let idx = rng.next_int(3);
            text.push(b"abc"[idx] as char);
        }
        let subs: Vec<String> = subsequences(&text);
        let sub_set: HashSet<String> = subs.iter().cloned().collect();
        let oracle: HashSet<String> = subsequences_by_bitmask(&text).unwrap_or_default();
        let mut ok = sub_set == oracle && subs.len() == sub_set.len();
        for sub in subs.iter() {
            ok &= is_subsequence(sub, &text);
        }
        if !ok {
            bad.push(text.clone());
        }
    }
    let shown: Vec<String> = bad.iter().take(3).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "500 seeded random strings (many repeated letters): the same set as the bitmask method, no duplicates, and every item is a real subsequence | Bad: {:?}",
            shown
        ),
    );

    number += 1;
    let eight: Vec<String> = subsequences("abcdefgh");
    let mut sorted = true;
    for i in 1..eight.len() {
        sorted &= eight[i - 1].len() <= eight[i].len();
    }
    t.check(number, sorted, "results are ordered by length");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
