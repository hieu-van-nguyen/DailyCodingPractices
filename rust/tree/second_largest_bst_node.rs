// This problem was asked by Dropbox.
//
// Given the root to a binary search tree, find the second largest node in
// the tree.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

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

/// The largest node is found by walking right until there are no more right children. The second largest is
/// then either that node's parent (if the largest node has no left subtree, since then its parent is the next
/// value down) or the maximum of the largest node's left subtree (if it has one, since everything in that
/// subtree is smaller than the largest but the subtree's own max is the next-highest overall).
///
/// Returns None when the tree has fewer than two nodes.
///
/// Time Complexity: O(h), where h is the tree height
/// Space Complexity: O(1)
pub fn second_largest(root: &Option<Box<Node>>) -> Option<i32> {
    let root_node: &Node = match root.as_deref() {
        None => return None,
        Some(n) => n,
    };
    if root_node.left.is_none() && root_node.right.is_none() {
        return None; // fewer than two nodes in the tree
    }

    let mut node: &Node = root_node;
    let mut parent: Option<&Node> = None;
    while let Some(r) = node.right.as_deref() {
        parent = Some(node);
        node = r;
    }

    if let Some(l) = node.left.as_deref() {
        let mut cur: &Node = l;
        while let Some(r) = cur.right.as_deref() {
            cur = r;
        }
        return Some(cur.val);
    }

    match parent {
        Some(p) => Some(p.val),
        None => None,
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
}

fn insert(root: Option<Box<Node>>, val: i32) -> Option<Box<Node>> {
    match root {
        None => leaf(val),
        Some(mut n) => {
            if val < n.val {
                n.left = insert(n.left.take(), val);
            } else {
                n.right = insert(n.right.take(), val);
            }
            Some(n)
        }
    }
}

fn random_values(rng: &mut Rng) -> Vec<i32> {
    let n = rng.next_int(12);
    let mut values: Vec<i32> = Vec::new();
    for _ in 0..n {
        values.push(rng.next_int(40) - 20);
    }
    values
}

fn run() -> u32 {
    let mut t = Tester { failures: 0 };

    //        5
    //       / \
    //      3   8
    //     / \   \
    //    2   4   9
    let root = mk(5, mk(3, leaf(2), leaf(4)), mk(8, None, leaf(9)));

    //     5
    //      \
    //       8
    //      /
    //     6
    let right_heavy_with_left_child = mk(5, None, mk(8, leaf(6), None));

    let trees: Vec<Option<Box<Node>>> = vec![
        root,                           // largest is 9, its parent is 8
        right_heavy_with_left_child,    // largest is 8, its left subtree max is 6
        mk(1, leaf(0), None),           // simple 2-node tree
        leaf(1),                        // single node, no second largest
        None,                           // empty tree
    ];
    let expected: Vec<Option<i32>> = vec![Some(8), Some(6), Some(0), None, None];

    let mut number: u32 = 0;
    for i in 0..trees.len() {
        number += 1;
        let result = second_largest(&trees[i]);
        let ok = result == expected[i];
        t.check(number, ok, &format!("Expected: {:?}, Got: {:?}", expected[i], result));
    }

    // Extra: seeded random BSTs (distinct values) against the sorted list.
    number += 1;
    let mut rng = Rng::new(77);
    let mut bad: u32 = 0;
    for _round in 0..500 {
        let raw = random_values(&mut rng);
        let mut values: Vec<i32> = Vec::new();
        for v in raw {
            if !values.contains(&v) {
                values.push(v);
            }
        }
        let mut tree: Option<Box<Node>> = None;
        for &v in values.iter() {
            tree = insert(tree, v);
        }
        values.sort();
        let want: Option<i32> = if values.len() < 2 { None } else { Some(values[values.len() - 2]) };
        let got = second_largest(&tree);
        if want != got {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("500 seeded random BSTs match the second-largest of the sorted values | Bad: {}", bad),
    );

    // Extra: a 100000-deep right chain (iterative, no recursion).
    number += 1;
    let mut chain: Option<Box<Node>> = None;
    for i in (0..100_000).rev() {
        chain = mk(i, None, chain);
    }
    let chain_result = second_largest(&chain);
    t.check(
        number,
        chain_result == Some(99_998),
        &format!("100000-deep right chain | Got: {:?}", chain_result),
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
