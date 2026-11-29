// This problem was asked by Google.
//
// Given the root of a binary search tree, and a target K, return two nodes
// in the tree whose sum equals K.
//
// For example, given the following tree and K of 20
//
//     10
//    /   \
//  5      15
//        /  \
//      11    15
//
// Return the nodes 5 and 15

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// A binary search tree node, stored in an arena (a Vec of nodes); children are indices into that Vec, so a
/// node's identity is its index.
#[derive(Debug, Clone)]
pub struct Node {
    pub val: i32,
    pub left: Option<usize>,
    pub right: Option<usize>,
}

/// Appends a node to the arena and returns its index.
pub fn add_node(nodes: &mut Vec<Node>, val: i32, left: Option<usize>, right: Option<usize>) -> usize {
    nodes.push(Node { val, left, right });
    nodes.len() - 1
}

/// An in-order traversal of a BST yields its nodes in sorted order, so the problem becomes the classic sorted
/// two-sum: one pointer at the smallest node, one at the largest, move the low pointer up when the sum is too
/// small and the high pointer down when it is too large. The two pointers always refer to different list
/// positions, so the same node is never used twice (while duplicate values in different nodes are
/// fine). The traversal is iterative, so deep trees are fine, and sums are computed as i64.
///
/// Returns Some((lower_node, higher_node)) as arena indices, or None if no pair exists.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn find_two_sum(nodes: &[Node], root: Option<usize>, k: i64) -> Option<(usize, usize)> {
    let mut ordered: Vec<usize> = Vec::new();
    let mut stack: Vec<usize> = Vec::new();
    let mut node: Option<usize> = root;
    while !stack.is_empty() || node.is_some() {
        while let Some(idx) = node {
            stack.push(idx);
            node = nodes[idx].left;
        }
        let top = stack.pop().unwrap();
        ordered.push(top);
        node = nodes[top].right;
    }

    if ordered.is_empty() {
        return None;
    }
    let mut lo: usize = 0;
    let mut hi: usize = ordered.len() - 1;
    while lo < hi {
        let total: i64 = nodes[ordered[lo]].val as i64 + nodes[ordered[hi]].val as i64;
        if total == k {
            return Some((ordered[lo], ordered[hi]));
        }
        if total < k {
            lo += 1;
        } else {
            hi -= 1;
        }
    }
    None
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

fn sorted_values(nodes: &[Node], pair: Option<(usize, usize)>) -> String {
    match pair {
        None => "None".to_string(),
        Some((x, y)) => {
            let a = nodes[x].val.min(nodes[y].val);
            let b = nodes[x].val.max(nodes[y].val);
            format!("[{}, {}]", a, b)
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut nodes: Vec<Node> = Vec::new();
    let n5 = add_node(&mut nodes, 5, None, None);
    let n11 = add_node(&mut nodes, 11, None, None);
    let n15b = add_node(&mut nodes, 15, None, None);
    let n15a = add_node(&mut nodes, 15, Some(n11), Some(n15b));
    let tree = add_node(&mut nodes, 10, Some(n5), Some(n15a));
    let mut all_nodes: HashSet<usize> = HashSet::new();
    for idx in [tree, n5, n11, n15a, n15b] {
        all_nodes.insert(idx);
    }

    let result = find_two_sum(&nodes, Some(tree), 20);
    let values = sorted_values(&nodes, result);
    let mut ok = false;
    if let Some((x, y)) = result {
        ok = values == "[5, 15]" && x != y && all_nodes.contains(&x) && all_nodes.contains(&y);
    }
    t.check(1, ok, &format!("prompt example, K=20 | Expected: [5, 15], Got: {}", values));

    let result = find_two_sum(&nodes, Some(tree), 100);
    t.check(
        2,
        result.is_none(),
        &format!("no pair sums to 100 | Expected: None, Got: {}", sorted_values(&nodes, result)),
    );

    let mut single: Vec<Node> = Vec::new();
    let s0 = add_node(&mut single, 10, None, None);
    let result = find_two_sum(&single, Some(s0), 20);
    t.check(
        3,
        result.is_none(),
        &format!("a single node can't be used twice | Expected: None, Got: {}", sorted_values(&single, result)),
    );

    let mut dup: Vec<Node> = Vec::new();
    let d_child = add_node(&mut dup, 10, None, None);
    let d_root = add_node(&mut dup, 10, Some(d_child), None);
    let result = find_two_sum(&dup, Some(d_root), 20);
    let mut ok = false;
    if let Some((x, y)) = result {
        ok = x != y && dup[x].val + dup[y].val == 20;
    }
    t.check(4, ok, "two distinct nodes with equal values | Expected: a pair summing to 20");

    let result = find_two_sum(&nodes, Some(tree), 21);
    let values = sorted_values(&nodes, result);
    t.check(5, values == "[10, 11]", &format!("K=21 | Expected: [10, 11], Got: {}", values));

    let empty: Vec<Node> = Vec::new();
    let result = find_two_sum(&empty, None, 5);
    t.check(
        6,
        result.is_none(),
        &format!("empty tree | Expected: None, Got: {}", sorted_values(&empty, result)),
    );

    let mut ext: Vec<Node> = Vec::new();
    let e_child = add_node(&mut ext, i32::MAX - 1, None, None);
    let e_root = add_node(&mut ext, i32::MAX, Some(e_child), None);
    t.check(
        7,
        find_two_sum(&ext, Some(e_root), 4_294_967_293i64).is_some()
            && find_two_sum(&ext, Some(e_root), -2).is_none(),
        "sums beyond the int range are handled as longs",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
