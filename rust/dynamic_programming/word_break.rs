// This problem was asked by Microsoft.
//
// Given a dictionary of words and a string made up of those words (no
// spaces), return the original sentence in a list. If there is more than
// one possible reconstruction, return any of them. If there is no possible
// reconstruction, then return None.
//
// For example, given the set of words 'quick', 'brown', 'the', 'fox', and
// the string "thequickbrownfox", you should return
// ['the', 'quick', 'brown', 'fox'].
//
// Given the set of words 'bed', 'bath', 'bedbath', 'and', 'beyond', and the
// string "bedbathandbeyond", return either
// ['bed', 'bath', 'and', 'beyond'] or ['bedbath', 'and', 'beyond'].

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet};

/// Top-down search with memoization keyed on the starting index. At each index, try every prefix of the
/// remaining suffix that is a dictionary word; if the rest of the string can also be broken up, we have a
/// reconstruction. Failed indices are memoized as None so we never re-explore a dead suffix.
///
/// Returns the list of words, an empty list for the empty string, or None when no reconstruction exists.
///
/// Time Complexity: O(n^2) states (start index) times O(n) work per state to slice/check prefixes -> O(n^3)
/// worst case.
/// Space Complexity: O(n) for the memo and recursion stack.
pub fn word_break(s: &str, words: &HashSet<String>) -> Option<Vec<String>> {
    let chars: Vec<char> = s.chars().collect();
    let mut memo: HashMap<usize, Option<Vec<String>>> = HashMap::new();
    helper(&chars, words, 0, &mut memo)
}

fn helper(
    s: &[char],
    words: &HashSet<String>,
    start: usize,
    memo: &mut HashMap<usize, Option<Vec<String>>>,
) -> Option<Vec<String>> {
    if start == s.len() {
        return Some(Vec::new());
    }
    if let Some(cached) = memo.get(&start) {
        return cached.clone();
    }

    let mut result: Option<Vec<String>> = None;
    for end in (start + 1)..=s.len() {
        let word: String = s[start..end].iter().collect();
        if words.contains(&word) {
            let rest: Option<Vec<String>> = helper(s, words, end, memo);
            if let Some(rest_words) = rest {
                let mut combined: Vec<String> = Vec::new();
                combined.push(word);
                combined.extend(rest_words);
                result = Some(combined);
                break;
            }
        }
    }

    memo.insert(start, result.clone());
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

fn set_of(items: &[&str]) -> HashSet<String> {
    let mut set: HashSet<String> = HashSet::new();
    for item in items {
        set.insert(item.to_string());
    }
    set
}

fn list_of(items: &[&str]) -> Vec<String> {
    let mut list: Vec<String> = Vec::new();
    for item in items {
        list.push(item.to_string());
    }
    list
}

fn main() {
    let mut t = Tester { failures: 0 };

    let words1: HashSet<String> = set_of(&["quick", "brown", "the", "fox"]);
    let words2: HashSet<String> = set_of(&["bed", "bath", "bedbath", "and", "beyond"]);
    let words3: HashSet<String> = set_of(&["a", "aa"]);

    let mut result: Option<Vec<String>> = word_break("thequickbrownfox", &words1);
    t.check(
        1,
        result == Some(list_of(&["the", "quick", "brown", "fox"])),
        &format!("Input: \"thequickbrownfox\" | Expected: [the, quick, brown, fox], Got: {:?}", result),
    );

    // Two valid answers, so either is accepted.
    result = word_break("bedbathandbeyond", &words2);
    let ok: bool = result == Some(list_of(&["bed", "bath", "and", "beyond"]))
        || result == Some(list_of(&["bedbath", "and", "beyond"]));
    t.check(2, ok, &format!("Input: \"bedbathandbeyond\" | Got: {:?}", result));

    result = word_break("aaab", &words3);
    t.check(
        3,
        result.is_none(),
        &format!("Input: \"aaab\" (no valid reconstruction) | Expected: None, Got: {:?}", result),
    );

    result = word_break("", &words1);
    let empty_ok: bool = match &result {
        Some(list) => list.is_empty(),
        None => false,
    };
    t.check(
        4,
        empty_ok,
        &format!("Input: \"\" (empty string reconstructs to no words) | Expected: [], Got: {:?}", result),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
