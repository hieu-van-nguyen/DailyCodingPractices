// This problem was asked by Google.
//
// Given a string, return the length of the longest palindromic subsequence in the string.
//
// For example, given the following string:
//
// MAPTPTMTPA
// Return 7, since the longest palindromic subsequence in the string is APTMTPA. Recall that a subsequence of a string does not have to be contiguous!
//
// Your algorithm should run in O(n^2) time and space.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::max;

/// Fills the interval table: best[i][j] is the longest palindromic subsequence length of s[i..=j].
fn build_table(s: &[char]) -> Vec<Vec<i32>> {
    let n = s.len();
    let mut best: Vec<Vec<i32>> = vec![vec![0; n]; n];
    for i in (0..n).rev() {
        best[i][i] = 1;
        for j in (i + 1)..n {
            if s[i] == s[j] {
                let inside = if i + 1 <= j - 1 { best[i + 1][j - 1] } else { 0 };
                best[i][j] = 2 + inside;
            } else {
                best[i][j] = max(best[i + 1][j], best[i][j - 1]);
            }
        }
    }
    best
}

/// Interval DP. best[i][j] is the length of the longest palindromic subsequence of s[i..=j]:
/// - i == j: 1 (a single character);
/// - s[i] == s[j]: 2 + best[i+1][j-1] (both ends can wrap the best palindrome of the inside);
/// - otherwise: max(best[i+1][j], best[i][j-1]) (drop one end).
///
/// An empty inside counts as 0. Rows are filled from the bottom (i going down from n-1) so the cells needed
/// are always ready; the answer is best[0][n-1]. An empty string gives 0. The string is compared by chars
/// (Unicode scalar values; the Java compared UTF-16 code units).
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(n^2)
pub fn longest_palindromic_subsequence(s: &str) -> i32 {
    let chars: Vec<char> = s.chars().collect();
    let n = chars.len();
    if n == 0 {
        return 0;
    }
    build_table(&chars)[0][n - 1]
}

/// The same DP, then walk the table from the outer corner to recover one longest palindromic subsequence itself.
pub fn palindromic_subsequence(s: &str) -> String {
    let chars: Vec<char> = s.chars().collect();
    let n = chars.len();
    if n == 0 {
        return String::new();
    }
    let best = build_table(&chars);
    let mut left: Vec<char> = Vec::new();
    let mut right: Vec<char> = Vec::new();
    let mut i: usize = 0;
    let mut j: usize = n - 1;
    while i <= j {
        if i == j {
            left.push(chars[i]);
            break;
        }
        if chars[i] == chars[j] {
            left.push(chars[i]);
            right.push(chars[j]);
            i += 1;
            j -= 1;
        } else if best[i + 1][j] >= best[i][j - 1] {
            i += 1;
        } else {
            j -= 1;
        }
    }
    right.reverse();
    left.extend(right.into_iter());
    left.into_iter().collect::<String>()
}

/// Independent oracle: a longest palindromic subsequence is a longest common subsequence of s and its reverse.
pub fn longest_palindromic_subsequence_by_lcs(s: &str) -> i32 {
    let chars: Vec<char> = s.chars().collect();
    let n = chars.len();
    let mut reverse: Vec<char> = chars.clone();
    reverse.reverse();
    let mut previous: Vec<i32> = vec![0; n + 1];
    for a in 0..n {
        let mut current: Vec<i32> = vec![0; n + 1];
        for j in 1..=n {
            current[j] = if chars[a] == reverse[j - 1] {
                previous[j - 1] + 1
            } else {
                max(previous[j], current[j - 1])
            };
        }
        previous = current;
    }
    previous[n]
}

/// Second oracle for short strings (at most 30 characters): test every subsequence.
pub fn longest_palindromic_subsequence_by_brute_force(s: &str) -> Result<i32, String> {
    let chars: Vec<char> = s.chars().collect();
    let n = chars.len();
    if n > 30 {
        return Err("brute force is only meant for short strings".to_string());
    }
    let mut best: i32 = 0;
    let limit: u32 = 1u32 << n;
    let mut mask: u32 = 0;
    while mask < limit {
        let mut piece: Vec<char> = Vec::new();
        for i in 0..n {
            if (mask >> i) & 1 == 1 {
                piece.push(chars[i]);
            }
        }
        if is_palindrome_chars(&piece) {
            best = max(best, piece.len() as i32);
        }
        mask += 1;
    }
    Ok(best)
}

