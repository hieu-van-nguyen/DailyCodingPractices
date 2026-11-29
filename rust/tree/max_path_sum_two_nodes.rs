// This problem was asked by Google.
//
// Given a binary tree of integers, find the maximum path sum between two
// nodes. The path must go through at least one node, and does not need to
// go through the root.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

/// Builds a boxed node with the given children.
fn node(val: i32, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Option<Box<Node>> {
    Some(Box::new(Node { val: val, left: left, right: right }))
}

/// Builds a boxed leaf node.
fn leaf(val: i32) -> Option<Box<Node>> {
    node(val, None, None)
}

/// Post-order: for each node, compute the best sum obtainable by continuing a path *downward* from it
/// through at most one child (needed by its parent to extend a path further up). While computing that, also
/// check the best path that bends *at* this node, using both children -- that candidate can't be extended
/// further by the parent, but it's a valid standalone path and a candidate for the global answer.
/// Negative-sum branches are clipped to 0 so a path can simply skip a child subtree that would only hurt it.
///
/// Sums are kept in i64. An empty tree has no path at all: the Python version returns -infinity, and here
/// the sentinel `i64::MIN` is returned instead.
///
/// Time Complexity: O(n)
/// Space Complexity: O(h), recursion depth
pub fn max_path_sum(root: &Option<Box<Node>>) -> i64 {
    let mut best: i64 = i64::MIN;
    downward(root, &mut best);
    best
}

fn downward(node: &Option<Box<Node>>, best: &mut i64) -> i64 {
    let n: &Node = match node {
        None => return 0,
        Some(b) => &**b,
    };

    let left_gain: i64 = std::cmp::max(downward(&n.left, best), 0);
    let right_gain: i64 = std::cmp::max(downward(&n.right, best), 0);

    let through: i64 = n.val as i64 + left_gain + right_gain;
    if through > *best {
        *best = through;
    }

    n.val as i64 + std::cmp::max(left_gain, right_gain)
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

    // Single node.
    let result1 = max_path_sum(&leaf(5));
    t.check(1, result1 == 5, &format!("Single node | Expected: 5, Got: {}", result1));

    //    1
    //   / \
    //  2   3
    // Best path: 2 -> 1 -> 3 = 6 (goes through the root).
    let through_root = node(1, leaf(2), leaf(3));
    let result2 = max_path_sum(&through_root);
    t.check(2, result2 == 6, &format!("Path through root | Expected: 6, Got: {}", result2));

    //      -10
    //      /  \
    //     9    20
    //         /  \
    //        15   7
    // Best path: 15 -> 20 -> 7 = 42, doesn't touch the root at all.
    let not_through_root = node(-10, leaf(9), node(20, leaf(15), leaf(7)));
    let result3 = max_path_sum(&not_through_root);
    t.check(3, result3 == 42, &format!("Best path skips the root | Expected: 42, Got: {}", result3));

    // All-negative tree: the best "path" is just the single least negative node (a path must include at least
    // one node).
    let all_negative = node(-3, leaf(-5), leaf(-1));
    let result4 = max_path_sum(&all_negative);
    t.check(4, result4 == -1, &format!("All-negative tree | Expected: -1, Got: {}", result4));

    // Linear chain (no branching) -- the whole chain is the best path.
    let chain = node(1, node(2, leaf(3), None), None);
    let result5 = max_path_sum(&chain);
    t.check(5, result5 == 6, &format!("Linear chain | Expected: 6, Got: {}", result5));

    // Extra (Java): an empty tree has no path, so the sentinel comes back.
    t.check(
        6,
        max_path_sum(&None) == i64::MIN,
        "Empty tree returns the i64::MIN sentinel (Python: -infinity)",
    );

    // Extra (Java): sums beyond the i32 range do not overflow because they are kept in i64.
    let huge = node(i32::MAX, leaf(i32::MAX), leaf(i32::MAX));
    let expected: i64 = 3i64 * (i32::MAX as i64);
    let result7 = max_path_sum(&huge);
    t.check(7, result7 == expected, &format!("Values near i32::MAX | Expected: {}, Got: {}", expected, result7));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
