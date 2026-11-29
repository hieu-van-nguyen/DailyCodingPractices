// This problem was asked by Slack.
//
// You are given a string formed by concatenating several words corresponding to
// the integers zero through nine and then anagramming.
//
// For example, the input could be 'niesevehrtfeev', which is an anagram of
// 'threefiveseven'. Note that there can be multiple instances of each integer.
//
// Given this string, return the original integers in sorted order. In the
// example above, this would be 357

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;
use std::collections::HashMap;

pub const WORDS: [&str; 10] = [
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
];

/// (digit, a letter that identifies it among the digits not yet removed).
const DECODE_DIGITS: [usize; 10] = [0, 2, 4, 6, 8, 1, 3, 5, 7, 9];
const DECODE_MARKERS: [char; 10] = [
    'z', 'w', 'u', 'x', 'g', // letters unique to one word
    'o', 'h', 'f', 's', 'i', // unique once the earlier digits are gone
];

/// Each digit is recognised by a letter that no other remaining word has: z only in zero, w only in two,
/// u only in four, x only in six, g only in eight; after those are removed: o only in one, h only in three
/// (eight is gone), f only in five (four is gone), s only in seven (six is gone) and i only in nine
/// (five, six, eight are gone). Count the identifying letter, subtract that many copies of the whole word
/// from the letter counts, and move on. Returns the digits in sorted order as a string
/// ("niesevehrtfeev" -> "357"; the empty string -> "").
///
/// Returns Err if the string is `None`, contains anything but lower-case
/// ASCII letters, or is not an anagram of concatenated digit words (a word's letters cannot be removed, or
/// letters are left over at the end).
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn original_digits(scrambled: Option<&str>) -> Result<String, String> {
    let text: &str = match scrambled {
        Some(s) => s,
        None => return Err("expected a string of lower-case letters".to_string()),
    };
    let mut letters: [i64; 26] = [0; 26];
    for c in text.chars() {
        if c < 'a' || c > 'z' {
            return Err("expected a string of lower-case letters".to_string());
        }
        letters[(c as u8 - b'a') as usize] += 1;
    }
    let mut copies: [i64; 10] = [0; 10];
    for step in 0..DECODE_DIGITS.len() {
        let digit = DECODE_DIGITS[step];
        let times = letters[(DECODE_MARKERS[step] as u8 - b'a') as usize];
        copies[digit] = times;
        for letter in WORDS[digit].chars() {
            let idx = (letter as u8 - b'a') as usize;
            letters[idx] -= times;
            if letters[idx] < 0 {
                return Err("not an anagram of digit words".to_string());
            }
        }
    }
    for &count in letters.iter() {
        if count != 0 {
            return Err("not an anagram of digit words".to_string());
        }
    }
    let mut result = String::new();
    for digit in 0..10usize {
        for _ in 0..copies[digit] {
            result.push((b'0' + digit as u8) as char);
        }
    }
    Ok(result)
}

/// Independent oracle: exhaustive search over how many copies of each word to remove (words tried in
/// increasing digit order), with memoisation on the remaining letter counts. Returns the digit string or
/// `None` when no decomposition exists.
pub fn original_digits_by_search(scrambled: &str) -> Option<String> {
    let mut key_set: BTreeSet<char> = BTreeSet::new();
    for word in WORDS.iter() {
        for c in word.chars() {
            key_set.insert(c);
        }
    }
    for c in scrambled.chars() {
        key_set.insert(c);
    }
    let keys: Vec<char> = key_set.iter().cloned().collect();
    let mut start: Vec<i32> = vec![0; keys.len()];
    for c in scrambled.chars() {
        let idx = keys.iter().position(|&x| x == c).unwrap();
        start[idx] += 1;
    }
    let mut word_counts: Vec<Vec<i32>> = vec![vec![0; keys.len()]; 10];
    for d in 0..10usize {
        for c in WORDS[d].chars() {
            let idx = keys.iter().position(|&x| x == c).unwrap();
            word_counts[d][idx] += 1;
        }
    }
    let mut memo: HashMap<String, Option<String>> = HashMap::new();
    solve(&start, 0, &word_counts, &mut memo)
}

