// This problem was asked by Amazon.
//
// Huffman coding is a method of encoding characters based on their
// frequency. Each letter is assigned a variable-length binary string, such
// as 0101 or 111110, where shorter lengths correspond to more common
// letters. To accomplish this, a binary tree is built such that the path
// from the root to any leaf uniquely maps to a character. When traversing
// the path, descending to a left child corresponds to a 0 in the prefix,
// while descending right corresponds to 1.
//
// Here is an example tree (note that only the leaf nodes have letters):
//
//         *
//       /   \
//     *       *
//    / \     / \
//   *   a   t   *
//  /             \
// c               s
//
// With this encoding, cats would be represented as 0000110111.
//
// Given a dictionary of character frequencies, build a Huffman tree, and use
// it to determine a mapping between characters and their encoded binary
// strings.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Reverse;
use std::collections::{BTreeMap, BTreeSet, BinaryHeap, HashMap};

/// Small splitmix64 generator (no `rand` crate available).
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

/// Tree node; `ch` is set on leaves only.
pub struct HuffmanNode {
    pub ch: Option<char>,
    pub left: Option<Box<HuffmanNode>>,
    pub right: Option<Box<HuffmanNode>>,
}

impl HuffmanNode {
    pub fn leaf(ch: char) -> HuffmanNode {
        HuffmanNode { ch: Some(ch), left: None, right: None }
    }

    pub fn node(left: Option<HuffmanNode>, right: Option<HuffmanNode>) -> HuffmanNode {
        HuffmanNode {
            ch: None,
            left: left.map(Box::new),
            right: right.map(Box::new),
        }
    }
}

/// Greedy merging with a min-heap. Start with one leaf per character, weighted by its frequency. Repeatedly
/// remove the two lightest trees and join them under a new internal node whose weight is their sum, until one
/// tree remains. Rare characters therefore end up deep and common ones near the root, and the result minimises
/// the total encoded length (sum of frequency x code length). The lighter tree becomes the left child (code
/// bit 0). A running counter breaks ties between equal weights, so the output is deterministic and nodes are
/// never compared.
///
/// Returns the root, or None for an empty list. A single character gets a root that is itself the leaf.
/// Frequencies must be positive (Err otherwise). The frequencies are a slice of (char, count) pairs in
/// insertion order, so the insertion order decides ties (as in Python's dict).
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn build_huffman_tree(frequencies: &[(char, i32)]) -> Result<Option<HuffmanNode>, String> {
    for &(_, freq) in frequencies.iter() {
        if freq <= 0 {
            return Err("frequencies must be positive".to_string());
        }
    }

    // Trees live in `trees`, indexed by their insertion order (the heap tie-breaker).
    let mut trees: Vec<Option<HuffmanNode>> = Vec::new();
    let mut heap: BinaryHeap<Reverse<(i64, usize)>> = BinaryHeap::new();
    for &(ch, freq) in frequencies.iter() {
        let order = trees.len();
        trees.push(Some(HuffmanNode::leaf(ch)));
        heap.push(Reverse((freq as i64, order)));
    }
    while heap.len() > 1 {
        let Reverse((wa, oa)) = heap.pop().unwrap();
        let Reverse((wb, ob)) = heap.pop().unwrap();
        let a = trees[oa].take().unwrap();
        let b = trees[ob].take().unwrap();
        let order = trees.len();
        trees.push(Some(HuffmanNode::node(Some(a), Some(b))));
        heap.push(Reverse((wa + wb, order)));
    }
    match heap.pop() {
        None => Ok(None),
        Some(Reverse((_, order))) => Ok(trees[order].take()),
    }
}

/// Walks the tree: left is 0, right is 1, and the path to a leaf is its code. A tree that is only a single leaf
/// has an empty path, but a code must have at least one bit, so that lone character gets "0". Works for any
/// tree, including the prompt's (which is not an optimal one).
///
/// Time Complexity: O(total code length)
/// Space Complexity: O(total code length)
pub fn codes_from_tree(root: &Option<HuffmanNode>) -> BTreeMap<char, String> {
    let mut codes: BTreeMap<char, String> = BTreeMap::new();
    let root_node: &HuffmanNode = match root {
        None => return codes,
        Some(r) => r,
    };
    if let Some(c) = root_node.ch {
        codes.insert(c, "0".to_string());
        return codes;
    }

    let mut stack: Vec<(&HuffmanNode, String)> = Vec::new();
    stack.push((root_node, String::new()));
    while let Some((node, prefix)) = stack.pop() {
        if let Some(c) = node.ch {
            codes.insert(c, prefix);
            continue;
        }
        if let Some(r) = &node.right {
            stack.push((&**r, format!("{}1", prefix)));
        }
        if let Some(l) = &node.left {
            stack.push((&**l, format!("{}0", prefix)));
        }
    }
    codes
}

