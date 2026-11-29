// This problem was asked by Zillow.
//
// A ternary search tree is a trie-like data structure where each node may
// have up to three children. Here is an example which represents the words
// code, cob, be, ax, war, and we.
//
//        c
//     /  |  \
//    b   o   w
//  / |   |   |
// a  e   d   a
// |    / |   | \
// x   b  e   r  e
//
// The tree is structured according to the following rules:
//
// - left child nodes link to words lexicographically earlier than the parent
//   prefix
// - right child nodes link to words lexicographically later than the parent
//   prefix
// - middle child nodes continue the current word
//
// For instance, since code is the first word inserted in the tree, and cob
// lexicographically precedes cod, cob is represented as a left child
// extending from cod.
//
// Implement insertion and search functions for a ternary search tree.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;

/// One tree node in an arena: three optional links stored as indices into `TernarySearchTree::nodes`.
struct Node {
    ch: char,
    left: Option<usize>,
    middle: Option<usize>,
    right: Option<usize>,
    is_word: bool,
}

/// Work item for the iterative in-order walk in `starts_with`.
struct Frame {
    node: Option<usize>,
    text: String,
    emit: bool,
}

/// Each node holds ONE character and three links. While matching a word, compare its current character with the
/// node's: smaller goes to the LEFT link, larger to the RIGHT link (both stay on the same character position of the
/// word, just trying a different sibling), and equal follows the MIDDLE link to the next character. A node marked
/// `is_word` ends a stored word, which is how "be" and "bed" can both live on the same path.
///
/// The shape depends on insertion order, exactly as in the prompt, where code goes in first so its letters form
/// the central spine and the later words hang off it (cob branches left from the 'd' of "cod"). Everything is
/// iterative, so long words cannot overflow the stack. Characters are compared as chars (code points).
///
/// Words must be non-empty strings (`Err` otherwise). Insertion is idempotent.
/// n = number of words, L = word length: insert / search / starts_with: O(L + depth of sibling chains), O(log n + L)
/// on average for random insertion order, O(n * L) worst case.
pub struct TernarySearchTree {
    nodes: Vec<Node>,
    root: Option<usize>,
    size: usize,
}

impl TernarySearchTree {
    pub fn new() -> TernarySearchTree {
        TernarySearchTree { nodes: Vec::new(), root: None, size: 0 }
    }

    /// Number of distinct words stored.
    pub fn size(&self) -> usize {
        self.size
    }

    fn new_node(&mut self, ch: char) -> usize {
        self.nodes.push(Node { ch: ch, left: None, middle: None, right: None, is_word: false });
        self.nodes.len() - 1
    }

    /// Adds `word`; returns Ok(true) if it was new, Ok(false) if it was already stored, Err if the word is empty.
    pub fn insert(&mut self, word: &str) -> Result<bool, String> {
        if word.is_empty() {
            return Err("a word must be a non-empty string".to_string());
        }
        let chars: Vec<char> = word.chars().collect();
        if self.root.is_none() {
            let r: usize = self.new_node(chars[0]);
            self.root = Some(r);
        }
        let mut node: usize = self.root.unwrap();
        let mut index: usize = 0;
        loop {
            let c: char = chars[index];
            let node_ch: char = self.nodes[node].ch;
            if c < node_ch {
                if self.nodes[node].left.is_none() {
                    let n: usize = self.new_node(c);
                    self.nodes[node].left = Some(n);
                }
                node = self.nodes[node].left.unwrap();
            } else if c > node_ch {
                if self.nodes[node].right.is_none() {
                    let n: usize = self.new_node(c);
                    self.nodes[node].right = Some(n);
                }
                node = self.nodes[node].right.unwrap();
            } else {
                if index == chars.len() - 1 {
                    let is_new: bool = !self.nodes[node].is_word;
                    self.nodes[node].is_word = true;
                    if is_new {
                        self.size += 1;
                    }
                    return Ok(is_new);
                }
                index += 1;
                if self.nodes[node].middle.is_none() {
                    let n: usize = self.new_node(chars[index]);
                    self.nodes[node].middle = Some(n);
                }
                node = self.nodes[node].middle.unwrap();
            }
        }
    }

    /// Like `insert`, but takes an optional word: `None` (Java's null) is rejected with Err.
    pub fn insert_opt(&mut self, word: Option<&str>) -> Result<bool, String> {
        match word {
            Some(w) => self.insert(w),
            None => Err("a word must be a non-empty string".to_string()),
        }
    }

