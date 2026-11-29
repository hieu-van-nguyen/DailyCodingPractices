// This problem was asked by Twitter.
//
// Implement an autocomplete system. That is, given a query string s and a set
// of all possible query strings, return all strings in the set that have s as
// a prefix.
//
// For example, given the query string de and the set of strings
// [dog, deer, deal], return [deer, deal].
//
// Hint: Try preprocessing the dictionary into a more efficient data structure
// to speed up queries.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// A trie node stored in an arena. `order` remembers the insertion order of the child letters (the Java used a
/// LinkedHashMap), `map` gives O(1) lookup of a child's arena index.
struct TrieNode {
    map: HashMap<char, usize>,
    order: Vec<char>,
    is_word: bool,
}

impl TrieNode {
    fn new() -> TrieNode {
        TrieNode { map: HashMap::new(), order: Vec::new(), is_word: false }
    }
}

pub struct Autocomplete {
    nodes: Vec<TrieNode>,
}

impl Autocomplete {
    /// Preprocesses the dictionary into a trie so a query only needs to walk down prefix.length() characters and
    /// then collect everything below that node, instead of scanning every word.
    ///
    /// Time Complexity: build O(total characters); query O(p + m) where p is the prefix length and m is the
    /// number of characters in all matches.
    /// Space Complexity: O(total characters) for the trie.
    pub fn new(words: &[&str]) -> Autocomplete {
        let mut ac = Autocomplete { nodes: vec![TrieNode::new()] };
        for word in words {
            ac.add(word);
        }
        ac
    }

    pub fn new_empty() -> Autocomplete {
        Autocomplete::new(&[])
    }

    pub fn add(&mut self, word: &str) {
        let mut node: usize = 0;
        for c in word.chars() {
            let existing: Option<usize> = self.nodes[node].map.get(&c).copied();
            match existing {
                Some(next) => {
                    node = next;
                }
                None => {
                    let id = self.nodes.len();
                    self.nodes.push(TrieNode::new());
                    self.nodes[node].map.insert(c, id);
                    self.nodes[node].order.push(c);
                    node = id;
                }
            }
        }
        self.nodes[node].is_word = true;
    }

    /// Returns every stored word that starts with the prefix (the empty prefix matches everything).
    pub fn query(&self, prefix: &str) -> Vec<String> {
        let mut node: usize = 0;
        for c in prefix.chars() {
            let next: Option<usize> = self.nodes[node].map.get(&c).copied();
            match next {
                Some(i) => {
                    node = i;
                }
                None => {
                    return Vec::new();
                }
            }
        }

        let mut matches: Vec<String> = Vec::new();
        let mut path: String = prefix.to_string();
        self.collect(node, &mut path, &mut matches);
        matches
    }

    fn collect(&self, node: usize, path: &mut String, matches: &mut Vec<String>) {
        if self.nodes[node].is_word {
            matches.push(path.clone());
        }
        for i in 0..self.nodes[node].order.len() {
            let c = self.nodes[node].order[i];
            let child = self.nodes[node].map[&c];
            path.push(c);
            self.collect(child, path, matches);
            path.pop();
        }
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

fn sorted(list: &[String]) -> Vec<String> {
    let mut copy: Vec<String> = list.to_vec();
    copy.sort();
    copy
}

fn sv(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items {
        out.push(s.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let words: Vec<&str> = vec!["dog", "deer", "deal"];
    let ac = Autocomplete::new(&words);

    let prefixes: Vec<&str> = vec!["de", "d", "dog", "cat", ""];
    let expecteds: Vec<Vec<String>> = vec![
        sv(&["deal", "deer"]),
        sv(&["deal", "deer", "dog"]),
        sv(&["dog"]),
        sv(&[]),                        // no matches
        sv(&["deal", "deer", "dog"]),   // empty prefix matches everything
    ];

    let mut number: u32 = 0;
    for i in 0..prefixes.len() {
        number += 1;
        let result = sorted(&ac.query(prefixes[i]));
        let expected = sorted(&expecteds[i]);
        t.check(
            number,
            result == expected,
            &format!("Prefix: '{}' | Expected: {:?}, Got: {:?}", prefixes[i], expected, result),
        );
    }

    let mut grown = Autocomplete::new(&["car", "car", "cart"]);
    grown.add("cat");
    number += 1;
    t.check(
        number,
        sorted(&grown.query("car")) == sv(&["car", "cart"])
            && sorted(&grown.query("ca")).len() == 3
            && grown.query("cars").is_empty(),
        "duplicates are stored once, words can be added later, longer prefix misses",
    );

    number += 1;
    t.check(
        number,
        Autocomplete::new_empty().query("").is_empty() && Autocomplete::new_empty().query("a").is_empty(),
        "an empty autocomplete returns nothing",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