fn solve(
    remaining: &Vec<i32>,
    first_digit: usize,
    word_counts: &Vec<Vec<i32>>,
    memo: &mut HashMap<String, Option<String>>,
) -> Option<String> {
    let mut empty = true;
    for &count in remaining.iter() {
        if count != 0 {
            empty = false;
            break;
        }
    }
    if empty {
        return Some(String::new());
    }
    let memo_key = format!("{:?}|{}", remaining, first_digit);
    if let Some(cached) = memo.get(&memo_key) {
        return cached.clone();
    }
    let mut answer: Option<String> = None;
    for digit in first_digit..10 {
        if answer.is_some() {
            break;
        }
        let mut after: Vec<i32> = vec![0; remaining.len()];
        let mut possible = true;
        for i in 0..remaining.len() {
            after[i] = remaining[i] - word_counts[digit][i];
            if after[i] < 0 {
                possible = false;
                break;
            }
        }
        if !possible {
            continue;
        }
        let rest = solve(&after, digit, word_counts, memo);
        if let Some(r) = rest {
            answer = Some(format!("{}{}", digit, r));
        }
    }
    memo.insert(memo_key, answer.clone());
    answer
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

fn reverse(s: &str) -> String {
    let chars: Vec<char> = s.chars().rev().collect();
    chars.into_iter().collect()
}

fn shuffled_words(rng: &mut Rng, digits: &Vec<usize>) -> String {
    let mut letters: Vec<char> = Vec::new();
    for &d in digits.iter() {
        for c in WORDS[d].chars() {
            letters.push(c);
        }
    }
    // Fisher-Yates shuffle
    let mut i = letters.len();
    while i > 1 {
        let j = rng.next_int(i);
        letters.swap(i - 1, j);
        i -= 1;
    }
    letters.into_iter().collect()
}

fn sorted_digits(digits: &Vec<usize>) -> String {
    let mut sorted: Vec<usize> = digits.clone();
    sorted.sort();
    let mut sb = String::new();
    for d in sorted {
        sb.push_str(&d.to_string());
    }
    sb
}

fn throws_illegal_argument(text: Option<&str>) -> bool {
    original_digits(text).is_err()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: String = original_digits(Some("niesevehrtfeev")).unwrap();
    t.check(
        1,
        result == "357",
        &format!("prompt example: 'niesevehrtfeev' | Expected: 357, Got: {}", result),
    );

    let cases: Vec<(String, String)> = vec![
        ("".to_string(), "".to_string()),
        ("zero".to_string(), "0".to_string()),
        ("orez".to_string(), "0".to_string()),
        ("owt".to_string(), "2".to_string()),
        ("enoowt".to_string(), "12".to_string()),
        ("enin".to_string(), "9".to_string()),
        (reverse("eightnineeight"), "889".to_string()),
        (reverse(&WORDS.join("")), "0123456789".to_string()),
        (reverse("zeroone"), "01".to_string()),
        ("nnnniiee".to_string(), "99".to_string()),
    ];
    let mut number: u32 = 1;
    for c in cases.iter() {
        number += 1;
        let result: String = match original_digits(Some(c.0.as_str())) {
            Ok(r) => r,
            Err(e) => format!("ERR({})", e),
        };
        let oracle: Option<String> = original_digits_by_search(c.0.as_str());
        let ok = result == c.1 && oracle == Some(result.clone());
        t.check(
            number,
            ok,
            &format!("'{}' | Expected: '{}', Got: '{}'", c.0, c.1, result),
        );
    }

    number += 1;
    let mut rng = Rng::new(163);
    let mut bad: u32 = 0;
    let mut seen: BTreeSet<usize> = BTreeSet::new();
    for round in 0..3000 {
        let mut digits: Vec<usize> = Vec::new();
        let count = rng.next_int(13);
        for _ in 0..count {
            digits.push(rng.next_int(10));
        }
        let text = shuffled_words(&mut rng, &digits);
        for &d in digits.iter() {
            seen.insert(d);
        }
        let decoded = original_digits(Some(text.as_str()));
        if decoded != Ok(sorted_digits(&digits)) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0 && seen.len() == 10,
        &format!(
            "3000 seeded random multisets of digit words, shuffled: the sorted digits are recovered | Bad: {}",
            bad
        ),
    );

    number += 1;
    bad = 0;
    for round in 0..600 {
        let mut digits: Vec<usize> = Vec::new();
        let count = 1 + rng.next_int(4);
        for _ in 0..count {
            digits.push(rng.next_int(10));
        }
        let text = shuffled_words(&mut rng, &digits);
        let decoded: Option<String> = original_digits(Some(text.as_str())).ok();
        if decoded != original_digits_by_search(&text) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("600 short cases agree with the exhaustive-search decoder | Bad: {}", bad),
    );

    number += 1;
    let invalid: Vec<&str> = vec![
        "abc", "zer", "zeroo", "onee", "tw", "x", "ninee", "threeon", "ZERO", "ze ro", "0", "zero1",
    ];
    let mut accepted: Vec<&str> = Vec::new();
    let mut agree = true;
    for &text in invalid.iter() {
        if !throws_illegal_argument(Some(text)) {
            accepted.push(text);
        }
        if text.chars().all(|ch| ch >= 'a' && ch <= 'z') {
            agree &= original_digits_by_search(text).is_none();
        }
    }
    t.check(
        number,
        accepted.is_empty() && agree,
        &format!(
            "strings that are not anagrams of digit words (or not lower-case letters) return an error; the search oracle finds no decomposition for the letter-only ones | Accepted: {:?}",
            accepted
        ),
    );

    number += 1;
    // Python rejects non-string input (None, 357, ['zero']); the nearest equivalents here are None and non-ASCII letters.
    let mut errors: Vec<String> = Vec::new();
    let bad_inputs: Vec<Option<&str>> = vec![None, Some("z\u{e9}ro"), Some("\u{437}ero")];
    for bad_input in bad_inputs.iter() {
        if !throws_illegal_argument(*bad_input) {
            errors.push(format!("{:?}", bad_input));
        }
    }
    t.check(
        number,
        errors.is_empty(),
        &format!("None and non-ASCII input return an error | Accepted: {:?}", errors),
    );

    number += 1;
    let mut text = String::new();
    let mut expected = String::new();
    for d in 0..10usize {
        text.push_str(&WORDS[d].repeat(20_000));
        expected.push_str(&d.to_string().repeat(20_000));
    }
    let big = original_digits(Some(text.as_str()));
    t.check(
        number,
        big == Ok(expected),
        "200000 digit words (about 750000 letters) in linear time",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
