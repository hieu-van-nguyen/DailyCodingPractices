// This problem was asked by Square.
//
// Given a list of words, return the shortest unique prefix of each word.
// For example, given the list:
//
// dog
// cat
// apple
// apricot
// fish
//
// Return the list:
//
// d
// c
// app
// apr
// f

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Trie node stored in an arena: `children` maps a char to the arena index of the child node.
struct Node {
    children: HashMap<char, usize>,
    pass_count: i32, // how many words go through this node
}

impl Node {
    fn new() -> Node {
        Node { children: HashMap::new(), pass_count: 0 }
    }
}

/// Insert every word into a trie, counting how many words pass through each node. The shortest unique prefix of
/// a word is the path up to and including the first node that only that word passes through (pass_count == 1).
///
/// If no such node exists -- the word is a prefix of another word (e.g. "app" next to "apple") or appears
/// twice -- it cannot be told apart by any proper prefix, so the whole word is returned. The input list is not
/// modified.
///
/// Time Complexity: O(total characters)
/// Space Complexity: O(total characters)
pub fn shortest_unique_prefixes(words: &[String]) -> Vec<String> {
    let mut nodes: Vec<Node> = Vec::new();
    nodes.push(Node::new());
    for word in words.iter() {
        let mut node: usize = 0;
        for c in word.chars() {
            let existing: Option<usize> = nodes[node].children.get(&c).copied();
            let idx: usize = match existing {
                Some(i) => i,
                None => {
                    nodes.push(Node::new());
                    let new_index: usize = nodes.len() - 1;
                    nodes[node].children.insert(c, new_index);
                    new_index
                }
            };
            node = idx;
            nodes[node].pass_count += 1;
        }
    }

    let mut prefixes: Vec<String> = Vec::new();
    for word in words.iter() {
        let chars: Vec<char> = word.chars().collect();
        let mut node: usize = 0;
        let mut end: usize = chars.len();
        for i in 0..chars.len() {
            node = nodes[node].children[&chars[i]];
            if nodes[node].pass_count == 1 {
                end = i + 1;
                break;
            }
        }
        let prefix: String = chars[0..end].iter().collect();
        prefixes.push(prefix);
    }
    prefixes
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

fn count_starting_with(words: &[String], prefix: &str) -> usize {
    let mut count: usize = 0;
    for other in words.iter() {
        if other.starts_with(prefix) {
            count += 1;
        }
    }
    count
}

fn to_strings(items: &[&str]) -> Vec<String> {
    items.iter().map(|s| s.to_string()).collect()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<String>> = vec![
        to_strings(&["dog", "cat", "apple", "apricot", "fish"]),
        to_strings(&[]),
        to_strings(&["solo"]),
        to_strings(&["abc", "abd"]), // differ only at the last letter
        to_strings(&["app", "apple"]), // a word that is a prefix of another keeps all of itself
        to_strings(&["same", "same"]), // duplicates can't be told apart
        to_strings(&["a", "b", "c"]),
        to_strings(&["zebra", "zoo", "zen"]),
    ];
    let expecteds: Vec<Vec<String>> = vec![
        to_strings(&["d", "c", "app", "apr", "f"]),
        to_strings(&[]),
        to_strings(&["s"]),
        to_strings(&["abc", "abd"]),
        to_strings(&["app", "appl"]),
        to_strings(&["same", "same"]),
        to_strings(&["a", "b", "c"]),
        to_strings(&["zeb", "zo", "zen"]),
    ];

    for i in 0..inputs.len() {
        let words: Vec<String> = inputs[i].clone();
        let snapshot: Vec<String> = words.clone();
        let result: Vec<String> = shortest_unique_prefixes(&words);
        let ok: bool = result == expecteds[i] && words == snapshot;
        t.check(
            (i + 1) as u32,
            ok,
            &format!("words={:?} | Expected: {:?}, Got: {:?}", words, expecteds[i], result),
        );
    }

    // Every returned prefix of a non-nested, non-duplicate word must really be unique: no other word starts
    // with it.
    let words: Vec<String> = to_strings(&["dog", "cat", "apple", "apricot", "fish", "dove"]);
    let prefixes: Vec<String> = shortest_unique_prefixes(&words);
    let mut unique: bool = true;
    let mut shortest: bool = true;
    for p in prefixes.iter() {
        unique = unique && count_starting_with(&words, p) == 1;
        let plen: usize = p.chars().count();
        let shorter: String = p.chars().take(plen - 1).collect();
        shortest = shortest && (plen == 1 || count_starting_with(&words, &shorter) > 1);
    }
    t.check(
        (inputs.len() + 1) as u32,
        unique && shortest,
        &format!("prefixes are unique and one letter shorter would not be | Got: {:?}", prefixes),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
