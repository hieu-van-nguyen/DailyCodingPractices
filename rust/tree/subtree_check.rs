// This problem was asked by Google.
//
// Given two non-empty binary trees s and t, check whether tree t has
// exactly the same structure and node values with a subtree of s. A
// subtree of s is a tree consists of a node in s and all of this node's
// descendants. The tree s could also be considered as a subtree of itself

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

/// True if the two trees have the same shape and values all the way down (two empty trees are the same).
pub fn same_tree(a: &Tree, b: &Tree) -> bool {
    match (a, b) {
        (None, None) => true,
        (Some(x), Some(y)) => {
            x.val == y.val && same_tree(&x.left, &y.left) && same_tree(&x.right, &y.right)
        }
        _ => false,
    }
}

/// For every node of s, test whether the tree rooted there is identical to t (same shape and values, all the
/// way down to the leaves -- a node with extra descendants in s does not match). s itself counts.
///
/// Time Complexity: O(n * m), where n and m are the sizes of s and t
/// Space Complexity: O(h) recursion depth
pub fn is_subtree(s: &Tree, t: &Tree) -> bool {
    match s {
        None => false,
        Some(node) => {
            same_tree(s, t) || is_subtree(&node.left, t) || is_subtree(&node.right, t)
        }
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

fn n(val: i32, left: Tree, right: Tree) -> Tree {
    Some(Box::new(Node { val, left, right }))
}

fn lf(val: i32) -> Tree {
    n(val, None, None)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let s: Tree = n(3, n(4, lf(1), lf(2)), lf(5));

    let names: Vec<&str> = vec![
        "exact subtree",
        "subtree missing a child",
        "s is a subtree of itself",
        "leaf subtree",
        "absent value",
        "same values, different structure",
        "extra descendants in s",
        "duplicate values",
    ];
    let trees: Vec<Tree> = vec![
        s.clone(),
        s.clone(),
        s.clone(),
        s.clone(),
        s.clone(),
        n(1, None, n(2, None, lf(3))),
        n(3, n(4, lf(1), n(2, lf(0), None)), lf(5)),
        n(1, n(1, lf(1), None), None),
    ];
    let targets: Vec<Tree> = vec![
        n(4, lf(1), lf(2)),
        n(4, lf(1), None),
        s.clone(),
        lf(5),
        lf(9),
        n(1, None, n(2, lf(3), None)),
        n(4, lf(1), lf(2)),
        n(1, lf(1), None),
    ];
    let expected: Vec<bool> = vec![true, false, true, true, false, false, false, true];

    for i in 0..names.len() {
        let result = is_subtree(&trees[i], &targets[i]);
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("{} | Expected: {:?}, Got: {:?}", names[i], expected[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
