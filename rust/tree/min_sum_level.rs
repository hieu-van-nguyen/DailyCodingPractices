// This problem was asked by Facebook.
//
// Given a binary tree, return the level of the tree with minimum sum.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::VecDeque;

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

/// Level-order traversal, summing each level as it is drained. Levels are numbered from 0 at the root. Node
/// values may be negative, so a deeper level can easily beat a shallower one. On a tie the shallowest level is
/// returned. An empty tree has no levels, so returns `None`. Level sums are accumulated in an i64, which cannot
/// overflow for any tree that fits in memory.
///
/// Time Complexity: O(n)
/// Space Complexity: O(w), where w is the maximum width of the tree
pub fn min_sum_level(root: &Option<Box<Node>>) -> Option<i32> {
    let root_node: &Node = match root {
        None => return None,
        Some(r) => &**r,
    };

    let mut best_level: i32 = 0;
    let mut best_sum: Option<i64> = None;
    let mut level: i32 = 0;
    let mut queue: VecDeque<&Node> = VecDeque::new();
    queue.push_back(root_node);
    while !queue.is_empty() {
        let mut level_sum: i64 = 0;
        let mut remaining: usize = queue.len();
        while remaining > 0 {
            let current: &Node = queue.pop_front().unwrap();
            level_sum += current.val as i64;
            if let Some(l) = &current.left {
                queue.push_back(&**l);
            }
            if let Some(r) = &current.right {
                queue.push_back(&**r);
            }
            remaining -= 1;
        }
        let better: bool = match best_sum {
            None => true,
            Some(b) => level_sum < b,
        };
        if better {
            best_level = level;
            best_sum = Some(level_sum);
        }
        level += 1;
    }

    Some(best_level)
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

    let names: Vec<&str> = vec![
        "minimum at the root",                // sums by level: [1, 5, 9]
        "negative values, middle level wins", // sums by level: [10, -3, -2]
        "deepest level wins",                 // sums by level: [1, -2, -9]
        "tie returns shallowest",             // sums by level: [2, 2]
        "empty tree",
        "single node",
    ];
    let trees: Vec<Option<Box<Node>>> = vec![
        node(1, node(2, leaf(4), leaf(5)), leaf(3)),
        node(10, node(-5, leaf(-3), None), node(2, leaf(1), None)),
        node(1, node(-2, leaf(-9), None), None),
        node(2, leaf(1), leaf(1)),
        None,
        leaf(7),
    ];
    let expected: Vec<Option<i32>> = vec![Some(0), Some(1), Some(2), Some(0), None, Some(0)];

    let mut number: u32 = 0;
    for i in 0..trees.len() {
        number += 1;
        let result: Option<i32> = min_sum_level(&trees[i]);
        let ok: bool = result == expected[i];
        t.check(number, ok, &format!("{} | Expected: {:?}, Got: {:?}", names[i], expected[i], result));
    }

    // Extreme values: level sums beyond the i32 range must not wrap around.
    number += 1;
    let wide = node(0, leaf(i32::MAX), leaf(i32::MAX));
    let extreme_low = node(0, node(i32::MIN, leaf(i32::MIN), leaf(i32::MIN)), leaf(i32::MIN));
    let high_result: Option<i32> = min_sum_level(&wide);
    let low_result: Option<i32> = min_sum_level(&extreme_low);
    t.check(
        number,
        high_result == Some(0) && low_result == Some(1),
        &format!("sums beyond the int range do not overflow | Got: {:?}, {:?}", high_result, low_result),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
