// This problem was asked by YouTube.
//
// Write a program that computes the length of the longest common
// subsequence of three given strings. For example, given "epidemiologist",
// "refrigeration", and "supercalifragilisticexpialodocious", it should
// return 5, since the longest common subsequence is "eieio"

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp;

/// The two-string LCS recurrence with one more dimension. Let L[i][j][k] be the LCS length of the prefixes
/// a[:i], b[:j], c[:k]:
///
/// ```text
/// if a[i-1] == b[j-1] == c[k-1]:  L[i][j][k] = L[i-1][j-1][k-1] + 1
/// else: the best of dropping the last character of one string:
///       max(L[i-1][j][k], L[i][j-1][k], L[i][j][k-1])
/// ```
///
/// Row i only needs row i - 1, so just two (len(b)+1) x (len(c)+1) layers are kept.
///
/// Time Complexity: O(n * m * p)
/// Space Complexity: O(m * p)
pub fn lcs3_length(a: &str, b: &str, c: &str) -> usize {
    let a: Vec<char> = a.chars().collect();
    let b: Vec<char> = b.chars().collect();
    let c: Vec<char> = c.chars().collect();
    let m: usize = b.len();
    let p: usize = c.len();
    let mut previous: Vec<Vec<usize>> = vec![vec![0; p + 1]; m + 1];
    for i in 1..=a.len() {
        let mut current: Vec<Vec<usize>> = vec![vec![0; p + 1]; m + 1];
        for j in 1..=m {
            for k in 1..=p {
                if a[i - 1] == b[j - 1] && b[j - 1] == c[k - 1] {
                    current[j][k] = previous[j - 1][k - 1] + 1;
                } else {
                    current[j][k] = cmp::max(previous[j][k], cmp::max(current[j - 1][k], current[j][k - 1]));
                }
            }
        }
        previous = current;
    }
    previous[m][p]
}

/// Independent oracle: longest subsequence of the shortest string that is also one of the others (every
/// subset of the shortest string's positions is tried, so the shortest string may have at most 30
/// characters).
pub fn lcs3_brute_force(a: &str, b: &str, c: &str) -> Result<usize, String> {
    let mut sorted: Vec<Vec<char>> = vec![
        a.chars().collect(),
        b.chars().collect(),
        c.chars().collect(),
    ];
    sorted.sort_by_key(|s| s.len());
    let shortest: Vec<char> = sorted[0].clone();
    if shortest.len() > 30 {
        return Err(String::from("the brute-force oracle supports at most 30 characters"));
    }
    let mut best: usize = 0;
    let total_masks: u64 = 1u64 << shortest.len();
    for mask in 1..total_masks {
        let length: usize = mask.count_ones() as usize;
        if length <= best {
            continue;
        }
        let mut candidate: Vec<char> = Vec::new();
        for i in 0..shortest.len() {
            if (mask >> i) & 1 == 1 {
                candidate.push(shortest[i]);
            }
        }
        if is_subsequence(&candidate, &sorted[1]) && is_subsequence(&candidate, &sorted[2]) {
            best = length;
        }
    }
    Ok(best)
}

fn is_subsequence(small: &[char], big: &[char]) -> bool {
    let mut at: usize = 0;
    let mut i: usize = 0;
    while i < big.len() && at < small.len() {
        if big[i] == small[at] {
            at += 1;
        }
        i += 1;
    }
    at == small.len()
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

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: usize = lcs3_length("epidemiologist", "refrigeration", "supercalifragilisticexpialodocious");
    t.check(
        1,
        result == 5,
        &format!("prompt example (eieio) | Expected: 5, Got: {}", result),
    );

    let triples: Vec<(&str, &str, &str)> = vec![
        ("abc", "abc", "abc"),
        ("abc", "def", "ghi"),
        ("", "abc", "abc"),
        ("abcd", "acbd", "abdc"), // "abd" is in all three
        ("aaaa", "aa", "aaa"),
        ("xyz", "xyz", ""),
        ("axbycz", "abc", "aabbcc"),
    ];
    let expected: Vec<usize> = vec![3, 0, 0, 3, 2, 0, 3];
    let mut number: u32 = 1;
    for i in 0..triples.len() {
        number += 1;
        result = lcs3_length(triples[i].0, triples[i].1, triples[i].2);
        t.check(
            number,
            result == expected[i],
            &format!(
                "'{}', '{}', '{}' | Expected: {}, Got: {}",
                triples[i].0, triples[i].1, triples[i].2, expected[i], result
            ),
        );
    }

    number += 1;
    let ok: bool = lcs3_length("abcde", "bdxe", "xbde") == 3
        && lcs3_length("xbde", "abcde", "bdxe") == 3
        && lcs3_length("bdxe", "xbde", "abcde") == 3;
    t.check(number, ok, "argument order does not matter (bde) | Expected: 3");

    number += 1;
    let mut rng = Rng(35);
    let alphabet: Vec<char> = vec!['a', 'b', 'c'];
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..300 {
        let mut strings: Vec<String> = Vec::new();
        for _s in 0..3 {
            let mut sb = String::new();
            let length: usize = rng.next_int(8);
            for _i in 0..length {
                sb.push(alphabet[rng.next_int(3)]);
            }
            strings.push(sb);
        }
        let fast: usize = lcs3_length(&strings[0], &strings[1], &strings[2]);
        let slow: usize = lcs3_brute_force(&strings[0], &strings[1], &strings[2]).unwrap_or(usize::MAX);
        if fast != slow {
            bad.push(strings.join("/"));
        }
    }
    let shown: Vec<String> = bad.iter().take(2).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!("300 seeded random triples match the subsequence-enumeration oracle | Bad: {:?}", shown),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
