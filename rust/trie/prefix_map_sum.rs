// This problem was asked by Google.
//
// Implement a PrefixMapSum struct with the following methods:
//
// - insert(key: &str, value: i64): Set a given key's value in the map. If
//   the key already exists, overwrite the value.
// - sum(prefix: &str): Return the sum of all values of keys that begin with
//   a given prefix.
//
// For example, you should be able to run the following code:
//
// mapsum.insert("columnar", 3);
// assert!(mapsum.sum("col") == 3);
//
// mapsum.insert("column", 2);
// assert!(mapsum.sum("col") == 5);

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Trie node stored in an arena: `children` maps a char to the arena index of the child node.
struct Node {
    children: HashMap<char, usize>,
    total: i64,
}

impl Node {
    fn new() -> Node {
        Node { children: HashMap::new(), total: 0 }
    }
}

/// A trie in which every node stores the running total of the values of all keys passing through it, so
/// `sum(prefix)` is a walk down the prefix followed by one read. Overwriting a key adds only the difference
/// between the new and old value to each node on its path, and a separate map remembers the current value of every
/// key. Keys are compared by chars. Values and totals are i64; an update that would overflow a total
/// returns `Err` (the ArithmeticException of the Java version) and leaves the map unchanged.
///
/// insert: O(len(key)); sum: O(len(prefix)); Space: O(total key length)
pub struct PrefixMapSum {
    nodes: Vec<Node>,
    values: HashMap<String, i64>,
}

impl PrefixMapSum {
    pub fn new() -> PrefixMapSum {
        PrefixMapSum { nodes: vec![Node::new()], values: HashMap::new() }
    }

    pub fn insert(&mut self, key: &str, value: i64) -> Result<(), String> {
        let old: i64 = match self.values.get(key) {
            Some(v) => *v,
            None => 0,
        };
        let delta: i64 = match value.checked_sub(old) {
            Some(d) => d,
            None => return Err("long overflow".to_string()),
        };
        let chars: Vec<char> = key.chars().collect();

        // First pass: make sure no total on the path would overflow, before changing anything.
        if self.nodes[0].total.checked_add(delta).is_none() {
            return Err("long overflow".to_string());
        }
        let mut probe: usize = 0;
        for &c in chars.iter() {
            let next: Option<usize> = self.nodes[probe].children.get(&c).copied();
            match next {
                Some(idx) => {
                    if self.nodes[idx].total.checked_add(delta).is_none() {
                        return Err("long overflow".to_string());
                    }
                    probe = idx;
                }
                None => break,
            }
        }

        self.values.insert(key.to_string(), value);
        let mut node: usize = 0;
        self.nodes[0].total += delta;
        for &c in chars.iter() {
            let existing: Option<usize> = self.nodes[node].children.get(&c).copied();
            let idx: usize = match existing {
                Some(i) => i,
                None => {
                    self.nodes.push(Node::new());
                    let new_index: usize = self.nodes.len() - 1;
                    self.nodes[node].children.insert(c, new_index);
                    new_index
                }
            };
            node = idx;
            self.nodes[node].total += delta;
        }
        Ok(())
    }

    /// Sum of the values of every key starting with `prefix` (0 if none; "" means all keys).
    pub fn sum(&self, prefix: &str) -> i64 {
        let mut node: usize = 0;
        for c in prefix.chars() {
            match self.nodes[node].children.get(&c) {
                Some(idx) => node = *idx,
                None => return 0,
            }
        }
        self.nodes[node].total
    }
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

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / ((1u64 << 53) as f64)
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

fn random_word(rng: &mut Rng, length: usize) -> String {
    let letters: Vec<char> = vec!['a', 'b', 'c'];
    let mut s = String::new();
    for _ in 0..length {
        let idx: usize = rng.next_int(3) as usize;
        s.push(letters[idx]);
    }
    s
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut mapsum = PrefixMapSum::new();
    mapsum.insert("columnar", 3).unwrap();
    let mut ok: bool = mapsum.sum("col") == 3;
    mapsum.insert("column", 2).unwrap();
    ok = ok && mapsum.sum("col") == 5;
    t.check(1, ok, "prompt example: 3, then 5");

    mapsum.insert("columnar", 10).unwrap();
    ok = mapsum.sum("col") == 12 && mapsum.sum("columnar") == 10;
    t.check(
        2,
        ok,
        &format!("overwriting a key replaces its value rather than adding | Got: {}", mapsum.sum("col")),
    );

    ok = mapsum.sum("x") == 0 && mapsum.sum("columnarx") == 0;
    t.check(3, ok, "unknown prefixes sum to 0");

    t.check(
        4,
        mapsum.sum("") == 12,
        &format!("the empty prefix covers every key | Got: {}", mapsum.sum("")),
    );

    let mut fresh = PrefixMapSum::new();
    fresh.insert("a", 5).unwrap();
    fresh.insert("ab", -2).unwrap();
    fresh.insert("abc", 4).unwrap();
    ok = fresh.sum("a") == 7 && fresh.sum("ab") == 2 && fresh.sum("abc") == 4;
    t.check(
        5,
        ok,
        &format!(
            "nested keys and negative values | Got: {}, {}, {}",
            fresh.sum("a"),
            fresh.sum("ab"),
            fresh.sum("abc")
        ),
    );

    fresh.insert("a", 0).unwrap();
    ok = fresh.sum("a") == 2 && fresh.sum("") == 2;
    t.check(
        6,
        ok,
        &format!("overwriting with 0 removes the contribution | Got: {}", fresh.sum("a")),
    );

    let mut rng = Rng::new(52);
    let mut random = PrefixMapSum::new();
    let mut reference: HashMap<String, i64> = HashMap::new();
    let mut bad: u32 = 0;
    for _round in 0..2000 {
        if rng.next_f64() < 0.6 {
            let len: usize = 1 + rng.next_int(4) as usize;
            let key: String = random_word(&mut rng, len);
            let value: i64 = rng.next_int(15) as i64 - 5;
            random.insert(&key, value).unwrap();
            reference.insert(key, value);
        } else {
            let len: usize = rng.next_int(4) as usize;
            let prefix: String = random_word(&mut rng, len);
            let mut expected: i64 = 0;
            for (k, v) in reference.iter() {
                if k.starts_with(prefix.as_str()) {
                    expected += *v;
                }
            }
            if random.sum(&prefix) != expected {
                bad += 1;
            }
        }
    }
    t.check(
        7,
        bad == 0,
        &format!("2000 seeded random operations match a plain map scan | Bad: {}", bad),
    );

    // Extra (Java): an update that would overflow an i64 total is rejected and changes nothing.
    let mut huge = PrefixMapSum::new();
    huge.insert("k", i64::MAX).unwrap();
    let overflowed: bool = huge.insert("kk", 1).is_err();
    t.check(
        8,
        overflowed && huge.sum("") == i64::MAX && huge.sum("kk") == 0,
        "an i64 overflow returns Err (ArithmeticException in Java) and leaves the map unchanged",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
