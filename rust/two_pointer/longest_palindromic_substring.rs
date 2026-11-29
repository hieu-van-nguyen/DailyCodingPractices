// This problem was asked by Amazon.
//
// Given a string, find the longest palindromic contiguous substring. If
// there are more than one with the maximum length, return any one.
//
// For example, the longest palindromic substring of "aabcdcb" is "bcdcb".
// The longest palindromic substring of "bananas" is "anana".

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Expand around center: every palindrome has either a single character center (odd length) or a gap between
/// two characters as its center (even length). Trying both kinds of center for every position and growing
/// outward with two pointers while characters match finds the longest palindrome without the O(n^2) space a
/// full DP table would need. An empty string gives "". Characters are compared as chars (code points).
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(1) (excluding the returned substring and the char buffer)
pub fn longest_palindromic_substring(s: &str) -> String {
    let chars: Vec<char> = s.chars().collect();
    if chars.is_empty() {
        return String::new();
    }

    let mut start: i64 = 0;
    let mut end: i64 = 0;

    for i in 0..chars.len() {
        let center: i64 = i as i64;
        let (odd_start, odd_end) = expand(&chars, center, center);
        if odd_end - odd_start > end - start {
            start = odd_start;
            end = odd_end;
        }

        let (even_start, even_end) = expand(&chars, center, center + 1);
        if even_end - even_start > end - start {
            start = even_start;
            end = even_end;
        }
    }

    chars[(start as usize)..((end + 1) as usize)].iter().collect()
}

/// Like `longest_palindromic_substring`, but takes an optional string: `None` (Java's null) gives "".
pub fn longest_palindromic_substring_opt(s: Option<&str>) -> String {
    match s {
        Some(text) => longest_palindromic_substring(text),
        None => String::new(),
    }
}

/// Grows outward from (left, right) while the characters match; returns the last valid bounds.
fn expand(chars: &[char], left: i64, right: i64) -> (i64, i64) {
    let mut l: i64 = left;
    let mut r: i64 = right;
    while l >= 0 && r < chars.len() as i64 && chars[l as usize] == chars[r as usize] {
        l -= 1;
        r += 1;
    }
    (l + 1, r - 1)
}

/// Independent oracle: length of the longest palindromic substring by checking every substring.
pub fn longest_palindrome_length_brute_force(s: &str) -> usize {
    let chars: Vec<char> = s.chars().collect();
    let mut best: usize = 0;
    for i in 0..chars.len() {
        for j in i..chars.len() {
            if j - i + 1 > best {
                let piece: String = chars[i..(j + 1)].iter().collect();
                if is_palindrome(&piece) {
                    best = j - i + 1;
                }
            }
        }
    }
    best
}

fn is_palindrome(s: &str) -> bool {
    let chars: Vec<char> = s.chars().collect();
    let mut reversed: Vec<char> = chars.clone();
    reversed.reverse();
    reversed == chars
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

    let cases: Vec<(&str, &str)> = vec![
        ("aabcdcb", "bcdcb"),
        ("bananas", "anana"),
        ("", ""),
        ("a", "a"),
        ("aa", "aa"),
        ("ab", "a"), // any single character is a valid longest palindrome
        ("racecar", "racecar"),
    ];

    let mut number: u32 = 0;
    for (s, expected_one_option) in cases.iter() {
        number += 1;
        let result: String = longest_palindromic_substring(s);
        let result_len: usize = result.chars().count();
        let expected_len: usize = expected_one_option.chars().count();
        let ok: bool = is_palindrome(&result) && result_len == expected_len && s.contains(result.as_str());
        t.check(
            number,
            ok,
            &format!(
                "Input: \"{}\" | Got: \"{}\" (len {}, expected len {})",
                s, result, result_len, expected_len
            ),
        );
    }

    // Extra (Java): random strings over a tiny alphabet against the every-substring oracle; None gives "".
    number += 1;
    let mut rng = Rng::new(5);
    let letters: Vec<char> = vec!['a', 'b', 'c'];
    let mut bad: u32 = 0;
    for _round in 0..500 {
        let mut s = String::new();
        let length: usize = rng.next_int(20) as usize;
        for _i in 0..length {
            let idx: usize = rng.next_int(3) as usize;
            s.push(letters[idx]);
        }
        let result: String = longest_palindromic_substring(&s);
        if !is_palindrome(&result)
            || !s.contains(result.as_str())
            || result.chars().count() != longest_palindrome_length_brute_force(&s)
        {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0 && longest_palindromic_substring_opt(None).is_empty(),
        &format!(
            "500 seeded random strings match the every-substring oracle; None gives \"\" | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
