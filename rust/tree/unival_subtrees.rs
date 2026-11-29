// This problem was asked by Google.
//
// A unival tree (which stands for "universal value") is a tree where all
// nodes under it have the same value.
//
// Given the root to a binary tree, count the number of unival subtrees.
//
// For example, the following tree has 5 unival subtrees:
//
//    0
//   / \
//  1   0
//     / \
//    1   0
//   / \
//  1   1

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// A binary tree node.
#[derive(Debug, Clone, PartialEq)]
pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

type Tree = Option<Box<Node>>;

/// Single post-order pass. For each node, recurse into left/right first, getting back whether each subtree is
/// unival. A node is the root of a unival subtree if both children (when present) are unival and share its
/// value. The running total is accumulated in a counter shared (by &mut) by the recursive calls.
///
/// Time Complexity: O(n)
/// Space Complexity: O(h) recursion stack (h = tree height)
pub fn count_unival_subtrees(root: &Tree) -> i32 {
    let mut count: i32 = 0;
    is_unival(root, &mut count);
    count
}

fn is_unival(node: &Tree, count: &mut i32) -> bool {
    let n = match node {
        None => return true,
        Some(b) => b,
    };

    let left_unival = is_unival(&n.left, count);
    let right_unival = is_unival(&n.right, count);

    if !(left_unival && right_unival) {
        return false;
    }

    if let Some(l) = &n.left {
        if l.val != n.val {
            return false;
        }
    }
    if let Some(r) = &n.right {
        if r.val != n.val {
            return false;
        }
    }

    *count += 1;
    true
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

fn nd(val: i32, left: Tree, right: Tree) -> Tree {
    Some(Box::new(Node { val, left, right }))
}

fn lf(val: i32) -> Tree {
    nd(val, None, None)
}

fn main() {
    let mut t = Tester { failures: 0 };

    // Tree from the prompt:
    //    0
    //   / \
    //  1   0
    //     / \
    //    1   0
    //   / \
    //  1   1
    let root: Tree = nd(
        0,
        lf(1),
        nd(0, nd(1, lf(1), lf(1)), lf(0)),
    );

    let trees: Vec<Tree> = vec![
        root,
        None,
        lf(1),                       // single node
        nd(1, lf(1), lf(1)),         // all same value
        nd(1, lf(2), lf(1)),         // only the two leaves
    ];
    let expected: Vec<i32> = vec![5, 0, 1, 3, 2];

    for i in 0..trees.len() {
        let result = count_unival_subtrees(&trees[i]);
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("Expected: {:?}, Got: {:?}", expected[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
