// This problem was asked by Facebook.
//
// Given a start word, an end word, and a dictionary of valid words, find
// the shortest transformation sequence from start to end such that only
// one letter is changed at each step of the sequence, and each transformed
// word exists in the dictionary. If there is no possible transformation,
// return None (null). Each word in the dictionary have the same length as start
// and end and is lowercase.
//
// For example, given start = "dog", end = "cat", and dictionary =
// {"dot", "dop", "dat", "cat"}, return ["dog", "dot", "dat", "cat"].
//
// Given start = "dog", end = "cat", and dictionary = {"dot", "tod", "dat",
// "dar"}, return None (null) as there is no possible transformation from dog to
// cat

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet, VecDeque};

/// Breadth-first search over words, where two words are neighbours if they differ in exactly one letter and
/// the neighbour is in the dictionary. BFS reaches `end` along a shortest sequence, and parent links let
/// us rebuild it. The start word need not be in the dictionary; every later word (including `end`) must
/// be.
///
/// Several shortest sequences can exist; one of them is returned. start equal to end returns [start].
/// Returns None if no sequence exists.
///
/// Time Complexity: O(n * L * 26), where n is the number of words and L the word length
/// Space Complexity: O(n)
pub fn word_ladder(start: &str, end: &str, dictionary: &[&str]) -> Option<Vec<String>> {
    let mut words: HashSet<String> = HashSet::new();
    for w in dictionary.iter() {
        words.insert(w.to_string());
    }
    if start == end {
        return Some(vec![start.to_string()]);
    }
    if !words.contains(end) {
        return None;
    }

    let mut parent: HashMap<String, Option<String>> = HashMap::new();
    parent.insert(start.to_string(), None);
    let mut queue: VecDeque<String> = VecDeque::new();
    queue.push_back(start.to_string());
    while let Some(word) = queue.pop_front() {
        let mut letters: Vec<char> = word.chars().collect();
        for i in 0..letters.len() {
            let original = letters[i];
            for letter in 'a'..='z' {
                if letter == original {
                    continue;
                }
                letters[i] = letter;
                let candidate: String = letters.iter().collect();
                if words.contains(&candidate) && !parent.contains_key(&candidate) {
                    parent.insert(candidate.clone(), Some(word.clone()));
                    if candidate == end {
                        let mut path: Vec<String> = Vec::new();
                        let mut step: Option<String> = Some(candidate);
                        while let Some(s) = step {
                            let next: Option<String> = match parent.get(&s) {
                                Some(p) => p.clone(),
                                None => None,
                            };
                            path.push(s);
                            step = next;
                        }
                        path.reverse();
                        return Some(path);
                    }
                    queue.push_back(candidate);
                }
            }
            letters[i] = original;
        }
    }
    None
}

fn is_valid_ladder(path: &[String], start: &str, end: &str, dictionary: &HashSet<String>) -> bool {
    if path[0] != start || path[path.len() - 1] != end {
        return false;
    }
    for i in 1..path.len() {
        if !dictionary.contains(&path[i]) {
            return false;
        }
    }
    for i in 0..(path.len() - 1) {
        let x: Vec<char> = path[i].chars().collect();
        let y: Vec<char> = path[i + 1].chars().collect();
        if x.len() != y.len() {
            return false;
        }
        let mut differences = 0;
        for j in 0..x.len() {
            if x[j] != y[j] {
                differences += 1;
            }
        }
        if differences != 1 {
            return false;
        }
    }
    true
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

fn sv(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for item in items.iter() {
        out.push(item.to_string());
    }
    out
}

fn to_set(items: &[&str]) -> HashSet<String> {
    let mut set: HashSet<String> = HashSet::new();
    for item in items.iter() {
        set.insert(item.to_string());
    }
    set
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: Option<Vec<String>> = word_ladder("dog", "cat", &["dot", "dop", "dat", "cat"]);
    t.check(
        1,
        result == Some(sv(&["dog", "dot", "dat", "cat"])),
        &format!("prompt example | Expected: [dog, dot, dat, cat], Got: {:?}", result),
    );

    result = word_ladder("dog", "cat", &["dot", "tod", "dat", "dar"]);
    t.check(
        2,
        result.is_none(),
        &format!("no transformation exists | Expected: None, Got: {:?}", result),
    );

    let mut dictionary_words: Vec<&str> = vec!["hot", "dot", "dog", "lot", "log", "cog"];
    let mut dictionary: HashSet<String> = to_set(&dictionary_words);
    result = word_ladder("hit", "cog", &dictionary_words);
    let ok = match &result {
        Some(path) => path.len() == 5 && is_valid_ladder(path, "hit", "cog", &dictionary),
        None => false,
    };
    t.check(
        3,
        ok,
        &format!("several shortest ladders exist: any valid 5-word one | Got: {:?}", result),
    );

    result = word_ladder("hit", "cog", &["hot", "dot", "dog", "lot", "log"]);
    t.check(
        4,
        result.is_none(),
        &format!("end word missing from the dictionary | Expected: None, Got: {:?}", result),
    );

    result = word_ladder("same", "same", &[]);
    t.check(
        5,
        result == Some(sv(&["same"])),
        &format!("start equals end | Expected: [same], Got: {:?}", result),
    );

    result = word_ladder("cat", "cot", &["cot"]);
    t.check(
        6,
        result == Some(sv(&["cat", "cot"])),
        &format!("one step | Expected: [cat, cot], Got: {:?}", result),
    );

    // BFS must return the SHORTEST sequence even when a longer one exists.
    dictionary_words = vec!["bat", "bit", "bot", "cot", "cog", "cut", "cat", "cit"];
    result = word_ladder("bat", "cat", &dictionary_words);
    t.check(
        7,
        result == Some(sv(&["bat", "cat"])),
        &format!("shortest wins over a longer path | Expected: [bat, cat], Got: {:?}", result),
    );

    result = word_ladder("abc", "abd", &[]);
    t.check(
        8,
        result.is_none(),
        &format!("empty dictionary | Expected: None, Got: {:?}", result),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
