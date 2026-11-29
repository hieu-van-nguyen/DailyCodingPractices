// This problem was asked by Facebook.
//
// On a mysterious island there are creatures known as Quxes which come in
// three colors: red, green, and blue. One power of the Qux is that if two of
// them are standing next to each other, they can transform into a single
// creature of the third color.
//
// Given N Quxes standing in a line, determine the smallest number of them
// remaining after any possible sequence of such transformations.
//
// For example, given the input ['R', 'G', 'B', 'G', 'B'], it is possible to
// end up with a single Qux through the following steps:
//
//         Arrangement       |   Change
// ----------------------------------------
// ['R', 'G', 'B', 'G', 'B'] | (R, G) -> B
// ['B', 'B', 'G', 'B']      | (B, G) -> R
// ['B', 'R', 'B']           | (R, B) -> G
// ['B', 'G']                | (B, G) -> R
// ['R']                     |
//
// (In Rust the line of Quxes is a &str such as "RGBGB", one character per Qux.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeSet, HashMap};

/// Closed form, from one invariant. A transformation changes the three colour counts (R, G, B) by
/// (-1, -1, +1) in some order, so every count flips parity at once: the parities of the three counts always
/// differ from each other in the same pattern. If all three counts have the same parity, that stays true
/// after every move; one Qux left would be parities (1, 0, 0), which is impossible, so at least 2 must
/// remain. Otherwise the line can always be reduced to a single Qux.
/// Therefore, with counts r, g, b:
/// - only one colour present (two counts are 0): nothing can combine, the answer is N;
/// - otherwise, if r, g and b all have the same parity: 2;
/// - otherwise: 1.
///
/// (An empty line has 0.) Characters must be 'R', 'G' or 'B', otherwise `Err`.
///
/// The answers 1 and 2 rely on a constructive argument (a mixed line can always make progress); the tests
/// confirm the whole formula against an exhaustive search of every line of up to 8 Quxes.
///
/// Time Complexity: O(N)
/// Space Complexity: O(1)
pub fn min_quxes_remaining(quxes: &str) -> Result<usize, String> {
    let mut r: usize = 0;
    let mut g: usize = 0;
    let mut b: usize = 0;
    let mut length: usize = 0;
    for c in quxes.chars() {
        match c {
            'R' => r += 1,
            'G' => g += 1,
            'B' => b += 1,
            _ => return Err(String::from("quxes must be 'R', 'G' or 'B'")),
        }
        length += 1;
    }
    let zeros = (if r == 0 { 1 } else { 0 }) + (if g == 0 { 1 } else { 0 }) + (if b == 0 { 1 } else { 0 });
    if zeros >= 2 {
        return Ok(length);
    }
    if r % 2 == g % 2 && g % 2 == b % 2 {
        return Ok(2);
    }
    Ok(1)
}

/// Independent oracle: try every possible sequence of merges (memoised on the arrangement).
pub fn min_quxes_remaining_by_search(quxes: &str) -> usize {
    let mut memo: HashMap<Vec<u8>, usize> = HashMap::new();
    let line: Vec<u8> = quxes.as_bytes().to_vec();
    best(&line, &mut memo)
}

fn third(a: u8, b: u8) -> u8 {
    b'R' + b'G' + b'B' - a - b
}