    /// The node reached after matching all of `text` (non-empty), or None.
    fn find(&self, text: &[char]) -> Option<usize> {
        let mut node: Option<usize> = self.root;
        let mut index: usize = 0;
        while let Some(n) = node {
            let c: char = text[index];
            let node_ch: char = self.nodes[n].ch;
            if c < node_ch {
                node = self.nodes[n].left;
            } else if c > node_ch {
                node = self.nodes[n].right;
            } else if index == text.len() - 1 {
                return Some(n);
            } else {
                index += 1;
                node = self.nodes[n].middle;
            }
        }
        None
    }

    /// True if exactly `word` was inserted (a mere prefix of a stored word does not count).
    pub fn search(&self, word: &str) -> bool {
        if word.is_empty() {
            return false;
        }
        let chars: Vec<char> = word.chars().collect();
        match self.find(&chars) {
            Some(n) => self.nodes[n].is_word,
            None => false,
        }
    }

    /// Like `search`, but takes an optional word: `None` (Java's null) is simply not found.
    pub fn search_opt(&self, word: Option<&str>) -> bool {
        match word {
            Some(w) => self.search(w),
            None => false,
        }
    }

    /// Same as `search` (the Python `in` operator).
    pub fn contains(&self, word: &str) -> bool {
        self.search(word)
    }

    /// All stored words beginning with `prefix`, in alphabetical order (the empty prefix lists everything).
    pub fn starts_with(&self, prefix: &str) -> Vec<String> {
        let mut words: Vec<String> = Vec::new();
        let start: Option<usize>;
        let base: String;
        if prefix.is_empty() {
            start = self.root;
            base = String::new();
        } else {
            let chars: Vec<char> = prefix.chars().collect();
            let found: Option<usize> = self.find(&chars);
            let n: usize = match found {
                Some(n) => n,
                None => return Vec::new(),
            };
            if self.nodes[n].is_word {
                words.push(prefix.to_string());
            }
            start = self.nodes[n].middle;
            base = prefix.to_string();
        }
        let mut stack: Vec<Frame> = Vec::new();
        stack.push(Frame { node: start, text: base, emit: false });
        // in-order walk: left subtree, this character (and the word ending here), middle subtree, then right subtree
        while let Some(frame) = stack.pop() {
            let n: usize = match frame.node {
                Some(n) => n,
                None => continue,
            };
            if !frame.emit {
                let ch: char = self.nodes[n].ch;
                let mut with_ch: String = frame.text.clone();
                with_ch.push(ch);
                stack.push(Frame { node: self.nodes[n].right, text: frame.text.clone(), emit: false });
                stack.push(Frame { node: self.nodes[n].middle, text: with_ch.clone(), emit: false });
                if self.nodes[n].is_word {
                    stack.push(Frame { node: Some(n), text: with_ch.clone(), emit: true });
                }
                stack.push(Frame { node: self.nodes[n].left, text: frame.text.clone(), emit: false });
            } else {
                words.push(frame.text.clone());
            }
        }
        words
    }

