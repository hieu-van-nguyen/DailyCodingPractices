// This problem was asked by Apple.
//
// Given the root of a binary tree, find the most frequent subtree sum. The
// subtree sum of a node is the sum of all values under a node, including
// the node itself.
//
// For example, given the following tree:
//
//   5
//  / \
// 2  -5
//
// Return 2 as it occurs twice: once as the left leaf, and once as the sum
// of 2 + 5 - 5

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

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

/// One post-order pass: a node's subtree sum is its value plus its children's subtree sums, so each sum is
/// computed once from already-known child results and tallied in a map (sum -> count). Iterative, so a deeply
/// skewed tree can't overflow the stack. Sums are i64 (no overflow for any tree that fits in memory).
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn subtree_sum_counts(root: &Option<Box<Node>>) -> HashMap<i64, i32> {
    let mut counts: HashMap<i64, i32> = HashMap::new();
    let root_node: &Node = match root {
        None => return counts,
        Some(r) => &**r,
    };

    // Each finished subtree leaves exactly one sum on `results`; a node pops one per existing child.
    let mut results: Vec<i64> = Vec::new();
    let mut stack: Vec<(&Node, bool)> = Vec::new(); // (node, childrenDone)
    stack.push((root_node, false));
    while let Some((current, children_done)) = stack.pop() {
        if !children_done {
            stack.push((current, true));
            if let Some(l) = &current.left {
                stack.push((&**l, false));
            }
            if let Some(r) = &current.right {
                stack.push((&**r, false));
            }
        } else {
            let mut total: i64 = current.val as i64;
            if current.left.is_some() {
                total += results.pop().unwrap();
            }
            if current.right.is_some() {
                total += results.pop().unwrap();
            }
            results.push(total);
            *counts.entry(total).or_insert(0) += 1;
        }
    }
    counts
}

/// All subtree sums tied for the highest frequency, sorted ascending (empty list for an empty tree).
pub fn most_frequent_subtree_sums(root: &Option<Box<Node>>) -> Vec<i64> {
    let counts = subtree_sum_counts(root);
    let mut best: Vec<i64> = Vec::new();
    if counts.is_empty() {
        return best;
    }
    let mut top: i32 = i32::MIN;
    for (_, c) in counts.iter() {
        if *c > top {
            top = *c;
        }
    }
    for (k, c) in counts.iter() {
        if *c == top {
            best.push(*k);
        }
    }
    best.sort();
    best
}

/// The most frequent subtree sum; if several sums tie, the smallest is returned (use
/// `most_frequent_subtree_sums` for all of them). `None` for an empty tree.
pub fn most_frequent_subtree_sum(root: &Option<Box<Node>>) -> Option<i64> {
    let best = most_frequent_subtree_sums(root);
    if best.is_empty() {
        None
    } else {
        Some(best[0])
    }
}

/// Independent oracle: for every node, re-walk its whole subtree (O(n^2)). Recursive, so for shallow trees.
pub fn subtree_sum_counts_brute_force(root: &Option<Box<Node>>) -> HashMap<i64, i32> {
    let mut counts: HashMap<i64, i32> = HashMap::new();
    for n in nodes_of(root) {
        let mut total: i64 = 0;
        for v in values_under(n) {
            total += v as i64;
        }
        *counts.entry(total).or_insert(0) += 1;
    }
    counts
}

fn values_under(n: &Node) -> Vec<i32> {
    let mut values: Vec<i32> = Vec::new();
    values.push(n.val);
    if let Some(l) = &n.left {
        values.extend(values_under(&**l));
    }
    if let Some(r) = &n.right {
        values.extend(values_under(&**r));
    }
    values
}

fn nodes_of<'a>(root: &'a Option<Box<Node>>) -> Vec<&'a Node> {
    let mut nodes: Vec<&'a Node> = Vec::new();
    if let Some(n) = root {
        nodes.push(&**n);
        nodes.extend(nodes_of(&n.left));
        nodes.extend(nodes_of(&n.right));
    }
    nodes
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

