// This problem was asked by Epic.
//
// The "look and say" sequence is defined as follows: beginning with the term
// 1, each subsequent term visually describes the digits appearing in the
// previous term. The first few terms are as follows:
//
// 1
// 11
// 21
// 1211
// 111221
//
// As an example, the fourth term is 1211, since the third term consists of
// one 2 and one 1.
//
// Given an integer N, print the Nth term of this sequence.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;
use std::io::Write;

/// Reads a term aloud: each run of equal digits becomes (run length)(digit).
pub fn next_term(term: &str) -> String {
    let chars: Vec<char> = term.chars().collect();
    let mut out = String::new();
    let mut i: usize = 0;
    while i < chars.len() {
        let digit: char = chars[i];
        let mut j: usize = i;
        while j < chars.len() && chars[j] == digit {
            j += 1;
        }
        out.push_str(&(j - i).to_string());
        out.push(digit);
        i = j;
    }
    out
}

/// The 1st term is "1"; each later term is `next_term` of the one before. Returns the Nth term as a
/// string (it grows by about 30% per step, and quickly outgrows any integer type, so a string is the natural
/// type). Returns `Err` for N < 1 (Java IllegalArgumentException).
///
/// Time Complexity: O(total length of all terms up to N), about O(1.3^N)
/// Space Complexity: O(length of the Nth term)
pub fn look_and_say(n: i32) -> Result<String, String> {
    if n < 1 {
        return Err("N must be at least 1".to_string());
    }
    let mut term: String = "1".to_string();
    for _ in 0..(n - 1) {
        term = next_term(&term);
    }
    Ok(term)
}

/// Writes the Nth term followed by a newline to any writer (so a test can capture it).
pub fn write_nth_term<W: Write>(out: &mut W, n: i32) -> Result<(), String> {
    let term: String = look_and_say(n)?;
    writeln!(out, "{}", term).map_err(|e| e.to_string())
}

/// Prints the Nth term, as the prompt asks.
pub fn print_nth_term(n: i32) {
    let stdout = std::io::stdout();
    let mut lock = stdout.lock();
    let _ = write_nth_term(&mut lock, n);
}

/// Independent oracle: the same rewrite done by first splitting the term into maximal runs of one digit
/// (what the regex ((\d)\2*) matches in the Java version) and then rewriting every run.
pub fn look_and_say_by_runs(n: i32) -> String {
    let mut term: String = "1".to_string();
    let mut step: i32 = 0;
    while step < n - 1 {
        let chars: Vec<char> = term.chars().collect();
        let mut runs: Vec<(char, usize)> = Vec::new();
        for c in chars.iter() {
            let extend = match runs.last() {
                Some(last) => last.0 == *c,
                None => false,
            };
            if extend {
                let idx = runs.len() - 1;
                runs[idx].1 += 1;
            } else {
                runs.push((*c, 1));
            }
        }
        let mut next = String::new();
        for run in runs.iter() {
            next.push_str(&run.1.to_string());
            next.push(run.0);
        }
        term = next;
        step += 1;
    }
    term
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

fn las(n: i32) -> String {
    look_and_say(n).unwrap_or_default()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let expected_terms: Vec<&str> =
        vec!["1", "11", "21", "1211", "111221", "312211", "13112221", "1113213211", "31131211131221"];
    for number in 1..=expected_terms.len() {
        let result: String = las(number as i32);
        t.check(
            number as u32,
            result == expected_terms[number - 1],
            &format!("term {} | Expected: {}, Got: {}", number, expected_terms[number - 1], result),
        );
    }

    t.check(10, las(4) == "1211", "prompt: the fourth term is 1211 (one 2, one 1 read off '21')");

    t.check(11, next_term("3322") == "2322", "one run of 3s and one run of 2s: 'two 3s, two 2s'");
    t.check(
        12,
        next_term(&"1".repeat(12)) == "121",
        "a run longer than 9 is written with its full count ('12' then '1')",
    );

    let mut buffer: Vec<u8> = Vec::new();
    let write_ok: bool = write_nth_term(&mut buffer, 5).is_ok();
    let captured: String = String::from_utf8(buffer).unwrap_or_default();
    t.check(13, write_ok && captured == "111221\n", "write_nth_term (print_nth_term) writes the term and a newline");

    let mut bad: Vec<i32> = Vec::new();
    for n in 1..=30 {
        if las(n) != look_and_say_by_runs(n) {
            bad.push(n);
        }
    }
    t.check(14, bad.is_empty(), &format!("terms 1..30 match the run-splitting (regex-style) implementation | Bad: {:?}", bad));

    let expected_lengths: Vec<usize> = vec![1, 2, 2, 4, 6, 6, 8, 10, 14, 20, 26, 34, 46, 62, 78, 102, 134, 176, 226, 302];
    let mut lengths_ok = true;
    let mut lengths = String::new();
    for n in 1..=20 {
        let length: usize = las(n).len();
        lengths.push_str(&length.to_string());
        if n < 20 {
            lengths.push_str(", ");
        }
        lengths_ok = lengths_ok && length == expected_lengths[(n - 1) as usize];
    }
    t.check(15, lengths_ok, &format!("the known term lengths (OEIS A005341) for 1..20 | Got: [{}]", lengths));

    let mut digits: BTreeSet<char> = BTreeSet::new();
    for n in 1..=30 {
        for c in las(n).chars() {
            digits.insert(c);
        }
    }
    let ratio: f64 = las(41).len() as f64 / las(40).len() as f64;
    let digit_strings: Vec<String> = digits.iter().map(|c| c.to_string()).collect();
    let digit_text: String = format!("[{}]", digit_strings.join(", "));
    t.check(
        16,
        digit_text == "[1, 2, 3]" && (ratio - 1.30357726903429).abs() < 0.01,
        &format!(
            "only digits 1, 2, 3 ever occur, and the length ratio approaches Conway's constant 1.3036 | Digits: {}, ratio: {:.4}",
            digit_text, ratio
        ),
    );

    let invalid: Vec<i32> = vec![0, -3];
    for offset in 0..invalid.len() {
        let threw: bool = look_and_say(invalid[offset]).is_err();
        t.check(
            (17 + offset) as u32,
            threw,
            &format!("N={} returns an error (IllegalArgumentException in Java)", invalid[offset]),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
