// This problem was asked by Google.
//
// You are given a set of synonyms, such as (big, large) and (eat, consume).
//
// Using this set, determine if two sentences with the same number of words
// are equivalent.
//
// For example, the following two sentences are equivalent:
//
// "He wants to eat food."
// "He wants to consume food."
// Note that the synonyms (a, b) and (a, c) do not necessarily imply (b, c):
// consider the case of (coach, bus) and (coach, teacher).
//
// Follow-up: what if we can assume that (a, b) and (a, c) do in fact imply (b,
// c)?
//
// (Synonym pairs are passed as a slice of (String, String) tuples; equivalent_transitive answers the follow-up.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::collections::HashSet;

fn is_word_char(c: char) -> bool {
    c.is_ascii_lowercase() || c.is_ascii_digit() || c == '\''
}

/// Lower-cased words of a sentence; punctuation is dropped ("food." is "food").
/// A word is a maximal run of the characters [a-z0-9'].
pub fn words_of(sentence: &str) -> Vec<String> {
    let mut words: Vec<String> = Vec::new();
    let mut current: String = String::new();
    for c in sentence.to_lowercase().chars() {
        if is_word_char(c) {
            current.push(c);
        } else if !current.is_empty() {
            words.push(current.clone());
            current.clear();
        }
    }
    if !current.is_empty() {
        words.push(current);
    }
    words
}

/// Unordered pair key: the two lower-cased words in sorted order.
fn pair_key(a: &str, b: &str) -> (String, String) {
    if a <= b {
        (a.to_string(), b.to_string())
    } else {
        (b.to_string(), a.to_string())
    }
}

fn pair_set(synonyms: &[(String, String)]) -> HashSet<(String, String)> {
    let mut result: HashSet<(String, String)> = HashSet::new();
    for pair in synonyms.iter() {
        result.insert(pair_key(&pair.0.to_lowercase(), &pair.1.to_lowercase()));
    }
    result
}

/// Two sentences are equivalent when they have the same number of words and, position by position, the two
/// words are identical or are listed together as a synonym pair. Synonymy here is NOT transitive: with
/// (coach, bus) and (coach, teacher), "bus" and "teacher" are not synonyms of each other, so only the listed
/// pairs count. The pairs are kept in a set of unordered pairs so each check is O(1), and the relation is
/// symmetric ((a, b) also means (b, a)). Case and punctuation are ignored.
///
/// Time Complexity: O(S + n), S = number of synonym pairs, n = words
/// Space Complexity: O(S)
pub fn equivalent(first: &str, second: &str, synonyms: &[(String, String)]) -> bool {
    let pairs = pair_set(synonyms);
    let a = words_of(first);
    let b = words_of(second);
    if a.len() != b.len() {
        return false;
    }
    for i in 0..a.len() {
        let x = &a[i];
        let y = &b[i];
        if x != y && !pairs.contains(&pair_key(x, y)) {
            return false;
        }
    }
    true
}

struct UnionFind {
    parent: HashMap<String, String>,
}

impl UnionFind {
    fn new() -> UnionFind {
        UnionFind { parent: HashMap::new() }
    }

    fn find(&mut self, item: &str) -> String {
        if !self.parent.contains_key(item) {
            self.parent.insert(item.to_string(), item.to_string());
        }
        let mut root: String = item.to_string();
        loop {
            let up: String = self.parent.get(&root).unwrap().clone();
            if up == root {
                break;
            }
            root = up;
        }
        let mut current: String = item.to_string();
        loop {
            let next: String = self.parent.get(&current).unwrap().clone();
            if next == root {
                break;
            }
            self.parent.insert(current.clone(), root.clone());
            current = next;
        }
        root
    }

    fn union(&mut self, a: &str, b: &str) {
        let root_a = self.find(a);
        let root_b = self.find(b);
        self.parent.insert(root_a, root_b);
    }
}

/// The follow-up: if (a, b) and (a, c) imply (b, c), synonymy is an equivalence relation, so words fall into
/// groups of mutual synonyms. A union-find structure merges the words of every pair into one group
/// (near-constant time per operation, no graph search needed), and two words match when they have the same
/// group representative. Everything else is as above.
///
/// Time Complexity: O((S + n) * alpha)
/// Space Complexity: O(S)
pub fn equivalent_transitive(first: &str, second: &str, synonyms: &[(String, String)]) -> bool {
    let mut groups = UnionFind::new();
    for pair in synonyms.iter() {
        groups.union(&pair.0.to_lowercase(), &pair.1.to_lowercase());
    }
    let x_words = words_of(first);
    let y_words = words_of(second);
    if x_words.len() != y_words.len() {
        return false;
    }
    for i in 0..x_words.len() {
        let x = &x_words[i];
        let y = &y_words[i];
        if x != y {
            let rx = groups.find(x);
            let ry = groups.find(y);
            if rx != ry {
                return false;
            }
        }
    }
    true
}

/// Independent oracle: build the synonym graph and either look at direct neighbours or search for a path.
pub fn equivalent_by_graph_search(first: &str, second: &str, synonyms: &[(String, String)], transitive: bool) -> bool {
    let mut graph: HashMap<String, HashSet<String>> = HashMap::new();
    for pair in synonyms.iter() {
        let a = pair.0.to_lowercase();
        let b = pair.1.to_lowercase();
        graph.entry(a.clone()).or_insert_with(HashSet::new).insert(b.clone());
        graph.entry(b).or_insert_with(HashSet::new).insert(a);
    }
    let a = words_of(first);
    let b = words_of(second);
    if a.len() != b.len() {
        return false;
    }
    for i in 0..a.len() {
        if !related(&graph, &a[i], &b[i], transitive) {
            return false;
        }
    }
    true
}

