// This question was asked by BufferBox.
//
// Given a binary tree where all nodes are either 0 or 1, prune the tree so
// that subtrees containing all 0s are removed.
//
// For example, given the following tree:
//
//    0
//   / \
//  1   0
//     / \
//    1   0
//   / \
//  0   0
//
// should be pruned to:
//
//    0
//   / \
//  1   0
//     /
//    1
//
// We do not remove the tree at the root or its left child because it still
// has a 1 as a descendant.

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

    pub fn with_children(val: i32, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Node {
        Node { val, left, right }
    }
}

fn leaf(val: i32) -> Option<Box<Node>> {
    Some(Box::new(Node::new(val)))
}

fn mk(val: i32, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Option<Box<Node>> {
    Some(Box::new(Node::with_children(val, left, right)))
}

/// Post-order: prune both children first, then a node is removable exactly when it is a 0 and nothing survived
/// beneath it. Returns the (possibly None) new root; a tree that is entirely 0s prunes to None. Takes the tree by
/// value and rebuilds it in place (the nodes are reused).
///
/// Time Complexity: O(n)
/// Space Complexity: O(h) recursion depth
pub fn prune(root: Option<Box<Node>>) -> Option<Box<Node>> {
    match root {
        None => None,
        Some(mut node) => {
            node.left = prune(node.left.take());
            node.right = prune(node.right.take());

            if node.val == 0 && node.left.is_none() && node.right.is_none() {
                None
            } else {
                Some(node)
            }
        }
    }
}

/// Snapshot string "(val,left,right)" with "-" for a missing child, for easy comparison (Python's nested tuple).
pub fn to_tuple(node: &Option<Box<Node>>) -> String {
    match node {
        None => "-".to_string(),
        Some(n) => format!("({},{},{})", n.val, to_tuple(&n.left), to_tuple(&n.right)),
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

fn run() -> u32 {
    let mut t = Tester { failures: 0 };

    //     0
    //    / \
    //   1   0
    //      / \
    //     1   0
    //    / \
    //   0   0
    let tree = mk(
        0,
        leaf(1),
        mk(0, mk(1, leaf(0), leaf(0)), leaf(0)),
    );
    let mut expected = "(0,(1,-,-),(0,(1,-,-),-))".to_string();
    let mut result = to_tuple(&prune(tree));
    t.check(1, result == expected, &format!("prompt example | Expected: {}, Got: {}", expected, result));

    let pruned = prune(mk(0, leaf(0), mk(0, leaf(0), None)));
    t.check(2, pruned.is_none(), &format!("all zeros prunes to nothing | Expected: None, Got: {}", to_tuple(&pruned)));

    result = to_tuple(&prune(mk(1, leaf(1), leaf(1))));
    t.check(3, result == "(1,(1,-,-),(1,-,-))", &format!("all ones is untouched | Got: {}", result));

    let pruned = prune(None);
    t.check(4, pruned.is_none(), &format!("empty tree | Expected: None, Got: {}", to_tuple(&pruned)));

    // A 0 with a deep 1 beneath it must be kept all the way down.
    let chain = mk(0, mk(0, mk(0, leaf(1), None), None), None);
    result = to_tuple(&prune(chain));
    expected = "(0,(0,(0,(1,-,-),-),-),-)".to_string();
    t.check(5, result == expected, &format!("zeros on the path to a deep 1 are kept | Got: {}", result));

    // Only the 0-leaf is removed; the root 1 stays.
    result = to_tuple(&prune(mk(1, leaf(0), None)));
    t.check(6, result == "(1,-,-)", &format!("a 1-root loses its 0-leaf | Got: {}", result));

    // A single 0 node is itself an all-zero tree.
    t.check(7, prune(leaf(0)).is_none(), "single 0 node prunes to None");

    // Extra: the algorithm is recursive, so a 100000-deep chain is run on a thread with a large stack
    // (the whole test body runs on such a thread, see main).
    let mut deep_all_zero: Option<Box<Node>> = None;
    let mut deep_with_one: Option<Box<Node>> = leaf(1);
    for _ in 0..100_000 {
        deep_all_zero = mk(0, deep_all_zero, None);
        deep_with_one = mk(0, None, deep_with_one);
    }
    let kept_root = prune(deep_with_one);
    let mut depth: i32 = 0;
    let mut cur: &Option<Box<Node>> = &kept_root;
    while let Some(n) = cur {
        depth += 1;
        cur = &n.right;
    }
    let deep_ok = prune(deep_all_zero).is_none() && depth == 100_001;
    t.check(8, deep_ok, "100000-deep chains: all zeros vanishes, the chain leading to a 1 is kept intact");

    t.failures
}

fn main() {
    let handle = thread::Builder::new()
        .stack_size(512 * 1024 * 1024)
        .spawn(run)
        .unwrap();
    let failures = handle.join().unwrap();
    if failures > 0 {
        std::process::exit(1);
    }
}