/// Small deterministic generator (splitmix64) standing in for java.util.Random.
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 11) % (bound as u64)) as u32
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
    }
}

fn random_tree(rng: &mut Rng, depth: u32) -> Option<Box<Node>> {
    if depth == 0 || rng.next_f64() < 0.25 {
        return None;
    }
    let val: i32 = rng.next_int(7) as i32 - 3;
    let left = random_tree(rng, depth - 1);
    let right = random_tree(rng, depth - 1);
    node(val, left, right)
}

/// Counts as a sorted list of pairs, so printed output does not depend on HashMap order.
fn sorted_pairs(counts: &HashMap<i64, i32>) -> Vec<(i64, i32)> {
    let mut pairs: Vec<(i64, i32)> = Vec::new();
    for (k, v) in counts.iter() {
        pairs.push((*k, *v));
    }
    pairs.sort();
    pairs
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut tree = node(5, leaf(2), leaf(-5));
    let mut result = most_frequent_subtree_sum(&tree);
    t.check(1, result == Some(2), &format!("prompt example | Expected: 2, Got: {:?}", result));

    let mut counts = subtree_sum_counts(&tree);
    let mut expected_counts: HashMap<i64, i32> = HashMap::new();
    expected_counts.insert(2, 2);
    expected_counts.insert(-5, 1);
    t.check(
        2,
        counts == expected_counts,
        &format!("tally is {{2: 2, -5: 1}} | Got: {:?}", sorted_pairs(&counts)),
    );

    t.check(
        3,
        most_frequent_subtree_sum(&None).is_none() && most_frequent_subtree_sums(&None).is_empty(),
        "empty tree",
    );
    let single = most_frequent_subtree_sum(&leaf(9));
    t.check(4, single == Some(9), "single node");

    //      1
    //     / \
    //    2   3        sums: 2, 3, 6 each once -> tie, smallest wins
    let tie = node(1, leaf(2), leaf(3));
    let tie_single = most_frequent_subtree_sum(&tie);
    let tie_all = most_frequent_subtree_sums(&tie);
    let ok = tie_all == vec![2i64, 3, 6] && tie_single == Some(2);
    t.check(
        5,
        ok,
        &format!("ties: all returned sorted, single call returns the smallest | Got: {:?}", tie_all),
    );

    //       3
    //      / \
    //     1   2
    //    /     \
    //   -1      -2     sums: -1, 0, -2, 0, 3 -> 0 twice
    tree = node(3, node(1, leaf(-1), None), node(2, None, leaf(-2)));
    result = most_frequent_subtree_sum(&tree);
    t.check(6, result == Some(0), &format!("zero sums from two branches | Expected: 0, Got: {:?}", result));

    let mut chain: Option<Box<Node>> = None;
    for _ in 0..5000 {
        chain = node(1, chain, None);
    }
    counts = subtree_sum_counts(&chain);
    t.check(
        7,
        counts.len() == 5000 && counts.get(&5000i64) == Some(&1),
        &format!("5000-deep chain without recursion | distinct sums: {}", counts.len()),
    );

    let mut rng = Rng(19);
    let mut bad: u32 = 0;
    for round in 0..300 {
        let root = random_tree(&mut rng, 5);
        if subtree_sum_counts(&root) != subtree_sum_counts_brute_force(&root) {
            bad += 1;
        }
    }
    t.check(8, bad == 0, &format!("300 seeded random trees match the O(n^2) oracle | Bad: {}", bad));

    // Extra: values near the i32 limits must not overflow the sums.
    let extreme = node(i32::MAX, leaf(i32::MAX), leaf(i32::MAX));
    let extreme_counts = subtree_sum_counts(&extreme);
    t.check(
        9,
        extreme_counts.get(&(i32::MAX as i64)) == Some(&2) && extreme_counts.get(&(3i64 * (i32::MAX as i64))) == Some(&1),
        &format!("sums beyond the int range are kept exactly | Got: {:?}", sorted_pairs(&extreme_counts)),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