/// The mapping the prompt asks for: character -> binary string.
pub fn huffman_codes(frequencies: &[(char, i32)]) -> Result<BTreeMap<char, String>, String> {
    let tree = build_huffman_tree(frequencies)?;
    Ok(codes_from_tree(&tree))
}

/// Concatenates the code of every character; a character without a code is an Err (NoSuchElement).
pub fn encode(text: &str, codes: &BTreeMap<char, String>) -> Result<String, String> {
    let mut bits = String::new();
    for c in text.chars() {
        match codes.get(&c) {
            None => return Err(format!("no code for character '{}'", c)),
            Some(code) => bits.push_str(code),
        }
    }
    Ok(bits)
}

/// Reads the prefix-free bit string back into text; bits ending mid-code are an Err.
pub fn decode(bits: &str, codes: &BTreeMap<char, String>) -> Result<String, String> {
    let mut reverse: HashMap<String, char> = HashMap::new();
    for (ch, code) in codes.iter() {
        reverse.insert(code.clone(), *ch);
    }
    let mut text = String::new();
    let mut current = String::new();
    for bit in bits.chars() {
        current.push(bit);
        if let Some(c) = reverse.get(&current) {
            text.push(*c);
            current.clear();
        }
    }
    if !current.is_empty() {
        return Err("bits end in the middle of a code".to_string());
    }
    Ok(text)
}

