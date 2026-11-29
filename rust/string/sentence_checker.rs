// This problem was asked by Nest.
//
// Create a basic sentence checker that takes in a stream of characters and
// determines whether they form valid sentences. If a sentence is valid, the
// program should print it out.
//
// We can consider a sentence valid if it conforms to the following rules:
//
// The sentence must start with a capital letter, followed by a lowercase
// letter or a space.
// All other characters must be lowercase letters, separators (,,;,:) or
// terminal marks (.,?,!, and the interrobang U+203D).
// There must be a single space between each word.
// The sentence must end with a terminal mark immediately following a word.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::Cell;
use std::io::Write;
use std::rc::Rc;

/// Terminal marks: . ? ! and the interrobang U+203D.
fn is_terminal(c: char) -> bool {
    c == '.' || c == '?' || c == '!' || c == '\u{203D}'
}

/// Separators: , ; :
fn is_separator(c: char) -> bool {
    c == ',' || c == ';' || c == ':'
}

fn is_lower(c: char) -> bool {
    c >= 'a' && c <= 'z'
}

/// Python's str.isspace() equivalent for the characters that matter here (Java: isWhitespace || isSpaceChar
/// || U+0085; Rust's is_whitespace covers all of those except the ASCII separators U+001C..U+001F).
fn is_space(c: char) -> bool {
    c.is_whitespace() || (c >= '\u{1C}' && c <= '\u{1F}')
}

/// The grammar `[A-Z](?:[a-z]+|(?= ))(?:[,;:]? [a-z]+)*[.?!U+203D]` as an independent oracle for
/// `is_valid_sentence` (std has no regex engine, so this is a small backtracking matcher that tries every
/// way of splitting the text, exactly like a regex would): a capital letter that is followed by lowercase
/// letters, or by a space when it is a one-letter word; then any number of (optional separator, single
/// space, lowercase word); then the terminal mark, which must be the last character (full match).
pub fn sentence_regex_matches(text: &str) -> bool {
    let chars: Vec<char> = text.chars().collect();
    let n = chars.len();
    if n == 0 || chars[0] < 'A' || chars[0] > 'Z' {
        return false;
    }
    // After the capital: either 1+ lowercase letters (any prefix length, as backtracking would try) or the
    // zero-width lookahead for a space.
    let mut starts: Vec<usize> = Vec::new();
    let mut p: usize = 1;
    while p < n && is_lower(chars[p]) {
        p += 1;
        starts.push(p);
    }
    if n > 1 && chars[1] == ' ' {
        starts.push(1);
    }
    for s in starts.iter() {
        if match_rest(&chars, *s) {
            return true;
        }
    }
    false
}

/// Matches `(?:[,;:]? [a-z]+)*[.?!U+203D]` starting at position p and ending exactly at the end of the text.
fn match_rest(chars: &[char], p: usize) -> bool {
    let n = chars.len();
    if p >= n {
        return false;
    }
    if p == n - 1 && is_terminal(chars[p]) {
        return true;
    }
    // One more group: optional separator, a space, then a lowercase word (any prefix length).
    let mut after_sep: Vec<usize> = Vec::new();
    after_sep.push(p);
    if is_separator(chars[p]) {
        after_sep.push(p + 1);
    }
    for q in after_sep.iter() {
        let space_at: usize = *q;
        if space_at < n && chars[space_at] == ' ' {
            let mut e: usize = space_at + 1;
            while e < n && is_lower(chars[e]) {
                e += 1;
                if match_rest(chars, e) {
                    return true;
                }
            }
        }
    }
    false
}

/// True if `text` (ending with its terminal mark) satisfies every rule. This is a hand-written
/// linear-time scan of the same grammar as `sentence_regex_matches` (a regex with a repeated group can
/// overflow the stack on very long sentences).
///
/// Time Complexity: O(n)
/// Space Complexity: O(1) beyond the char buffer
pub fn is_valid_sentence(text: &str) -> bool {
    let chars: Vec<char> = text.chars().collect();
    let n = chars.len();
    if n < 2 || chars[0] < 'A' || chars[0] > 'Z' {
        return false;
    }
    let mut i: usize = 1;
    let start = i;
    while i < n && is_lower(chars[i]) {
        i += 1;
    }
    if i == start && !(i < n && chars[i] == ' ') {
        return false; // a capital must be followed by a lowercase letter or a space
    }
    loop {
        if i == n - 1 && is_terminal(chars[i]) {
            return true;
        }
        if i < n && is_separator(chars[i]) {
            i += 1;
        }
        if i >= n || chars[i] != ' ' {
            return false;
        }
        i += 1;
        let word_start = i;
        while i < n && is_lower(chars[i]) {
            i += 1;
        }
        if i == word_start {
            return false;
        }
    }
}