    /// Follows a path of 'l' / 'm' / 'r' steps from the root and returns the character found there, if any.
    fn char_at_path(&self, steps: &str) -> Option<char> {
        let mut node: Option<usize> = self.root;
        for step in steps.chars() {
            let n: usize = match node {
                Some(n) => n,
                None => return None,
            };
            node = if step == 'l' {
                self.nodes[n].left
            } else if step == 'm' {
                self.nodes[n].middle
            } else {
                self.nodes[n].right
            };
        }
        match node {
            Some(n) => Some(self.nodes[n].ch),
            None => None,
        }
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

fn to_strings(items: &[&str]) -> Vec<String> {
    items.iter().map(|s| s.to_string()).collect()
}

fn shape_matches_prompt(tree: &TernarySearchTree) -> bool {
    let expected: Vec<(&str, char)> = vec![
        ("", 'c'),
        ("l", 'b'),
        ("r", 'w'),
        ("m", 'o'),
        ("ll", 'a'),
        ("lm", 'e'),
        ("llm", 'x'),
        ("mm", 'd'),
        ("mml", 'b'),
        ("mmm", 'e'),
        ("rm", 'a'),
        ("rmm", 'r'),
        ("rmr", 'e'),
    ];
    for (path, ch) in expected.iter() {
        if tree.char_at_path(path) != Some(*ch) {
            return false;
        }
    }
    true
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_words: Vec<&str> = vec!["code", "cob", "be", "ax", "war", "we"];
    let mut tree = TernarySearchTree::new();
    let mut all_new: bool = true;
    for w in prompt_words.iter() {
        all_new = all_new && tree.insert(w) == Ok(true);
    }
    t.check(1, all_new && tree.size() == 6, "the prompt's six words are all inserted as new");

    let mut all_found: bool = true;
    for w in prompt_words.iter() {
        all_found = all_found && tree.search(w);
    }
    t.check(2, all_found, "every inserted word is found");

    let absent: Vec<&str> = vec!["co", "cod", "codes", "b", "a", "wa", "w", "x", "cat", "zebra", "wars", "web"];
    let mut wrongly_found: Vec<String> = Vec::new();
    for w in absent.iter() {
        if tree.search(w) {
            wrongly_found.push(w.to_string());
        }
    }
    t.check(
        3,
        wrongly_found.is_empty(),
        &format!("prefixes and unrelated words are not found | Wrongly found: {:?}", wrongly_found),
    );

    t.check(
        4,
        shape_matches_prompt(&tree),
        "the tree has exactly the prompt's shape (b, o, w under c; cob hangs LEFT of the d in cod; 'we' is the RIGHT sibling of the a in war)",
    );

    let again: bool = tree.insert("code") == Ok(false);
    t.check(5, again && tree.size() == 6, "inserting a word again is a no-op that reports false");
    tree.insert("codes").unwrap();
    tree.insert("co").unwrap();
    t.check(
        6,
        tree.search("co")
            && tree.search("code")
            && tree.search("codes")
            && !tree.search("cod")
            && tree.size() == 8,
        "words that are prefixes of each other coexist (co, code, codes) while the unstored 'cod' is still absent",
    );

    t.check(
        7,
        tree.starts_with("co") == to_strings(&["co", "cob", "code", "codes"])
            && tree.starts_with("w") == to_strings(&["war", "we"])
            && tree.starts_with("zz").is_empty(),
        &format!("prefix listing in alphabetical order | Got: {:?}", tree.starts_with("co")),
    );
    t.check(
        8,
        tree.starts_with("") == to_strings(&["ax", "be", "co", "cob", "code", "codes", "war", "we"]),
        "the empty prefix lists every word, sorted",
    );

    // The Python test also passes the non-string 5, which Rust's types rule out; None (null) is the nearest case.
    let mut not_raised: Vec<String> = Vec::new();
    let bad_words: Vec<Option<&str>> = vec![Some(""), None];
    for bad_word in bad_words.iter() {
        let r: Result<bool, String> = tree.insert_opt(*bad_word);
        if r.is_ok() {
            not_raised.push(format!("{:?}", bad_word));
        }
    }
    t.check(
        9,
        not_raised.is_empty()
            && !tree.search("")
            && !tree.search_opt(None)
            && !TernarySearchTree::new().search("x"),
        "empty and null words return Err on insert; searching an empty tree or for \"\" is just false",
    );

    let mut rng = Rng::new(155);
    let mut bad: u32 = 0;
    for _round in 0..300 {
        let count: usize = rng.next_int(26) as usize;
        let mut random = TernarySearchTree::new();
        let mut stored: BTreeSet<String> = BTreeSet::new();
        for _i in 0..count {
            let len: usize = 1 + rng.next_int(5) as usize;
            let word: String = random_word(&mut rng, len);
            random.insert(&word).unwrap();
            stored.insert(word);
        }
        let mut probes: Vec<String> = Vec::new();
        for _i in 0..40 {
            let len: usize = 1 + rng.next_int(6) as usize;
            probes.push(random_word(&mut rng, len));
        }
        let pick: usize = rng.next_int(probes.len() as u64) as usize;
        let prefix: String = probes[pick].clone();
        let mut ok: bool = random.size() == stored.len();
        for p in probes.iter() {
            ok = ok && (random.search(p) == stored.contains(p));
        }
        let all_sorted: Vec<String> = stored.iter().cloned().collect();
        ok = ok && random.starts_with("") == all_sorted;
        let mut expected_with_prefix: Vec<String> = Vec::new();
        for w in stored.iter() {
            if w.starts_with(prefix.as_str()) {
                expected_with_prefix.push(w.clone());
            }
        }
        ok = ok && random.starts_with(&prefix) == expected_with_prefix;
        if !ok {
            bad += 1;
        }
    }
    t.check(
        10,
        bad == 0,
        &format!(
            "300 seeded random dictionaries: size, search, prefix listing and full listing all match a BTreeSet | Bad: {}",
            bad
        ),
    );

    let mut long_tree = TernarySearchTree::new();
    let long_word: String = "a".repeat(50_000);
    long_tree.insert(&long_word).unwrap();
    let shorter_word: String = "a".repeat(49_999);
    t.check(
        11,
        long_tree.search(&long_word) && !long_tree.search(&shorter_word),
        "a 50000-letter word (no recursion)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
