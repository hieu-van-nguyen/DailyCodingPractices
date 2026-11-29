// This problem was asked by Nvidia.
//
// Find the maximum of two numbers without using any if-else statements,
// branching, or direct comparisons

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// The sign of the difference selects the answer. With diff = a - b, shifting diff right by 63 (arithmetic
/// shift) leaves only the sign: -1 (all 1-bits) when diff is negative, 0 otherwise. ANDing diff with that mask
/// gives diff when a < b and 0 when a >= b, so `a - (diff & mask)` is a - (a - b) = b when a < b, and a
/// otherwise. No if, no comparison operator, no branching.
///
/// Overflow: i32 values are widened to i64 before subtracting, so diff is exact for every pair of i32 values.
/// For larger values use the i128 overload.
///
/// Time Complexity: O(1)
/// Space Complexity: O(1)
pub fn max_of_two(a: i32, b: i32) -> i32 {
    let diff: i64 = (a as i64) - (b as i64);
    let sign_mask: i64 = diff >> 63;
    ((a as i64) - (diff & sign_mask)) as i32
}

/// The same trick for wide integers of any sign (i128 replaces the Java BigInteger; a - b must fit in an
/// i128). Shifting diff right by 127 leaves only the sign (-1 when diff is negative, 0 otherwise).
///
/// Time Complexity: O(1)
/// Space Complexity: O(1)
pub fn max_of_two_big(a: i128, b: i128) -> i128 {
    let diff: i128 = a - b;
    let sign_mask: i128 = diff >> 127;
    a - (diff & sign_mask)
}

/// The mirror image: `b + (diff & mask)` is a when a < b and b otherwise.
pub fn min_of_two(a: i32, b: i32) -> i32 {
    let diff: i64 = (a as i64) - (b as i64);
    let sign_mask: i64 = diff >> 63;
    ((b as i64) + (diff & sign_mask)) as i32
}

pub fn min_of_two_big(a: i128, b: i128) -> i128 {
    let diff: i128 = a - b;
    let sign_mask: i128 = diff >> 127;
    b + (diff & sign_mask)
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!(
            "Test {}: {} | {}",
            number,
            if ok { "PASS" } else { "FAIL" },
            description
        );
        if !ok {
            self.failures += 1;
        }
    }
}

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        (self.next_u64() % (bound as u64)) as u32
    }
}

/// Removes line comments and string literals from a code fragment (the fragment has no quote characters
/// outside string literals and no block comments).
fn strip_comments_and_strings(code: &str) -> String {
    let chars: Vec<char> = code.chars().collect();
    let mut out = String::new();
    let mut i: usize = 0;
    while i < chars.len() {
        let c: char = chars[i];
        if c == '/' && i + 1 < chars.len() && chars[i + 1] == '/' {
            // line comment: skip to end of line
            while i < chars.len() && chars[i] != '\n' {
                i += 1;
            }
            out.push(' ');
        } else if c == '\u{22}' {
            // string literal: skip to the closing quote, honouring backslash escapes
            i += 1;
            while i < chars.len() && chars[i] != '\u{22}' {
                if chars[i] == '\\' {
                    i += 1;
                }
                i += 1;
            }
            i += 1;
            out.push_str("\u{22}\u{22}");
        } else {
            out.push(c);
            i += 1;
        }
    }
    out
}

/// Bodies (text between the braces) of every function whose declaration starts with the given marker.
fn function_bodies(source: &str, marker: &str) -> Vec<String> {
    let mut bodies: Vec<String> = Vec::new();
    let bytes: &[u8] = source.as_bytes();
    let mut search_from: usize = 0;
    while let Some(rel) = source[search_from..].find(marker) {
        let start: usize = search_from + rel;
        let after: usize = start + marker.len();
        search_from = after;
        let open: usize = match source[after..].find('{') {
            Some(p) => after + p,
            None => break,
        };
        let mut depth: i32 = 0;
        let mut i: usize = open;
        while i < bytes.len() {
            if bytes[i] == b'{' {
                depth += 1;
            } else if bytes[i] == b'}' {
                depth -= 1;
                if depth == 0 {
                    break;
                }
            }
            i += 1;
        }
        bodies.push(strip_comments_and_strings(&source[open + 1..i]));
    }
    bodies
}

fn is_word_char(c: char) -> bool {
    c.is_alphanumeric() || c == '_'
}

