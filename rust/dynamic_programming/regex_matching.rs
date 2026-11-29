// This problem was asked by Facebook.
//
// Implement regular expression matching with the following special
// characters:
//
// - `.` (period) which matches any single character
// - `*` (asterisk) which matches zero or more of the preceding element
//
// That is, implement a function that takes in a string and a valid regular
// expression and returns whether or not the string matches the regular
// expression.
//
// For example, given the regular expression "ra." and the string "ray",
// your function should return true. The same regular expression on the
// string "raymond" should return false.
//
// Given the regular expression ".*at" and the string "chat", your function
// should return true. The same regular expression on the string "chats"
// should return false.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Recursive matcher with memoization on (text_index, pattern_index), matching full-match regex semantics
/// (the whole string must be consumed, for patterns using only literals, '.' and '*') without using a regex
/// library. At each pair of indices: if the next pattern token is followed by '*', we either skip it entirely
/// (zero occurrences) or, if the current text character matches, consume one character of text and stay on
/// the same pattern token (one-or-more occurrences). Otherwise we require a direct match and advance both
/// indices by one.
///
/// Recursion depth is at most about text.len() + pattern.len().
///
/// Time Complexity: O(len(text) * len(pattern)) thanks to memoization.
/// Space Complexity: O(len(text) * len(pattern)) for the memo.
pub fn is_match(text: &str, pattern: &str) -> bool {
    let t: Vec<char> = text.chars().collect();
    let p: Vec<char> = pattern.chars().collect();
    let mut memo: Vec<Vec<Option<bool>>> = vec![vec![None; p.len() + 1]; t.len() + 1];
    match_from(&t, &p, 0, 0, &mut memo)
}

fn matches_char(text: &[char], pattern: &[char], i: usize, j: usize) -> bool {
    i < text.len() && (pattern[j] == text[i] || pattern[j] == '.')
}

fn match_from(
    text: &[char],
    pattern: &[char],
    i: usize,
    j: usize,
    memo: &mut Vec<Vec<Option<bool>>>,
) -> bool {
    if let Some(cached) = memo[i][j] {
        return cached;
    }
    let result: bool;
    if j == pattern.len() {
        result = i == text.len();
    } else if j + 1 < pattern.len() && pattern[j + 1] == '*' {
        result = match_from(text, pattern, i, j + 2, memo)
            || (matches_char(text, pattern, i, j) && match_from(text, pattern, i + 1, j, memo));
    } else {
        result = matches_char(text, pattern, i, j) && match_from(text, pattern, i + 1, j + 1, memo);
    }
    memo[i][j] = Some(result);
    result
}

/// Independent oracle (stands in for java.util.regex full matching): Thompson-style NFA simulation. The
/// pattern is split into tokens (char, starred); the set of live NFA states is advanced one text character
/// at a time.
fn nfa_full_match(text: &str, pattern: &str) -> bool {
    let p: Vec<char> = pattern.chars().collect();
    let mut tokens: Vec<(char, bool)> = Vec::new();
    let mut k: usize = 0;
    while k < p.len() {
        let star = k + 1 < p.len() && p[k + 1] == '*';
        tokens.push((p[k], star));
        k += if star { 2 } else { 1 };
    }
    let n = tokens.len();
    let mut states: Vec<bool> = vec![false; n + 1];
    states[0] = true;
    close_states(&tokens, &mut states);
    for ch in text.chars() {
        let mut next: Vec<bool> = vec![false; n + 1];
        for s in 0..n {
            if states[s] && (tokens[s].0 == ch || tokens[s].0 == '.') {
                if tokens[s].1 {
                    next[s] = true;
                } else {
                    next[s + 1] = true;
                }
            }
        }
        close_states(&tokens, &mut next);
        states = next;
    }
    states[n]
}

fn close_states(tokens: &[(char, bool)], states: &mut Vec<bool>) {
    for s in 0..tokens.len() {
        if states[s] && tokens[s].1 {
            states[s + 1] = true;
        }
    }
}

// --- Test Suite ---

struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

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

fn main() {
    let mut t = Tester { failures: 0 };

    let texts: Vec<&str> = vec![
        "ray",
        "raymond",
        "chat",
        "chats",
        "",
        "",
        "aaa",
        "aab",
        "mississippi",
        "ab",
    ];
    let patterns: Vec<&str> = vec![
        "ra.",
        "ra.",
        ".*at",
        ".*at",
        "",
        "a*",
        "a*",
        "c*a*b",
        "mis*is*p*.",
        ".*",
    ];
    let expected: Vec<bool> = vec![true, false, true, false, true, true, true, true, false, true];
    let mut number: u32 = 0;
    for i in 0..texts.len() {
        number += 1;
        let result = is_match(texts[i], patterns[i]);
        t.check(
            number,
            result == expected[i],
            &format!(
                "text=\"{}\", pattern=\"{}\" | Expected: {}, Got: {}",
                texts[i], patterns[i], expected[i], result
            ),
        );
    }

    // Extra: independent oracle (NFA simulation; java.util.regex is not available) on random valid
    // patterns (literals, '.', 'x*').
    number += 1;
    let mut rng = Rng::new(77);
    let tokens: Vec<char> = vec!['a', 'b', 'c', '.'];
    let mut bad: u32 = 0;
    let mut matched: u32 = 0;
    let mut first_bad: Option<String> = None;
    for _round in 0..3000 {
        let mut pattern = String::new();
        let token_count = rng.next_int(6);
        for _k in 0..token_count {
            pattern.push(tokens[rng.next_int(tokens.len())]);
            if rng.next_int(3) == 0 {
                pattern.push('*');
            }
        }
        let mut text = String::new();
        let length = rng.next_int(8);
        for _k in 0..length {
            text.push((b'a' + rng.next_int(3) as u8) as char);
        }
        let mine = is_match(&text, &pattern);
        let oracle = nfa_full_match(&text, &pattern);
        if oracle {
            matched += 1;
        }
        if mine != oracle {
            bad += 1;
            if first_bad.is_none() {
                first_bad = Some(format!("text={}, pattern={}", text, pattern));
            }
        }
    }
    let first_bad_text: String = match &first_bad {
        Some(s) => format!(" e.g. {}", s),
        None => String::new(),
    };
    t.check(
        number,
        bad == 0 && matched > 300,
        &format!(
            "3000 seeded random texts/patterns match an independent full-match oracle ({} matches) | Bad: {}{}",
            matched, bad, first_bad_text
        ),
    );

    // Extra: the memo keeps pathological patterns polynomial.
    number += 1;
    let long_text: String = "a".repeat(1500);
    let no_match = is_match(&long_text, "a*a*a*a*a*a*a*b");
    let with_b: String = format!("{}b", long_text);
    let yes_match = is_match(&with_b, "a*a*a*a*a*a*a*b");
    t.check(
        number,
        !no_match && yes_match,
        "1500 characters against a*a*a*a*a*a*a*b stays fast (memoized)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
