// This problem was asked by Amazon.
//
// Given a complete binary tree, count the number of nodes in faster than
// O(n) time. Recall that a complete binary tree has every level filled
// except the last, and the nodes in the last level are filled starting from
// the left.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::Cell;

/// "No node" marker for child links in the arena.
const NONE: usize = usize::MAX;

/// Arena-backed binary tree. A node is an index into the vectors. Child reads go through `left` / `right`,
/// which count how many times a child pointer is read (the Java test subclass `CountingNode` did the same).
pub struct Tree {
    val: Vec<i32>,
    left_child: Vec<usize>,
    right_child: Vec<usize>,
    reads: Cell<u64>,
}

impl Tree {
    pub fn new() -> Tree {
        Tree {
            val: Vec::new(),
            left_child: Vec::new(),
            right_child: Vec::new(),
            reads: Cell::new(0),
        }
    }

    pub fn add(&mut self, val: i32) -> usize {
        self.val.push(val);
        self.left_child.push(NONE);
        self.right_child.push(NONE);
        self.val.len() - 1
    }

    pub fn set_left(&mut self, node: usize, child: usize) {
        self.left_child[node] = child;
    }

    pub fn set_right(&mut self, node: usize, child: usize) {
        self.right_child[node] = child;
    }

    /// The left child (counts the read).
    pub fn left(&self, node: usize) -> usize {
        self.reads.set(self.reads.get() + 1);
        self.left_child[node]
    }

    /// The right child (counts the read).
    pub fn right(&self, node: usize) -> usize {
        self.reads.set(self.reads.get() + 1);
        self.right_child[node]
    }
}

/// Compare the heights of the leftmost path and the rightmost path. If they are equal, the tree is perfect,
/// with 2^h - 1 nodes and nothing more to look at. Otherwise count the root plus both subtrees recursively. In
/// a complete tree at most one subtree of any node is not perfect, so only one branch keeps recursing: one
/// O(log n) height walk per level of an O(log n) descent.
///
/// `root` is `NONE` for an empty tree.
///
/// Time Complexity: O(log^2 n)
/// Space Complexity: O(log n) for the recursion
pub fn count_nodes(tree: &Tree, root: usize) -> i64 {
    if root == NONE {
        return 0;
    }

    let mut left_height: u32 = 0;
    let mut node = root;
    while node != NONE {
        left_height += 1;
        node = tree.left(node);
    }
    let mut right_height: u32 = 0;
    node = root;
    while node != NONE {
        right_height += 1;
        node = tree.right(node);
    }

    if left_height == right_height {
        return (1i64 << left_height) - 1;
    }
    let left_root = tree.left(root);
    let right_root = tree.right(root);
    1 + count_nodes(tree, left_root) + count_nodes(tree, right_root)
}

/// A complete tree with n nodes: node i has children 2i and 2i + 1 (heap numbering). Heap node i is stored at
/// arena index i - 1. Returns the tree and its root (`NONE` when n is 0).
pub fn build_complete_tree(n: usize) -> (Tree, usize) {
    let mut tree = Tree::new();
    for i in 1..=n {
        tree.add(i as i32);
    }
    for i in 1..=n {
        if 2 * i <= n {
            tree.set_left(i - 1, 2 * i - 1);
        }
        if 2 * i + 1 <= n {
            tree.set_right(i - 1, 2 * i);
        }
    }
    let root = if n > 0 { 0 } else { NONE };
    (tree, root)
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

fn main() {
    let mut t = Tester { failures: 0 };

    let empty = Tree::new();
    t.check(1, count_nodes(&empty, NONE) == 0, "empty tree | Expected: 0");

    let mut single = Tree::new();
    let single_root = single.add(1);
    t.check(2, count_nodes(&single, single_root) == 1, "single node | Expected: 1");

    // Hand-built: root with two children and one grandchild on the left.
    let mut hand = Tree::new();
    let h4 = hand.add(4);
    let h2 = hand.add(2);
    hand.set_left(h2, h4);
    let h3 = hand.add(3);
    let h1 = hand.add(1);
    hand.set_left(h1, h2);
    hand.set_right(h1, h3);
    let mut result: i64 = count_nodes(&hand, h1);
    t.check(3, result == 4, &format!("last level only partly filled | Expected: 4, Got: {}", result));

    let mut bad: Vec<usize> = Vec::new();
    let mut bad_count: u32 = 0;
    for n in 0..300usize {
        let (tree, root) = build_complete_tree(n);
        if count_nodes(&tree, root) != n as i64 {
            if bad_count < 5 {
                bad.push(n);
            }
            bad_count += 1;
        }
    }
    t.check(
        4,
        bad_count == 0,
        &format!("complete trees of every size from 0 to 299 | Bad: {:?}", bad),
    );

    // Prove sub-linear work: count how many times child pointers are read.
    let n: usize = 100000;
    let (big, big_root) = build_complete_tree(n);
    big.reads.set(0);
    result = count_nodes(&big, big_root);
    let reads: u64 = big.reads.get();
    let ok = result == n as i64 && reads < 2000;
    t.check(
        5,
        ok,
        &format!("{} nodes counted with far fewer than n child reads | Got: {}, reads: {}", n, result, reads),
    );

    let (perfect, perfect_root) = build_complete_tree(1023);
    t.check(
        6,
        count_nodes(&perfect, perfect_root) == 1023,
        "perfect tree is answered from its height | Expected: 1023",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