/// Lazy iterator over the valid sentences of a character stream (Java's `Iterator<String>` returned by
/// `validSentences`).
pub struct ValidSentences<I: Iterator<Item = char>> {
    characters: I,
}

impl<I: Iterator<Item = char>> ValidSentences<I> {
    fn advance(&mut self) -> Option<String> {
        let mut buffer = String::new();
        while let Some(c) = self.characters.next() {
            if buffer.is_empty() && is_space(c) {
                continue;
            }
            buffer.push(c);
            if is_terminal(c) {
                let candidate: String = buffer.clone();
                buffer.clear();
                if is_valid_sentence(&candidate) {
                    return Some(candidate);
                }
            }
        }
        None
    }
}

impl<I: Iterator<Item = char>> Iterator for ValidSentences<I> {
    type Item = String;

    fn next(&mut self) -> Option<String> {
        self.advance()
    }
}

/// Reads a stream of characters (consumed one at a time) and yields each valid sentence as soon as its
/// terminal mark arrives; the returned iterator is lazy and never reads past that mark.
///
/// The stream is cut into candidate sentences at every terminal mark; whitespace between candidates is
/// skipped. A candidate that breaks a rule is simply discarded (and the checker carries on with what follows
/// it). Text that never reaches a terminal mark is not a sentence and is not yielded. Only one candidate is
/// held in memory at a time.
///
/// Time Complexity: O(total characters)
/// Space Complexity: O(length of the longest candidate)
pub fn valid_sentences<I: Iterator<Item = char>>(characters: I) -> ValidSentences<I> {
    ValidSentences { characters: characters }
}

/// Convenience overload for text that is already in memory.
pub fn valid_sentences_from_str(text: &str) -> ValidSentences<std::vec::IntoIter<char>> {
    let chars: Vec<char> = text.chars().collect();
    valid_sentences(chars.into_iter())
}

/// Prints each valid sentence from the stream to `out`, as the prompt asks.
pub fn check_stream_to<I: Iterator<Item = char>, W: Write>(characters: I, out: &mut W) {
    let mut sentences = valid_sentences(characters);
    while let Some(sentence) = sentences.next() {
        writeln!(out, "{}", sentence).unwrap();
    }
}

