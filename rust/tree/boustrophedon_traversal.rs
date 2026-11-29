// This problem was asked by Morgan Stanley.
//
// In Ancient Greece, it was common to write text with the first line going
// left to right, the second line going right to left, and continuing to go
// back and forth. This style was called "boustrophedon".
//
// Given a binary tree, write an algorithm to print the nodes in
// boustrophedon order.
//
// For example, given the following tree:
//
//        1
//     /     \
//   2         3
//  / \       / \
// 4   5     6   7
//
// You should return [1, 3, 2, 4, 5, 6, 7]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, VecDeque};

pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

impl Node {
    pub fn leaf(val: i32) -> Option<Box<Node>> {
        Some(Box::new(Node { val, left: None, right: None }))
    }

    pub fn new(val: i32, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Option<Box<Node>> {
        Some(Box::new(Node { val, left, right }))
    }
}

/// Level-order traversal in which every second level is read backwards. Process one whole level at a time
/// from a queue, collecting its values left to right; reverse that level's list when the level number is odd
/// (the first level, number 0, goes left to right; the next goes right to left; and so on). The levels are
/// concatenated into one list. An empty tree gives an empty list.
///
/// Time Complexity: O(n)
/// Space Complexity: O(w) for the widest level w, plus the output
pub fn boustrophedon(root: &Option<Box<Node>>) -> Vec<i32> {
    let mut order: Vec<i32> = Vec::new();
    let mut queue: VecDeque<&Node> = VecDeque::new();
    if let Some(r) = root {
        queue.push_back(&**r);
    }
    let mut level: i32 = 0;
    while !queue.is_empty() {
        let mut values: Vec<i32> = Vec::new();
        let count = queue.len();
        for _ in 0..count {
            let node = queue.pop_front().unwrap();
            values.push(node.val);
            if let Some(l) = &node.left {
                queue.push_back(&**l);
            }
            if let Some(r) = &node.right {
                queue.push_back(&**r);
            }
        }
        if level % 2 == 1 {
            values.reverse();
        }
        order.extend(values);
        level += 1;
    }
    order
}

fn walk(node: &Option<Box<Node>>, depth: i32, levels: &mut BTreeMap<i32, Vec<i32>>) {
    if let Some(n) = node {
        levels.entry(depth).or_insert_with(Vec::new).push(n.val);
        walk(&n.left, depth + 1, levels);
        walk(&n.right, depth + 1, levels);
    }
}

/// Independent oracle: a depth-first walk groups values by depth; odd depths are reversed.
pub fn boustrophedon_by_depth(root: &Option<Box<Node>>) -> Vec<i32> {
    let mut levels: BTreeMap<i32, Vec<i32>> = BTreeMap::new();
    walk(root, 0, &mut levels);
    let mut result: Vec<i32> = Vec::new();
    for (depth, vals) in levels.iter() {
        let mut values: Vec<i32> = vals.clone();
        if depth % 2 == 1 {
            values.reverse();
        }
        result.extend(values);
    }
    result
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

fn random_tree(rng: &mut Rng, depth: i32, next_label: &mut i32) -> Option<Box<Node>> {
    if depth == 0 || rng.next_f64() < 0.25 {
        return None;
    }
    let label = *next_label;
    *next_label += 1;
    let left = random_tree(rng, depth - 1, next_label);
    let right = random_tree(rng, depth - 1, next_label);
    Node::new(label, left, right)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let tree = Node::new(
        1,
        Node::new(2, Node::leaf(4), Node::leaf(5)),
        Node::new(3, Node::leaf(6), Node::leaf(7)),
    );
    let result = boustrophedon(&tree);
    t.check(
        1,
        result == vec![1, 3, 2, 4, 5, 6, 7],
        &format!("prompt example | Expected: [1, 3, 2, 4, 5, 6, 7], Got: {:?}", result),
    );

    let empty: Option<Box<Node>> = None;
    t.check(2, boustrophedon(&empty).is_empty(), "empty tree");
    t.check(3, boustrophedon(&Node::leaf(9)) == vec![9], "single node");

    // Four levels: level 3 is odd, so it is reversed again.
    let perfect = Node::new(
        1,
        Node::new(
            2,
            Node::new(4, Node::leaf(8), Node::leaf(9)),
            Node::new(5, Node::leaf(10), Node::leaf(11)),
        ),
        Node::new(
            3,
            Node::new(6, Node::leaf(12), Node::leaf(13)),
            Node::new(7, Node::leaf(14), Node::leaf(15)),
        ),
    );
    let result = boustrophedon(&perfect);
    let expected: Vec<i32> = vec![1, 3, 2, 4, 5, 6, 7, 15, 14, 13, 12, 11, 10, 9, 8];
    t.check(
        4,
        result == expected,
        &format!(
            "four levels: left-to-right, right-to-left, left-to-right, right-to-left | Got: {:?}",
            result
        ),
    );

    let left_chain = Node::new(1, Node::new(2, Node::new(3, Node::leaf(4), None), None), None);
    let right_chain = Node::new(1, None, Node::new(2, None, Node::leaf(3)));
    let ok = boustrophedon(&left_chain) == vec![1, 2, 3, 4] && boustrophedon(&right_chain) == vec![1, 2, 3];
    t.check(5, ok, "chains have one node per level, so the order is unchanged");

    let uneven = Node::new(
        1,
        Node::new(2, None, Node::leaf(5)),
        Node::new(3, Node::leaf(6), None),
    );
    let result = boustrophedon(&uneven);
    t.check(
        6,
        result == vec![1, 3, 2, 5, 6],
        &format!("missing children are skipped, levels stay aligned | Got: {:?}", result),
    );

    let mut rng = Rng::new(77);
    let mut next_label: i32 = 0;
    let mut bad: i32 = 0;
    for _round in 0..400 {
        let tr = random_tree(&mut rng, 6, &mut next_label);
        if boustrophedon(&tr) != boustrophedon_by_depth(&tr) {
            bad += 1;
        }
    }
    t.check(
        7,
        bad == 0,
        &format!("400 seeded random trees match the depth-grouped oracle | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