/// Independent oracle for the minimum total encoded length: with the classic fact that the cost equals the sum
/// of every merged weight, found here by repeatedly merging the two smallest values of a plain sorted list (no
/// tree, no heap).
pub fn optimal_cost(frequencies: &[(char, i32)]) -> i64 {
    let mut weights: Vec<i64> = Vec::new();
    for &(_, f) in frequencies.iter() {
        weights.push(f as i64);
    }
    weights.sort();
    let mut cost: i64 = 0;
    while weights.len() > 1 {
        let merged = weights[0] + weights[1];
        cost += merged;
        let mut next: Vec<i64> = weights[2..].to_vec();
        next.push(merged);
        next.sort();
        weights = next;
    }
    cost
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

fn prefix_free(code_map: &BTreeMap<char, String>) -> bool {
    let values: Vec<String> = code_map.values().cloned().collect();
    for i in 0..values.len() {
        for j in 0..values.len() {
            if i != j && values[j].starts_with(values[i].as_str()) {
                return false;
            }
        }
    }
    true
}

fn freq_of(freqs: &[(char, i32)], ch: char) -> i64 {
    for &(c, f) in freqs.iter() {
        if c == ch {
            return f as i64;
        }
    }
    0
}

fn total_cost(freqs: &[(char, i32)], codes: &BTreeMap<char, String>) -> i64 {
    let mut cost: i64 = 0;
    for (ch, code) in codes.iter() {
        cost += freq_of(freqs, *ch) * (code.len() as i64);
    }
    cost
}

fn sorted_lengths(codes: &BTreeMap<char, String>) -> Vec<usize> {
    let mut lengths: Vec<usize> = Vec::new();
    for code in codes.values() {
        lengths.push(code.len());
    }
    lengths.sort();
    lengths
}

fn code_map(pairs: &[(char, &str)]) -> BTreeMap<char, String> {
    let mut m: BTreeMap<char, String> = BTreeMap::new();
    for &(c, s) in pairs.iter() {
        m.insert(c, s.to_string());
    }
    m
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_tree: Option<HuffmanNode> = Some(HuffmanNode::node(
        Some(HuffmanNode::node(
            Some(HuffmanNode::node(Some(HuffmanNode::leaf('c')), None)),
            Some(HuffmanNode::leaf('a')),
        )),
        Some(HuffmanNode::node(
            Some(HuffmanNode::leaf('t')),
            Some(HuffmanNode::node(None, Some(HuffmanNode::leaf('s')))),
        )),
    ));
    let mut codes = codes_from_tree(&prompt_tree);
    let prompt_codes = code_map(&[('c', "000"), ('a', "01"), ('t', "10"), ('s', "111")]);
    t.check(
        1,
        codes == prompt_codes && encode("cats", &codes) == Ok("0000110111".to_string()),
        &format!("the prompt's tree encodes 'cats' as 0000110111 | Got: {:?}", codes),
    );

    let frequencies: Vec<(char, i32)> = vec![('a', 45), ('b', 13), ('c', 12), ('d', 16), ('e', 9), ('f', 5)];
    codes = huffman_codes(&frequencies).unwrap();
    let cost = total_cost(&frequencies, &codes);
    t.check(
        2,
        cost == 224 && cost == optimal_cost(&frequencies) && sorted_lengths(&codes) == vec![1, 3, 3, 3, 4, 4],
        &format!("the textbook example: total cost 224 and code lengths 1, 3, 3, 3, 4, 4 | Got: {:?}", codes),
    );

    let mut max_len: usize = 0;
    for code in codes.values() {
        max_len = max_len.max(code.len());
    }
    let mut kraft_scaled: i64 = 0; // sum of 2^-len scaled by 2^maxLen, so the check is exact
    for code in codes.values() {
        kraft_scaled += 1i64 << (max_len - code.len());
    }
    t.check(
        3,
        prefix_free(&codes) && kraft_scaled == (1i64 << max_len),
        &format!(
            "no code is a prefix of another and the code space is exactly full (Kraft sum {}/{})",
            kraft_scaled,
            1i64 << max_len
        ),
    );

    let text = "abacabadabacabaeabacabadabacabaf";
    let mut counts: Vec<(char, i32)> = Vec::new();
    for ch in text.chars() {
        let mut found = false;
        for entry in counts.iter_mut() {
            if entry.0 == ch {
                entry.1 += 1;
                found = true;
                break;
            }
        }
        if !found {
            counts.push((ch, 1));
        }
    }
    let text_codes = huffman_codes(&counts).unwrap();
    let bits = encode(text, &text_codes).unwrap();
    let ok = decode(&bits, &text_codes) == Ok(text.to_string());
    t.check(
        4,
        ok,
        &format!(
            "encoding then decoding gives the text back ({} bits for {} characters)",
            bits.len(),
            text.len()
        ),
    );

    let single: Vec<(char, i32)> = vec![('x', 7)];
    t.check(
        5,
        huffman_codes(&single).unwrap() == code_map(&[('x', "0")]),
        "a single character still gets one bit",
    );
    let empty: Vec<(char, i32)> = Vec::new();
    t.check(6, huffman_codes(&empty).unwrap().is_empty(), "no characters, no codes");

    let equal_freqs: Vec<(char, i32)> = vec![('p', 5), ('q', 5), ('r', 5), ('s', 5)];
    codes = huffman_codes(&equal_freqs).unwrap();
    t.check(
        7,
        sorted_lengths(&codes) == vec![2, 2, 2, 2],
        &format!("four equal frequencies give four 2-bit codes | Got: {:?}", codes),
    );

    let frequencies_copy: Vec<(char, i32)> = frequencies.clone();
    t.check(
        8,
        huffman_codes(&frequencies).unwrap() == huffman_codes(&frequencies_copy).unwrap(),
        "the same input always gives the same codes",
    );

    let zero_freq: Vec<(char, i32)> = vec![('a', 0)];
    if huffman_codes(&zero_freq).is_err() {
        t.check(9, true, "non-positive frequency returns an error (IllegalArgumentException)");
    } else {
        t.check(9, false, "zero frequency | Expected: error");
    }

    let mut rng = Rng(91);
    let mut bad: Vec<Vec<(char, i32)>> = Vec::new();
    for _round in 0..300 {
        let mut freqs: Vec<(char, i32)> = Vec::new();
        let size = 2 + rng.next_int(8);
        for i in 0..size {
            let ch = (b'a' + (i as u8)) as char;
            let f = 1 + rng.next_int(30) as i32;
            freqs.push((ch, f));
        }
        let random_codes = huffman_codes(&freqs).unwrap();
        let mut freq_keys: BTreeSet<char> = BTreeSet::new();
        for &(c, _) in freqs.iter() {
            freq_keys.insert(c);
        }
        let mut code_keys: BTreeSet<char> = BTreeSet::new();
        for c in random_codes.keys() {
            code_keys.insert(*c);
        }
        if total_cost(&freqs, &random_codes) != optimal_cost(&freqs)
            || !prefix_free(&random_codes)
            || code_keys != freq_keys
        {
            bad.push(freqs);
        }
    }
    let bad_text = if bad.is_empty() { "[]".to_string() } else { format!("{:?}", bad[0]) };
    t.check(
        10,
        bad.is_empty(),
        &format!(
            "300 seeded random alphabets: prefix-free codes with the minimum possible total length | Bad: {}",
            bad_text
        ),
    );

    // Java-specific extras: decode/encode error handling.
    let decode_fails = decode("0", &code_map(&[('a', "00"), ('b', "01")])).is_err();
    let encode_fails = encode("z", &huffman_codes(&frequencies).unwrap()).is_err();
    t.check(
        11,
        decode_fails && encode_fails,
        "bits ending mid-code return an error (IllegalArgumentException); an unknown character returns an error (NoSuchElementException)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
