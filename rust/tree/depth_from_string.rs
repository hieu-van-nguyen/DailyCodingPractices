// This problem was asked by LinkedIn.
//
// You are given a binary tree in a peculiar string representation. Each node is
// written in the form (lr), where l corresponds to the left child and r
// corresponds to the right child.
//
// If either l or r is null, it will be represented as a zero. Otherwise, it will
// be represented by a new (lr) pair.
//
// Here are a few examples:
//
// A root node with no children: (00)
// A root node with two children: ((00)(00))
// An unbalanced tree with three consecutive left children: ((((00)0)0)0)
// Given this representation, determine the depth of the tree.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;

/// Depth is the number of nodes on the longest root-to-leaf path, which in this notation is the deepest
/// nesting of parentheses: "(00)" is 1, "((00)(00))" is 2 and "((((00)0)0)0)" is 4. The lone string "0" is an
/// empty tree with depth 0.
///
/// One left-to-right pass with an explicit stack (no recursion, so a tree 100000 levels deep is fine). The
/// stack holds, for every node still open, how many of its two children have been completed:
/// - '(' opens a node (its parent must not already have two children);
/// - '0' completes a null child of the open node;
/// - ')' closes the node, which must have exactly two children, and completes it as a child of its
///   parent.
///
/// The deepest the stack ever gets is the depth. Anything else (`None` or empty text, wrong characters, a node
/// with fewer or more than two children, unbalanced brackets, text after the root) returns `Err`.
///
/// Time Complexity: O(n)
/// Space Complexity: O(depth)
pub fn tree_depth(text: Option<&str>) -> Result<i32, String> {
    let text: &str = match text {
        Some(s) => s,
        None => return Err("expected a non-empty string".to_string()),
    };
    if text.is_empty() {
        return Err("expected a non-empty string".to_string());
    }
    if text == "0" {
        return Ok(0);
    }
    let bytes: &[u8] = text.as_bytes();
    let mut open_nodes: Vec<u8> = Vec::new(); // children completed so far, per open node
    let mut depth: i32 = 0;
    let mut root_closed = false;
    for position in 0..bytes.len() {
        let ch: u8 = bytes[position];
        if root_closed {
            return Err(format!("unexpected text after the root at position {}", position));
        }
        if ch == b'(' {
            let parent_full = match open_nodes.last() {
                Some(&count) => count >= 2,
                None => false,
            };
            if parent_full {
                return Err(format!("a node has more than two children at position {}", position));
            }
            open_nodes.push(0);
            let size = open_nodes.len() as i32;
            if size > depth {
                depth = size;
            }
        } else if ch == b'0' {
            let misplaced = match open_nodes.last() {
                Some(&count) => count >= 2,
                None => true,
            };
            if misplaced {
                return Err(format!("misplaced null child at position {}", position));
            }
            if let Some(top) = open_nodes.last_mut() {
                *top += 1;
            }
        } else if ch == b')' {
            let complete = match open_nodes.last() {
                Some(&count) => count == 2,
                None => false,
            };
            if !complete {
                return Err(format!("a node must have exactly two children at position {}", position));
            }
            open_nodes.pop();
            if let Some(top) = open_nodes.last_mut() {
                *top += 1;
            } else {
                root_closed = true;
            }
        } else {
            return Err(format!("unexpected character '{}' at position {}", ch as char, position));
        }
    }
    if !root_closed {
        return Err("unbalanced parentheses".to_string());
    }
    Ok(depth)
}

/// Independent oracle: recursive-descent parser that returns the depth of the subtree it reads.
pub fn tree_depth_recursive(text: &str) -> Result<i32, String> {
    let bytes: &[u8] = text.as_bytes();
    let mut position: usize = 0;
    let depth = parse_child(bytes, &mut position)?;
    if position != bytes.len() {
        return Err("trailing text".to_string());
    }
    Ok(depth)
}

fn parse_child(bytes: &[u8], position: &mut usize) -> Result<i32, String> {
    if *position >= bytes.len() {
        return Err("unexpected end".to_string());
    }
    if bytes[*position] == b'0' {
        *position += 1;
        return Ok(0);
    }
    if bytes[*position] != b'(' {
        return Err("unexpected character".to_string());
    }
    *position += 1;
    let left = parse_child(bytes, position)?;
    let right = parse_child(bytes, position)?;
    if *position >= bytes.len() || bytes[*position] != b')' {
        return Err("expected )".to_string());
    }
    *position += 1;
    Ok(1 + if left > right { left } else { right })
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

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
    }
}

/// Tree used by the random tests: `None` is an empty subtree.
struct T {
    left: Option<Box<T>>,
    right: Option<Box<T>>,
}