fn is_palindrome_chars(text: &[char]) -> bool {
    let len = text.len();
    for i in 0..(len / 2) {
        if text[i] != text[len - 1 - i] {
            return false;
        }
    }
    true
}

pub fn is_palindrome(text: &str) -> bool {
    let chars: Vec<char> = text.chars().collect();
    is_palindrome_chars(&chars)
}

pub fn is_subsequence(candidate: &str, s: &str) -> bool {
    let cand: Vec<char> = candidate.chars().collect();
    let chars: Vec<char> = s.chars().collect();
    let mut pos: usize = 0;
    let mut i: usize = 0;
    while i < chars.len() && pos < cand.len() {
        if chars[i] == cand[pos] {
            pos += 1;
        }
        i += 1;
    }
    pos == cand.len()
}

// --- Test Suite ---

/// java.util.Random (48-bit LCG) so the seeded tests see the same stream as the Java.
struct JavaRandom {
    seed: u64,
}

impl JavaRandom {
    fn new(seed: i64) -> JavaRandom {
        JavaRandom { seed: ((seed as u64) ^ 0x5DEECE66D) & ((1u64 << 48) - 1) }
    }

    fn next(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D).wrapping_add(0xB) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if bound & (-bound) == bound {
            return (((bound as i64) * (self.next(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next(31);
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

fn random_string(rng: &mut JavaRandom, alphabet: &str, length: usize) -> String {
    let a: Vec<char> = alphabet.chars().collect();
    let mut sb = String::new();
    for _ in 0..length {
        let idx = rng.next_int(a.len() as i32) as usize;
        sb.push(a[idx]);
    }
    sb
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result = longest_palindromic_subsequence("MAPTPTMTPA");
    t.check(1, result == 7, &format!("prompt example | Expected: 7, Got: {}", result));

    let palindrome = palindromic_subsequence("MAPTPTMTPA");
    t.check(
        2,
        palindrome.chars().count() == 7 && is_palindrome(&palindrome) && is_subsequence(&palindrome, "MAPTPTMTPA"),
        &format!("a 7-letter palindromic subsequence is recovered (the prompt shows APTMTPA) | Got: {}", palindrome),
    );

    let texts: [&str; 12] = ["", "a", "ab", "aa", "aba", "abcba", "abcd", "bbbab", "cbbd", "character", "agbdba", "aaaa"];
    let expecteds: [i32; 12] = [0, 1, 1, 2, 3, 5, 1, 4, 2, 5, 5, 4];
    let mut test_number: u32 = 2;
    for i in 0..texts.len() {
        test_number += 1;
        result = longest_palindromic_subsequence(texts[i]);
        t.check(
            test_number,
            result == expecteds[i] && expecteds[i] == longest_palindromic_subsequence_by_lcs(texts[i]),
            &format!("\"{}\" | Expected: {}, Got: {}", texts[i], expecteds[i], result),
        );
    }

    test_number += 1;
    let mut rng = JavaRandom::new(196);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..1500 {
        let len = rng.next_int(13) as usize;
        let text = random_string(&mut rng, "abcd", len);
        let length = longest_palindromic_subsequence(&text);
        let built = palindromic_subsequence(&text);
        let brute = longest_palindromic_subsequence_by_brute_force(&text).unwrap_or(-1);
        if length != brute
            || length != longest_palindromic_subsequence_by_lcs(&text)
            || built.chars().count() as i32 != length
            || !is_palindrome(&built)
            || !is_subsequence(&built, &text)
        {
            bad.push(text);
        }
    }
    let shown = &bad[..std::cmp::min(3, bad.len())];
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "1500 seeded random strings: the length equals brute force and the LCS-with-reverse method, and the recovered string is a real palindromic subsequence of that length | Bad: {:?}",
            shown
        ),
    );

    test_number += 1;
    let text = random_string(&mut rng, "abc", 1500);
    t.check(
        test_number,
        longest_palindromic_subsequence(&text) == longest_palindromic_subsequence_by_lcs(&text),
        "a 1500-character string (2.25 million table cells) agrees with the LCS method",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
