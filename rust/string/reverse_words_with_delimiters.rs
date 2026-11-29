// This problem was asked by Facebook.
//
// Given a string and a set of delimiters, reverse the words in the string
// while maintaining the relative order of the delimiters. For example,
// given "hello/world:here", return "here/world:hello"
//
// Follow-up: Does your solution work for the following cases:
// "hello/world:here/", "hello//world:here"

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

struct Token {
    is_delimiter: bool,
    text: String,
}

/// Split the string into alternating tokens: runs of word characters and runs of delimiter characters (a run
/// of several consecutive delimiters is one token, so "//" is kept intact). Then reverse only the
/// word tokens and write them back into the word slots, leaving every delimiter token exactly where
/// it was. Leading and trailing delimiters are just delimiter tokens at the ends, so they survive too.
///
/// Characters are handled as Unicode code points (Rust `char`), like Python's str.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn reverse_words_keep_delimiters(s: &str, delimiters: &str) -> String {
    let delimiter_set: HashSet<char> = delimiters.chars().collect();

    let mut tokens: Vec<Token> = Vec::new();
    let mut run = String::new();
    let mut run_is_delimiter = false;
    for cp in s.chars() {
        let is_delimiter = delimiter_set.contains(&cp);
        if !run.is_empty() && is_delimiter != run_is_delimiter {
            tokens.push(Token {
                is_delimiter: run_is_delimiter,
                text: run.clone(),
            });
            run.clear();
        }
        run_is_delimiter = is_delimiter;
        run.push(cp);
    }
    if !run.is_empty() {
        tokens.push(Token {
            is_delimiter: run_is_delimiter,
            text: run.clone(),
        });
    }

    let mut words: Vec<String> = Vec::new();
    for token in tokens.iter() {
        if !token.is_delimiter {
            words.push(token.text.clone());
        }
    }

    let mut out = String::new();
    let mut next_word: usize = words.len();
    for token in tokens.iter() {
        if token.is_delimiter {
            out.push_str(&token.text);
        } else {
            next_word -= 1;
            out.push_str(&words[next_word]);
        }
    }
    out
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

fn main() {
    let mut t = Tester { failures: 0 };

    let test_cases: Vec<(&str, &str, &str)> = vec![
        ("hello/world:here", "/:", "here/world:hello"),
        ("hello/world:here/", "/:", "here/world:hello/"), // trailing delimiter
        ("hello//world:here", "/:", "here//world:hello"), // consecutive delimiters
        ("/hello:world", "/:", "/world:hello"),           // leading delimiter
        ("", "/:", ""),
        ("abc", "/:", "abc"), // no delimiters at all
        ("//", "/:", "//"),   // only delimiters
        ("a b,c", " ,", "c b,a"),
    ];

    for i in 0..test_cases.len() {
        let tc = test_cases[i];
        let result = reverse_words_keep_delimiters(tc.0, tc.1);
        t.check(
            (i + 1) as u32,
            result == tc.2,
            &format!(
                "s=\"{}\", delimiters=\"{}\" | Expected: \"{}\", Got: \"{}\"",
                tc.0, tc.1, tc.2, result
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