fn related(graph: &HashMap<String, HashSet<String>>, x: &str, y: &str, transitive: bool) -> bool {
    if x == y {
        return true;
    }
    if !transitive {
        return match graph.get(x) {
            Some(neighbours) => neighbours.contains(y),
            None => false,
        };
    }
    let mut seen: HashSet<String> = HashSet::new();
    seen.insert(x.to_string());
    let mut stack: Vec<String> = Vec::new();
    stack.push(x.to_string());
    while let Some(current) = stack.pop() {
        if let Some(neighbours) = graph.get(&current) {
            for neighbour in neighbours.iter() {
                if neighbour == y {
                    return true;
                }
                if seen.insert(neighbour.clone()) {
                    stack.push(neighbour.clone());
                }
            }
        }
    }
    false
}

// --- Test Suite ---

/// Java's java.util.Random (48-bit LCG) so the seeded streams match the Java tests.
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: i64) -> Rng {
        Rng { seed: ((seed as u64) ^ 0x5DEECE66Du64) & ((1u64 << 48) - 1) }
    }

    fn next_bits(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66Du64).wrapping_add(0xBu64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if (bound & bound.wrapping_neg()) == bound {
            return (((bound as i64) * (self.next_bits(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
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

fn syn(items: &[(&str, &str)]) -> Vec<(String, String)> {
    let mut out: Vec<(String, String)> = Vec::new();
    for item in items.iter() {
        out.push((item.0.to_string(), item.1.to_string()));
    }
    out
}

fn random_sentence(rng: &mut Rng, vocabulary: &[String]) -> String {
    let count = rng.next_int(4);
    let mut sb: String = String::new();
    for i in 0..count {
        if i > 0 {
            sb.push(' ');
        }
        let index = rng.next_int(vocabulary.len() as i32) as usize;
        sb.push_str(&vocabulary[index]);
    }
    sb
}

fn main() {
    let mut t = Tester { failures: 0 };

    let synonyms = syn(&[("big", "large"), ("eat", "consume")]);
    let first = "He wants to eat food.";
    let second = "He wants to consume food.";
    t.check(1, equivalent(first, second, &synonyms), "prompt example: eat / consume | Expected: true");
    t.check(2, equivalent(second, first, &synonyms), "the relation is symmetric");
    t.check(
        3,
        equivalent("A big dog.", "A large dog.", &synonyms) && !equivalent("A big dog.", "A tiny dog.", &synonyms),
        "big / large works, big / tiny does not",
    );
    t.check(
        4,
        !equivalent("He eats", "He eats food", &synonyms),
        "different numbers of words are never equivalent",
    );
    t.check(
        5,
        equivalent("The BIG one!", "the Large ONE", &synonyms),
        "case and punctuation are ignored",
    );
    let none: Vec<(String, String)> = Vec::new();
    t.check(
        6,
        equivalent("same words", "same words", &none) && equivalent("", "", &none),
        "identical sentences need no synonyms; two empty sentences match",
    );

    let coach = syn(&[("coach", "bus"), ("coach", "teacher")]);
    let direct = equivalent("take the bus", "take the teacher", &coach);
    let transitive = equivalent_transitive("take the bus", "take the teacher", &coach);
    t.check(
        7,
        !direct && transitive,
        "the prompt's coach example: bus / teacher are NOT equivalent directly, but are in the transitive follow-up",
    );
    t.check(
        8,
        equivalent("a coach", "a bus", &coach)
            && equivalent("a coach", "a teacher", &coach)
            && equivalent_transitive("a bus", "a coach", &coach),
        "the listed pairs themselves work in both versions",
    );

    let chain = syn(&[("a", "b"), ("b", "c"), ("c", "d")]);
    t.check(
        9,
        equivalent_transitive("a", "d", &chain) && !equivalent("a", "d", &chain),
        "a chain a-b-c-d links a and d only in the transitive version",
    );

    let mut rng = Rng::new(152);
    let mut vocabulary: Vec<String> = Vec::new();
    for i in 0..8 {
        vocabulary.push(format!("w{}", i));
    }
    let mut bad: i32 = 0;
    for _round in 0..1500 {
        let pair_count = rng.next_int(7);
        let mut pairs: Vec<(String, String)> = Vec::new();
        for _p in 0..pair_count {
            let i = rng.next_int(vocabulary.len() as i32);
            let mut j = rng.next_int(vocabulary.len() as i32 - 1);
            if j >= i {
                j += 1; // two distinct words, like sampling without replacement
            }
            pairs.push((vocabulary[i as usize].clone(), vocabulary[j as usize].clone()));
        }
        let s1 = random_sentence(&mut rng, &vocabulary);
        let s2 = random_sentence(&mut rng, &vocabulary);
        if equivalent(&s1, &s2, &pairs) != equivalent_by_graph_search(&s1, &s2, &pairs, false)
            || equivalent_transitive(&s1, &s2, &pairs) != equivalent_by_graph_search(&s1, &s2, &pairs, true)
        {
            bad += 1;
        }
    }
    t.check(
        10,
        bad == 0,
        &format!("1500 seeded random sentence pairs: both versions match a graph-search oracle | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
