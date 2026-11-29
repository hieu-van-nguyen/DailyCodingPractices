// This problem was asked by Uber.
//
// Given a binary tree and an integer k, return whether there exists a root-to-leaf path that sums up to k.
//
// For example, given k = 18 and the following binary tree:
//
// ```
//     8
//    / \
//   4   13
//  / \   \
// 2   6   19
// ```
//
// Return True since the path 8 -> 4 -> 6 sums to 18

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;
use std::thread;

pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

impl Node {
    pub fn new(val: i32) -> Node {
        Node { val, left: None, right: None }
    }
}

fn leaf(val: i32) -> Option<Box<Node>> {
    Some(Box::new(Node::new(val)))
}

fn mk(val: i32, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Option<Box<Node>> {
    Some(Box::new(Node { val, left, right }))
}

/// Depth-first search carrying the sum of the path so far (iteratively, so a very deep tree cannot overflow the
/// stack). The sum is only tested at a LEAF, a node with no children, because the path must run all the way
/// from the root down to a leaf: for [8, 4] with k = 12, 8 -> 4 is a path to the node 4, but 4 is not a leaf if
/// it has children. Values may be negative, so a partial sum above k proves nothing and nothing is pruned. An
/// empty tree has no paths, so false. Path sums are accumulated in an i64.
///
/// Time Complexity: O(n)
/// Space Complexity: O(h) for height h
pub fn has_path_sum(root: &Option<Box<Node>>, k: i64) -> bool {
    let root_node: &Node = match root.as_deref() {
        None => return false,
        Some(n) => n,
    };
    let mut stack: Vec<(&Node, i64)> = Vec::new();
    stack.push((root_node, root_node.val as i64));
    while let Some((node, total)) = stack.pop() {
        if node.left.is_none() && node.right.is_none() {
            if total == k {
                return true;
            }
            continue;
        }
        if let Some(l) = node.left.as_deref() {
            stack.push((l, total + l.val as i64));
        }
        if let Some(r) = node.right.as_deref() {
            stack.push((r, total + r.val as i64));
        }
    }
    false
}

/// Independent oracle: recursively list the sum of every root-to-leaf path (for shallow trees).
pub fn leaf_path_sums(root: &Option<Box<Node>>) -> Vec<i64> {
    let mut sums: Vec<i64> = Vec::new();
    let node: &Node = match root.as_deref() {
        None => return sums,
        Some(n) => n,
    };
    if node.left.is_none() && node.right.is_none() {
        sums.push(node.val as i64);
        return sums;
    }
    for child in [&node.left, &node.right] {
        for s in leaf_path_sums(child) {
            sums.push(node.val as i64 + s);
        }
    }
    sums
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

    fn next_int(&mut self, bound: u32) -> i32 {
        (self.next_u64() % (bound as u64)) as i32
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
    }
}

fn random_tree(rng: &mut Rng, depth: i32) -> Option<Box<Node>> {
    if depth == 0 || rng.next_f64() < 0.2 {
        return None;
    }
    let val: i32 = rng.next_int(15) - 5;
    let left = random_tree(rng, depth - 1);
    let right = random_tree(rng, depth - 1);
    mk(val, left, right)
}

fn run() -> u32 {
    let mut t = Tester { failures: 0 };

    let mut tree = mk(8, mk(4, leaf(2), leaf(6)), mk(13, None, leaf(19)));
    let ks: [i64; 8] = [18, 14, 40, 8, 12, 21, 0, 27];
    let expected: [bool; 8] = [true, true, true, false, false, false, false, false];
    let mut all_match = true;
    let mut got = String::new();
    for i in 0..ks.len() {
        let r = has_path_sum(&tree, ks[i]);
        all_match = all_match && (r == expected[i]);
        got.push_str(&format!("{}={} ", ks[i], r));
    }
    t.check(
        1,
        has_path_sum(&tree, 18),
        &format!("prompt example: 8 -> 4 -> 6 sums to 18 | Got: {}", has_path_sum(&tree, 18)),
    );
    let mut sorted: Vec<i64> = leaf_path_sums(&tree);
    sorted.sort();
    t.check(
        2,
        all_match && sorted == vec![14i64, 18, 40],
        &format!(
            "the root-to-leaf sums are exactly 14, 18, 40; partial paths (8, 12, 21, 27) do not count | Got: {}",
            got
        ),
    );

    t.check(3, !has_path_sum(&None, 0), "an empty tree has no path");
    t.check(
        4,
        has_path_sum(&leaf(5), 5) && !has_path_sum(&leaf(5), 4),
        "a single node is a root-to-leaf path",
    );

    tree = mk(1, mk(-2, leaf(1), leaf(3)), mk(-3, leaf(-2), None));
    t.check(
        5,
        has_path_sum(&tree, -4) && has_path_sum(&tree, 2) && !has_path_sum(&tree, -1),
        "negative values: 1 + -3 + -2 = -4 and 1 + -2 + 3 = 2 (no pruning on partial sums)",
    );

    let lopsided = mk(10, leaf(5), None);
    t.check(
        6,
        has_path_sum(&lopsided, 15) && !has_path_sum(&lopsided, 10),
        "a node with one child is not a leaf, so 10 alone does not count",
    );

    let mut test_number: u32 = 6;
    let mut rng = Rng::new(194);

    test_number += 1;
    let mut bad: u32 = 0;
    let mut first_bad = String::new();
    for _round in 0..1500 {
        let depth = rng.next_int(7);
        let random = random_tree(&mut rng, depth);
        let sums: BTreeSet<i64> = leaf_path_sums(&random).into_iter().collect();
        let mut k: i64 = -20;
        while k < 40 {
            if has_path_sum(&random, k) != sums.contains(&k) {
                if bad == 0 {
                    first_bad = format!("k={} sums={:?}", k, sums);
                }
                bad += 1;
            }
            k += 3;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!(
            "1500 seeded random trees x 20 targets agree with the set of all path sums | Bad: {} {}",
            bad, first_bad
        ),
    );

    test_number += 1;
    let n: i64 = 100_000;
    let mut chain: Option<Box<Node>> = None;
    for _ in 0..n {
        chain = mk(1, chain, None);
    }
    t.check(
        test_number,
        has_path_sum(&chain, n) && !has_path_sum(&chain, n - 1),
        &format!("a chain {} nodes deep (no recursion limit)", n),
    );

    // Extra: sums beyond the int range are handled exactly.
    test_number += 1;
    let big = mk(i32::MAX, leaf(i32::MAX), None);
    t.check(
        test_number,
        has_path_sum(&big, 2i64 * (i32::MAX as i64)) && !has_path_sum(&big, -2),
        "path sums beyond the int range do not wrap around",
    );

    t.failures
}

fn main() {
    // The chain is dropped recursively, so run everything on a big-stack thread.
    let handle = thread::Builder::new()
        .stack_size(512 * 1024 * 1024)
        .spawn(run)
        .unwrap();
    let failures = handle.join().unwrap();
    if failures > 0 {
        std::process::exit(1);
    }
}