/// Prints each valid sentence from the text to standard output.
pub fn check_stream(text: &str) {
    let mut sentences = valid_sentences_from_str(text);
    while let Some(sentence) = sentences.next() {
        println!("{}", sentence);
    }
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

/// One-shot character iterator; if `counter` is Some it counts the characters handed out.
struct CharStream {
    chars: Vec<char>,
    index: usize,
    counter: Option<Rc<Cell<usize>>>,
}

impl Iterator for CharStream {
    type Item = char;

    fn next(&mut self) -> Option<char> {
        if self.index >= self.chars.len() {
            return None;
        }
        if let Some(counter) = &self.counter {
            counter.set(counter.get() + 1);
        }
        let c = self.chars[self.index];
        self.index += 1;
        Some(c)
    }
}

fn char_iterator(text: &str, counter: Option<Rc<Cell<usize>>>) -> CharStream {
    CharStream {
        chars: text.chars().collect(),
        index: 0,
        counter: counter,
    }
}

fn collect(text: &str) -> Vec<String> {
    let mut result: Vec<String> = Vec::new();
    for s in valid_sentences_from_str(text) {
        result.push(s);
    }
    result
}

/// Java's List.toString(): "[a, b]".
fn list_to_string(items: &[String]) -> String {
    format!("[{}]", items.join(", "))
}

/// Escapes non-ASCII and control characters so the output does not depend on the console encoding.
fn show(text: &str) -> String {
    let mut sb = String::from("'");
    for c in text.chars() {
        if c == '\n' {
            sb.push_str("\\n");
        } else if (c as u32) < 32 || (c as u32) > 126 {
            sb.push_str(&format!("\\u{:04X}", c as u32));
        } else {
            sb.push(c);
        }
    }
    sb.push('\'');
    sb
}

fn main() {
    let mut t = Tester { failures: 0 };

    let texts: Vec<&str> = vec![
        "Hello world.",
        "hello world.",                  // must start with a capital
        "Hello  world.",                 // two spaces
        "Hello world",                   // never terminated
        "Hello, world!",
        "Hello world .",                 // the mark must follow a word directly
        "Is it? Yes it is!",
        "bad one. Good one.",
        "Ok\u{203D}",
        "I am here.",                    // a one-letter first word, then a space
        "A.",                            // a capital must be followed by a lowercase letter or a space
        "Hello World.",                  // a capital inside a sentence
        "One; two: three, four.",
        "Hi.Bye.",
        "Hello world.\nSecond line here!",
        "Hello1 world.",                 // digits are not allowed
        "Hello ,world.",                 // a separator belongs right after a word
        "Wait... what.",                 // "Wait." is a sentence; ".." and " what." are not
    ];
    let expecteds: Vec<Vec<&str>> = vec![
        vec!["Hello world."],
        vec![],
        vec![],
        vec![],
        vec!["Hello, world!"],
        vec![],
        vec!["Is it?", "Yes it is!"],
        vec!["Good one."],
        vec!["Ok\u{203D}"],
        vec!["I am here."],
        vec![],
        vec![],
        vec!["One; two: three, four."],
        vec!["Hi.", "Bye."],
        vec!["Hello world.", "Second line here!"],
        vec![],
        vec![],
        vec!["Wait."],
    ];

    let mut test_number: u32 = 0;
    for i in 0..texts.len() {
        test_number += 1;
        let result: Vec<String> = collect(texts[i]);
        let expected: Vec<String> = expecteds[i].iter().map(|x| x.to_string()).collect();
        t.check(
            test_number,
            result == expected,
            &format!(
                "{} | Expected: {}, Got: {}",
                show(texts[i]),
                show(&list_to_string(&expected)),
                show(&list_to_string(&result))
            ),
        );
    }

    test_number += 1;
    let stream_text = "Streams work. So do generators!";
    let one_shot = char_iterator(stream_text, None);
    let got: Vec<String> = valid_sentences(one_shot).collect();
    let want: Vec<String> = vec!["Streams work.".to_string(), "So do generators!".to_string()];
    let ok = got == want;
    t.check(test_number, ok, "the input may be a one-shot iterator of characters");

    test_number += 1;
    let mut captured: Vec<u8> = Vec::new();
    let source = char_iterator("First one. second one. Third one?", None);
    check_stream_to(source, &mut captured);
    let expected_output = "First one.\nThird one?\n";
    let captured_text: String = String::from_utf8(captured).unwrap();
    t.check(
        test_number,
        captured_text == expected_output,
        "checkStream prints only the valid sentences",
    );

    test_number += 1;
    let read: Rc<Cell<usize>> = Rc::new(Cell::new(0));
    let mut iterator = valid_sentences(char_iterator("Early one. Late", Some(read.clone())));
    let first: String = match iterator.next() {
        Some(s) => s,
        None => String::new(),
    };
    t.check(
        test_number,
        first == "Early one." && read.get() == "Early one.".len(),
        &format!(
            "a sentence is yielded as soon as its mark arrives, without reading further | Read {} characters",
            read.get()
        ),
    );

    test_number += 1;
    let mut rng = Rng::new(1234);
    let tokens: Vec<&str> = vec![
        "A", "I", "Hi", "ab", "a", "x", " ", " ", ", ", "; ", ".", "?", "!", "\u{203D}", "B", ",", "1",
    ];
    let mut bad: u32 = 0;
    let mut valid: u32 = 0;
    for round in 0..20000 {
        let mut sb = String::new();
        let length = rng.next_int(9);
        for _ in 0..length {
            let idx = rng.next_int(tokens.len());
            sb.push_str(tokens[idx]);
        }
        let text = sb;
        let fast = is_valid_sentence(&text);
        if fast {
            valid += 1;
        }
        if fast != sentence_regex_matches(&text) {
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0 && valid > 30,
        &format!(
            "20000 seeded random strings: the linear scan agrees with the regular-expression grammar ({} valid) | Bad: {}",
            valid, bad
        ),
    );

    test_number += 1;
    let mut long_sentence = String::from("Many");
    for _ in 0..200_000 {
        long_sentence.push_str(" word");
    }
    long_sentence.push('.');
    t.check(
        test_number,
        collect(&long_sentence).len() == 1,
        "a 200000-word sentence is validated without stack overflow",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