fn random_tree(rng: &mut Rng, budget: usize) -> Option<Box<T>> {
    if budget == 0 || rng.next_f64() < 0.25 {
        return None;
    }
    if rng.next_f64() < 0.85 {
        let left = random_tree(rng, budget - 1);
        let right = random_tree(rng, budget - 1);
        return Some(Box::new(T { left: left, right: right }));
    }
    Some(Box::new(T { left: None, right: None }))
}

fn write(node: &Option<Box<T>>) -> String {
    match node {
        None => "0".to_string(),
        Some(n) => format!("({}{})", write(&n.left), write(&n.right)),
    }
}

fn true_depth(node: &Option<Box<T>>) -> i32 {
    match node {
        None => 0,
        Some(n) => {
            let l = true_depth(&n.left);
            let r = true_depth(&n.right);
            1 + if l > r { l } else { r }
        }
    }
}

fn depth_or_error(text: &str, recursive: bool) -> i32 {
    let result = if recursive { tree_depth_recursive(text) } else { tree_depth(Some(text)) };
    match result {
        Ok(d) => d,
        Err(_) => -1,
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let texts: Vec<&str> = vec![
        "(00)",
        "((00)(00))",
        "((((00)0)0)0)",
        "0",
        "(0(00))",
        "((00)0)",
        "(((00)0)(0(00)))",
        "((0(00))((00)0))",
    ];
    let expecteds: Vec<i32> = vec![1, 2, 4, 0, 2, 2, 3, 3];
    let mut number: u32 = 0;
    for i in 0..texts.len() {
        number += 1;
        let result = depth_or_error(texts[i], false);
        let oracle = depth_or_error(texts[i], true);
        t.check(
            number,
            result == expecteds[i] && expecteds[i] == oracle,
            &format!("{} | Expected: {}, Got: {}", texts[i], expecteds[i], result),
        );
    }

    let malformed: Vec<&str> = vec![
        "", "(", ")", "(0)", "(000)", "(00", "(00))", "((00)", "(00)(00)", "00", "(0 0)", "(a0)", "(0(00)0)",
        "((00)(00)(00))", ")(", "(()0)", "(00)0", "()",
    ];
    number += 1;
    let mut accepted: Vec<String> = Vec::new();
    for &text in malformed.iter() {
        match tree_depth(Some(text)) {
            Ok(_) => accepted.push(text.to_string()),
            Err(_) => {}
        }
    }
    t.check(
        number,
        accepted.is_empty(),
        &format!(
            "{} malformed strings all throw IllegalArgumentException | Accepted: {:?}",
            malformed.len(),
            accepted
        ),
    );

    // Python also feeds ints and lists; Rust's type system rules those out, so None is the nearest case.
    number += 1;
    let null_rejected = tree_depth(None).is_err();
    t.check(number, null_rejected, "null input throws IllegalArgumentException");

    number += 1;
    let mut rng = Rng::new(161);
    let mut bad: Vec<String> = Vec::new();
    let mut depths: BTreeSet<i32> = BTreeSet::new();
    for round in 0..1500 {
        let budget = rng.next_int(8);
        let tree = random_tree(&mut rng, budget);
        let text = write(&tree);
        let expected = true_depth(&tree);
        depths.insert(expected);
        if depth_or_error(&text, false) != expected || depth_or_error(&text, true) != expected {
            bad.push(text);
        }
    }
    let depth_list: Vec<i32> = depths.iter().cloned().collect();
    let bad_head = &bad[..bad.len().min(2)];
    t.check(
        number,
        bad.is_empty() && depths.len() >= 6,
        &format!(
            "1500 seeded random trees: depth equals the structural depth (depths seen: {:?}) | Bad: {:?}",
            depth_list, bad_head
        ),
    );

    number += 1;
    bad = Vec::new();
    for round in 0..1500 {
        let budget = 1 + rng.next_int(6);
        let tree = random_tree(&mut rng, budget);
        let text = write(&tree);
        let mut mutated: Vec<u8> = text.as_bytes().to_vec();
        let index = rng.next_int(mutated.len());
        let choices: [u8; 3] = [b'(', b')', b'0'];
        mutated[index] = choices[rng.next_int(3)];
        let corrupted = String::from_utf8(mutated).unwrap();
        if depth_or_error(&corrupted, false) != depth_or_error(&corrupted, true) {
            bad.push(corrupted);
        }
    }
    let bad_head2 = &bad[..bad.len().min(2)];
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "1500 randomly corrupted strings: the stack parser and the recursive parser agree on validity and depth | Bad: {:?}",
            bad_head2
        ),
    );

    number += 1;
    let n: usize = 100_000;
    let mut deep = String::new();
    deep.push_str(&"(".repeat(n));
    deep.push_str("00)");
    deep.push_str(&"0)".repeat(n - 1));
    let deep_result = match tree_depth(Some(deep.as_str())) {
        Ok(d) => d,
        Err(_) => -1,
    };
    t.check(
        number,
        deep_result == n as i32,
        &format!("a left-leaning tree {} levels deep (no recursion limit) | Got: {}", n, deep_result),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
