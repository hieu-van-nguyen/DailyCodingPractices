// This problem was asked by Gusto.
//
// Implement the function `embolden(s, lst)` which takes in a string s and list of substrings lst, and wraps all substrings in s with an HTML bold tag `<b>` and `</b>`.
//
// If two bold tags overlap or are contiguous, they should be merged.
//
// For example, given `s = abcdefg` and `lst = ["bc", "ef"]`, return the string `a<b>bc</b>d<b>ef</b>g`.
//
// Given `s = abcdefg` and `lst = ["bcd", "def"]`, return the string `a<b>bcdef</b>g`, since they overlap

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Mark which characters of s must be bold, then emit one tag pair per run of marked characters:
/// 1. For every substring in lst, find every occurrence in s (overlapping occurrences included: "aa" in
///    "aaa" occurs at 0 and 1) and mark all of its characters.
/// 2. Walk through s; each maximal run of consecutive marked characters becomes `<b>...</b>`.
///    Overlapping substrings and substrings that touch (the end of one right next to the start of the next)
///    form one run, so they are merged automatically, as the prompt requires.
///
/// Empty substrings are ignored. Matching is case sensitive.
///
/// Time Complexity: O(n * m) for m substrings of length up to n (every start position is compared)
/// Space Complexity: O(n)
pub fn embolden(s: &str, lst: &[&str]) -> String {
    let chars: Vec<char> = s.chars().collect();
    let n = chars.len();
    let mut bold: Vec<bool> = vec![false; n];
    for word in lst.iter() {
        let w: Vec<char> = word.chars().collect();
        let m = w.len();
        if m == 0 || m > n {
            continue;
        }
        for start in 0..=(n - m) {
            if chars[start..start + m] == w[..] {
                for i in start..start + m {
                    bold[i] = true;
                }
            }
        }
    }
    let mut pieces = String::new();
    for i in 0..n {
        if bold[i] && (i == 0 || !bold[i - 1]) {
            pieces.push_str("<b>");
        }
        pieces.push(chars[i]);
        if bold[i] && (i == n - 1 || !bold[i + 1]) {
            pieces.push_str("</b>");
        }
    }
    pieces
}

/// Independent oracle: collect [start, end) intervals, merge overlapping or touching ones, then wrap them.
pub fn embolden_by_intervals(s: &str, lst: &[&str]) -> String {
    let chars: Vec<char> = s.chars().collect();
    let n = chars.len();
    let mut intervals: Vec<(usize, usize)> = Vec::new();
    for word in lst.iter() {
        let w: Vec<char> = word.chars().collect();
        let m = w.len();
        if m > 0 && m <= n {
            for i in 0..=(n - m) {
                if chars[i..i + m] == w[..] {
                    intervals.push((i, i + m));
                }
            }
        }
    }
    intervals.sort();
    let mut merged: Vec<(usize, usize)> = Vec::new();
    for iv in intervals.iter() {
        let mut absorbed = false;
        if let Some(last) = merged.last_mut() {
            if iv.0 <= last.1 {
                if iv.1 > last.1 {
                    last.1 = iv.1;
                }
                absorbed = true;
            }
        }
        if !absorbed {
            merged.push((iv.0, iv.1));
        }
    }
    let mut result = String::new();
    let mut position: usize = 0;
    for iv in merged.iter() {
        let before: String = chars[position..iv.0].iter().collect();
        let inside: String = chars[iv.0..iv.1].iter().collect();
        result.push_str(&before);
        result.push_str("<b>");
        result.push_str(&inside);
        result.push_str("</b>");
        position = iv.1;
    }
    let tail: String = chars[position..].iter().collect();
    result.push_str(&tail);
    result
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

/// Small splitmix64 generator (std has no random numbers).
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

fn random_string(rng: &mut Rng, letters: &str, length: usize) -> String {
    let pool: Vec<char> = letters.chars().collect();
    let mut sb = String::new();
    for _ in 0..length {
        let idx = rng.next_int(pool.len());
        sb.push(pool[idx]);
    }
    sb
}

fn main() {
    let mut t = Tester { failures: 0 };

    let strings: Vec<&str> = vec![
        "abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "aaa", "abab", "",
        "Hello hello", "abcabc",
    ];
    let lists: Vec<Vec<&str>> = vec![
        vec!["bc", "ef"],
        vec!["bcd", "def"],
        vec!["bc", "de"], // contiguous: merged
        vec![],
        vec!["xyz"],
        vec![""],
        vec!["abcdefg"],
        vec!["aa"], // overlapping occurrences of one substring
        vec!["ab"],
        vec!["a"],
        vec!["hello"],
        vec!["c", "a"],
    ];
    let expecteds: Vec<&str> = vec![
        "a<b>bc</b>d<b>ef</b>g",
        "a<b>bcdef</b>g",
        "a<b>bcde</b>fg",
        "abcdefg",
        "abcdefg",
        "abcdefg",
        "<b>abcdefg</b>",
        "<b>aaa</b>",
        "<b>abab</b>",
        "",
        "Hello <b>hello</b>",
        "<b>a</b>b<b>ca</b>b<b>c</b>",
    ];
    let mut number: u32 = 0;
    for i in 0..strings.len() {
        number += 1;
        let result = embolden(strings[i], &lists[i]);
        let ok = result == expecteds[i] && result == embolden_by_intervals(strings[i], &lists[i]);
        t.check(
            number,
            ok,
            &format!(
                "s='{}', lst={:?} | Expected: {}, Got: {}",
                strings[i], lists[i], expecteds[i], result
            ),
        );
    }

    number += 1;
    let mut rng = Rng::new(187);
    let mut bad: u32 = 0;
    for round in 0..2000 {
        let len = rng.next_int(15);
        let s = random_string(&mut rng, "abc", len);
        let mut lst: Vec<String> = Vec::new();
        let count = rng.next_int(5);
        for _ in 0..count {
            let wl = rng.next_int(4);
            lst.push(random_string(&mut rng, "abc", wl));
        }
        let refs: Vec<&str> = lst.iter().map(|x| x.as_str()).collect();
        let result = embolden(&s, &refs);
        let stripped = result.replace("<b>", "").replace("</b>", "");
        if result != embolden_by_intervals(&s, &refs) || stripped != s || result.contains("</b><b>") {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "2000 seeded random strings: equals the interval-merge method, the text itself is unchanged, and no </b><b> seam is ever left | Bad: {}",
            bad
        ),
    );

    number += 1;
    let s = "ab".repeat(50_000);
    let result = embolden(&s, &["ab", "ba"]);
    t.check(
        number,
        result == format!("<b>{}</b>", s),
        "100000 characters, overlapping substrings merge into one tag pair",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