fn best(line: &[u8], memo: &mut HashMap<Vec<u8>, usize>) -> usize {
    if let Some(&cached) = memo.get(line) {
        return cached;
    }
    let mut smallest: usize = line.len();
    let mut i: usize = 0;
    while i + 1 < line.len() {
        if line[i] != line[i + 1] {
            let mut merged: Vec<u8> = Vec::new();
            merged.extend_from_slice(&line[..i]);
            merged.push(third(line[i], line[i + 1]));
            merged.extend_from_slice(&line[i + 2..]);
            let candidate = best(&merged, memo);
            if candidate < smallest {
                smallest = candidate;
            }
        }
        i += 1;
    }
    memo.insert(line.to_vec(), smallest);
    smallest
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

/// Small deterministic generator (splitmix64) standing in for java.util.Random.
struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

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

/// Every string over R, G, B of the given length.
fn all_lines(prefix: &mut Vec<u8>, length: usize, out: &mut Vec<String>) {
    if prefix.len() == length {
        out.push(String::from_utf8(prefix.clone()).unwrap());
        return;
    }
    for c in [b'R', b'G', b'B'] {
        prefix.push(c);
        all_lines(prefix, length, out);
        prefix.pop();
    }
}

fn first_three(bad: &[String]) -> Vec<String> {
    let n = if bad.len() < 3 { bad.len() } else { 3 };
    bad[..n].to_vec()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: usize = min_quxes_remaining("RGBGB").unwrap();
    t.check(
        1,
        result == 1,
        &format!("prompt example reduces to a single Qux | Expected: 1, Got: {}", result),
    );

    let lines: Vec<&str> = vec!["", "R", "RRR", "RG", "RGB", "RRGG", "RRG", "RRGGBB", "RGG"];
    let expected: Vec<usize> = vec![0, 1, 3, 1, 2, 2, 1, 2, 1];
    let mut number: u32 = 1;
    for i in 0..lines.len() {
        number += 1;
        result = min_quxes_remaining(lines[i]).unwrap();
        let oracle = min_quxes_remaining_by_search(lines[i]);
        t.check(
            number,
            result == expected[i] && expected[i] == oracle,
            &format!(
                "{} | Expected: {}, Got: {}, search says: {}",
                if lines[i].is_empty() { "(empty)" } else { lines[i] },
                expected[i],
                result,
                oracle
            ),
        );
    }

    number += 1;
    let mut bad: Vec<String> = Vec::new();
    let mut total: usize = 0;
    for length in 0..=8usize {
        let mut all: Vec<String> = Vec::new();
        let mut prefix: Vec<u8> = Vec::new();
        all_lines(&mut prefix, length, &mut all);
        for line in &all {
            total += 1;
            if min_quxes_remaining(line).unwrap() != min_quxes_remaining_by_search(line) {
                bad.push(line.clone());
            }
        }
    }
    t.check(
        number,
        bad.is_empty() && total == 9841,
        &format!(
            "all {} lines of 0-8 Quxes match exhaustive search | Bad: {:?}",
            total,
            first_three(&bad)
        ),
    );

    number += 1;
    let mut rng = Rng::new(110);
    bad = Vec::new();
    let colours: [char; 3] = ['R', 'G', 'B'];
    for round in 0..60 {
        let mut line = String::new();
        let length = 9 + rng.next_int(3);
        for _ in 0..length {
            line.push(colours[rng.next_int(3)]);
        }
        if min_quxes_remaining(&line).unwrap() != min_quxes_remaining_by_search(&line) {
            bad.push(line.clone());
        }
    }
    t.check(
        number,
        bad.is_empty(),
        &format!("60 seeded random lines of 9-11 Quxes also match | Bad: {:?}", first_three(&bad)),
    );

    number += 1;
    let mut sixes: Vec<String> = Vec::new();
    let mut prefix6: Vec<u8> = Vec::new();
    all_lines(&mut prefix6, 6, &mut sixes);
    let mut results: BTreeSet<usize> = BTreeSet::new();
    for line in &sixes {
        results.insert(min_quxes_remaining(line).unwrap());
    }
    let mut wanted: BTreeSet<usize> = BTreeSet::new();
    wanted.insert(1);
    wanted.insert(2);
    wanted.insert(6);
    t.check(
        number,
        results == wanted,
        &format!("on 6 Quxes the answers 1, 2 and 6 all occur | Got: {:?}", results),
    );

    number += 1;
    match min_quxes_remaining("RX") {
        Ok(_) => t.check(number, false, "colour 'X' | Expected: an error (Err)"),
        Err(_) => t.check(number, true, "an unknown colour is rejected (Err)"),
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