/// Finds forbidden words (if, else, while, for, loop, match, cmp, max, min, signum, abs, ...) and the
/// operators ? == != <= >= && || and a lone < or > (not part of << >> -> =>) in a code fragment.
fn find_forbidden(body: &str) -> Vec<String> {
    let mut found: Vec<String> = Vec::new();
    let words: [&str; 13] = [
        "if", "else", "while", "for", "loop", "match", "cmp", "partial_cmp", "max", "min", "signum", "abs", "clamp",
    ];
    let chars: Vec<char> = body.chars().collect();
    let n: usize = chars.len();

    // words
    let mut i: usize = 0;
    while i < n {
        if is_word_char(chars[i]) {
            let mut j: usize = i;
            let mut word = String::new();
            while j < n && is_word_char(chars[j]) {
                word.push(chars[j]);
                j += 1;
            }
            for w in words.iter() {
                if word == *w {
                    found.push(word.clone());
                }
            }
            i = j;
        } else {
            i += 1;
        }
    }

    // operators
    let mut k: usize = 0;
    while k < n {
        let c: char = chars[k];
        let prev: char = if k > 0 { chars[k - 1] } else { ' ' };
        let next: char = if k + 1 < n { chars[k + 1] } else { ' ' };
        if c == '?' {
            found.push("?".to_string());
        } else if (c == '=' && next == '=') || (c == '!' && next == '=') {
            found.push(format!("{}{}", c, next));
        } else if (c == '<' && next == '=') || (c == '>' && next == '=') {
            found.push(format!("{}{}", c, next));
        } else if (c == '&' && next == '&') || (c == '|' && next == '|') {
            found.push(format!("{}{}", c, next));
        } else if c == '<' && prev != '<' && next != '<' && next != '=' {
            found.push("<".to_string());
        } else if c == '>' && prev != '>' && prev != '-' && prev != '=' && next != '>' && next != '=' {
            found.push(">".to_string());
        }
        k += 1;
    }
    found
}

fn main() {
    let mut t = Tester { failures: 0 };

    let test_cases: [(i32, i32, i32); 8] = [
        (3, 7, 7),
        (7, 3, 7),
        (5, 5, 5),
        (0, 0, 0),
        (-1, 1, 1),
        (-5, -9, -5),
        (-9, -5, -5),
        (0, -1, 0),
    ];

    let mut number: u32 = 0;
    for tc in test_cases.iter() {
        number += 1;
        let result: i32 = max_of_two(tc.0, tc.1);
        let same: bool = max_of_two_big(tc.0 as i128, tc.1 as i128) == (tc.2 as i128);
        t.check(
            number,
            result == tc.2 && same,
            &format!("max({}, {}) | Expected: {}, Got: {}", tc.0, tc.1, tc.2, result),
        );
    }

    let thirty: i128 = 10i128.pow(30);
    number += 1;
    let mut big_result: i128 = max_of_two_big(thirty, thirty + 1);
    t.check(
        number,
        big_result == thirty + 1,
        &format!("max(10^30, 10^30 + 1) | Expected: {}, Got: {}", thirty + 1, big_result),
    );
    number += 1;
    big_result = max_of_two_big(-thirty, -thirty - 1);
    t.check(
        number,
        big_result == -thirty,
        &format!("max(-10^30, -10^30 - 1) | Expected: {}, Got: {}", -thirty, big_result),
    );

    number += 1;
    let mut rng = Rng(67);
    let mut bad: Vec<String> = Vec::new();
    for round in 0..20000 {
        let a: i32 = (rng.next_int(2_000_001) as i32) - 1_000_000;
        let b: i32 = (rng.next_int(2_000_001) as i32) - 1_000_000;
        let big_a: i128 = a as i128;
        let big_b: i128 = b as i128;
        if max_of_two(a, b) != a.max(b)
            || min_of_two(a, b) != a.min(b)
            || max_of_two_big(big_a, big_b) != big_a.max(big_b)
            || min_of_two_big(big_a, big_b) != big_a.min(big_b)
        {
            bad.push(format!("({}, {})", a, b));
        }
    }
    let bad_head: Vec<String> = bad.iter().take(3).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "20000 seeded random pairs agree with the built-in max and min | Bad: {:?}",
            bad_head
        ),
    );

    // Java-specific: extremes of the int range, where a - b overflows i32 (the i64 widening handles it).
    number += 1;
    let extremes: [i32; 7] = [i32::MIN, i32::MIN + 1, -1, 0, 1, i32::MAX - 1, i32::MAX];
    let mut extremes_ok = true;
    for &a in extremes.iter() {
        for &b in extremes.iter() {
            extremes_ok &= max_of_two(a, b) == a.max(b) && min_of_two(a, b) == a.min(b);
        }
    }
    t.check(
        number,
        extremes_ok,
        "all pairs of i32 extremes (a - b overflows an i32) agree with max and min",
    );

    // Source-scanning test: the file reads its own text via include_str! (the .rs file sits next to this code).
    // The markers are assembled at run time so that this test code never matches its own search text.
    number += 1;
    let source: &str = include_str!("max_without_comparison.rs");
    let marker_small: String = ["pub fn max_of", "_two("].concat();
    let marker_big: String = ["pub fn max_of", "_two_big("].concat();
    let mut bodies: Vec<String> = function_bodies(source, &marker_small);
    let big_bodies: Vec<String> = function_bodies(source, &marker_big);
    for b in big_bodies.iter() {
        bodies.push(b.clone());
    }
    let mut found: Vec<String> = Vec::new();
    for body in bodies.iter() {
        let hits: Vec<String> = find_forbidden(body);
        for h in hits.iter() {
            found.push(h.clone());
        }
    }
    t.check(
        number,
        bodies.len() == 2 && found.is_empty(),
        &format!(
            "the max_of_two bodies ({} found) have no if, conditional expression, comparison, boolean operator or loop | Found: {:?}",
            bodies.len(),
            found
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
