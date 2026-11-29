// This problem was asked by Facebook.
//
// Given a binary tree, return all paths from the root to leaves.
//
// For example, given the tree:
//
//    1
//   / \
//  2   3
//     / \
//    4   5
//
// Return [[1, 2], [1, 3, 4], [1, 3, 5]].

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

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

/// DFS carrying one shared `path` vector: push on the way down, pop on the way back up, and snapshot a copy
/// whenever a leaf (no children) is reached. Visiting left before right yields paths in left-to-right leaf
/// order. An empty tree has no paths.
///
/// Time Complexity: O(n * h) -- each of up to n leaves copies a path of length up to h
/// Space Complexity: O(h) recursion, plus the output
pub fn root_to_leaf_paths(root: &Option<Box<Node>>) -> Vec<Vec<i32>> {
    let mut paths: Vec<Vec<i32>> = Vec::new();
    let mut path: Vec<i32> = Vec::new();
    dfs(root, &mut path, &mut paths);
    paths
}

fn dfs(node: &Option<Box<Node>>, path: &mut Vec<i32>, paths: &mut Vec<Vec<i32>>) {
    let n: &Node = match node.as_deref() {
        None => return,
        Some(n) => n,
    };
    path.push(n.val);
    if n.left.is_none() && n.right.is_none() {
        paths.push(path.clone());
    } else {
        dfs(&n.left, path, paths);
        dfs(&n.right, path, paths);
    }
    path.pop();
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

    //   1
    //  / \
    // 2   3
    //    / \
    //   4   5
    let tree = mk(1, leaf(2), mk(3, leaf(4), leaf(5)));
    let expected1: Vec<Vec<i32>> = vec![vec![1, 2], vec![1, 3, 4], vec![1, 3, 5]];
    let result1 = root_to_leaf_paths(&tree);
    t.check(
        1,
        result1 == expected1,
        &format!("Prompt example | Expected: {:?}, Got: {:?}", expected1, result1),
    );

    let result2 = root_to_leaf_paths(&leaf(1));
    t.check(
        2,
        result2 == vec![vec![1]],
        &format!("Single node | Expected: [[1]], Got: {:?}", result2),
    );

    let result3 = root_to_leaf_paths(&None);
    t.check(3, result3.is_empty(), &format!("Empty tree | Expected: [], Got: {:?}", result3));

    let chain = mk(1, mk(2, leaf(3), None), None);
    let result4 = root_to_leaf_paths(&chain);
    t.check(
        4,
        result4 == vec![vec![1, 2, 3]],
        &format!("Left chain | Expected: [[1, 2, 3]], Got: {:?}", result4),
    );

    // Each returned path must be its own vector -- if the shared working path were stored without copying,
    // mutating one would corrupt the others (and they'd all be empty after the final pop).
    let mut result5 = root_to_leaf_paths(&tree);
    result5[0].push(99);
    let untouched = result5[1] == vec![1, 3, 4] && result5[2] == vec![1, 3, 5];
    t.check(5, untouched, &format!("Paths are independent lists | Got: {:?}", result5));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
