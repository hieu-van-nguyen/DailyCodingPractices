// This problem was asked by Netflix.
//
// A Cartesian tree with sequence S is a binary tree defined by the following
// two properties:
//
// - It is heap-ordered, so that each parent value is strictly less than that
//   of its children.
// - An in-order traversal of the tree produces nodes with values that
//   correspond exactly to S.
//
// For example, given the sequence [3, 2, 6, 1, 9], the resulting Cartesian
// tree would be:
//
//       1
//     /   \
//   2       9
//  / \
// 3   6
//
// Given a sequence S, construct the corresponding Cartesian tree

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

// The tree is stored in an arena (Vec of nodes addressed by usize index) so the stack-based construction can
// re-link nodes freely and 100000-deep trees need no recursion to build, inspect or drop.
pub struct TreeNode {
    pub val: i32,
    pub left: Option<usize>,
    pub right: Option<usize>,
}

pub struct Tree {
    pub nodes: Vec<TreeNode>,
    pub root: Option<usize>,
}

/// Builds the tree in one left-to-right pass with a stack holding the "right spine" of the tree built so far
/// (the path from the root going right), whose values increase from bottom to top. For each new value v:
/// - pop every spine node larger than v. The last one popped (the one highest in the tree) becomes v's LEFT
///   child: it and its whole subtree come before v in the sequence and are larger than v;
/// - v becomes the RIGHT child of the node now on top of the stack, if any (that node is smaller than v
///   and nothing between them is);
/// - push v.
///
/// The bottom of the stack at the end is the root. Every element is pushed and popped at most once, so this is
/// O(n), against O(n log n) or worse for repeatedly splitting at the minimum. No recursion is used, so even a
/// sorted input (a tree as deep as it is long) is fine.
///
/// Values must be distinct: "strictly less than its children" cannot be satisfied if the minimum of some part
/// appears twice (one copy would have to be a descendant of the other), so duplicates return Err. An empty
/// sequence gives a tree with no root.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn build_cartesian_tree(sequence: &[i32]) -> Result<Tree, String> {
    let mut distinct: HashSet<i32> = HashSet::new();
    for value in sequence.iter() {
        distinct.insert(*value);
    }
    if distinct.len() != sequence.len() {
        return Err("a Cartesian tree with strict heap order needs distinct values".to_string());
    }
    let mut nodes: Vec<TreeNode> = Vec::with_capacity(sequence.len());
    // The stack holds arena indices; it is a Vec so the bottom (the root) stays reachable at the end.
    let mut stack: Vec<usize> = Vec::new();
    for value in sequence.iter() {
        let value = *value;
        let id = nodes.len();
        nodes.push(TreeNode { val: value, left: None, right: None });
        let mut last_popped: Option<usize> = None;
        while !stack.is_empty() && nodes[stack[stack.len() - 1]].val > value {
            last_popped = stack.pop();
        }
        nodes[id].left = last_popped;
        if !stack.is_empty() {
            let top = stack[stack.len() - 1];
            nodes[top].right = Some(id);
        }
        stack.push(id);
    }
    let root = if stack.is_empty() { None } else { Some(stack[0]) };
    Ok(Tree { nodes, root })
}

/// Independent oracle: the definition itself. The minimum is the root; what lies before it forms the left
/// subtree, what lies after it the right one. Returns the nested-tuple shape string directly.
pub fn build_by_splitting_shape(sequence: &[i32]) -> String {
    split(sequence, 0, sequence.len())
}

fn split(sequence: &[i32], from: usize, to: usize) -> String {
    if from >= to {
        return "None".to_string();
    }
    let mut position = from;
    for i in (from + 1)..to {
        if sequence[i] < sequence[position] {
            position = i;
        }
    }
    let left = split(sequence, from, position);
    let right = split(sequence, position + 1, to);
    format!("({}, {}, {})", sequence[position], left, right)
}

/// Nested tuple (value, left, right) of the tree as a string; recursive, for small trees.
pub fn shape(tree: &Tree) -> String {
    shape_at(tree, tree.root)
}

fn shape_at(tree: &Tree, node: Option<usize>) -> String {
    match node {
        None => "None".to_string(),
        Some(i) => format!(
            "({}, {}, {})",
            tree.nodes[i].val,
            shape_at(tree, tree.nodes[i].left),
            shape_at(tree, tree.nodes[i].right)
        ),
    }
}

/// Iterative in-order traversal (safe for very deep trees).
pub fn in_order(tree: &Tree) -> Vec<i32> {
    let mut values: Vec<i32> = Vec::new();
    let mut stack: Vec<usize> = Vec::new();
    let mut node: Option<usize> = tree.root;
    while !stack.is_empty() || node.is_some() {
        while let Some(i) = node {
            stack.push(i);
            node = tree.nodes[i].left;
        }
        let i = stack.pop().unwrap();
        values.push(tree.nodes[i].val);
        node = tree.nodes[i].right;
    }
    values
}

/// Iterative check that every parent is strictly less than its children.
pub fn is_heap_ordered(tree: &Tree) -> bool {
    let mut stack: Vec<usize> = Vec::new();
    if let Some(r) = tree.root {
        stack.push(r);
    }
    while let Some(i) = stack.pop() {
        let children: [Option<usize>; 2] = [tree.nodes[i].left, tree.nodes[i].right];
        for child in children.iter() {
            if let Some(c) = *child {
                if !(tree.nodes[i].val < tree.nodes[c].val) {
                    return false;
                }
                stack.push(c);
            }
        }
    }
    true
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

fn shuffle(items: &mut Vec<i32>, rng: &mut Rng) {
    let mut i: usize = items.len();
    while i > 1 {
        let j = rng.next_int(i);
        items.swap(i - 1, j);
        i -= 1;
    }
}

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

// range(from, to, step) like Python's range; step is never 0.
fn range(from: i32, to: i32, step: i32) -> Vec<i32> {
    let mut result: Vec<i32> = Vec::new();
    let mut v = from;
    if step > 0 {
        while v < to {
            result.push(v);
            v += step;
        }
    } else {
        while v > to {
            result.push(v);
            v += step;
        }
    }
    result
}

// Shape of a sequence whose build must succeed.
fn shape_of(seq: &[i32]) -> String {
    match build_cartesian_tree(seq) {
        Ok(tree) => shape(&tree),
        Err(e) => format!("Err({})", e),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let result = shape_of(&[3, 2, 6, 1, 9]);
    let expected = "(1, (2, (3, None, None), (6, None, None)), (9, None, None))";
    t.check(1, result == expected, &format!("prompt example | Expected: {}, Got: {}", expected, result));

    let empty_ok = match build_cartesian_tree(&[]) {
        Ok(tree) => tree.root.is_none(),
        Err(_) => false,
    };
    t.check(2, empty_ok, "empty sequence gives no tree");
    t.check(3, shape_of(&[7]) == "(7, None, None)", "one element");

    let result = shape_of(&[1, 2, 3]);
    t.check(
        4,
        result == "(1, None, (2, None, (3, None, None)))",
        &format!("an increasing sequence leans right | Got: {}", result),
    );

    let result = shape_of(&[3, 2, 1]);
    t.check(
        5,
        result == "(1, (2, (3, None, None), None), None)",
        &format!("a decreasing sequence leans left | Got: {}", result),
    );

    let result = shape_of(&[2, 1, 3]);
    t.check(
        6,
        result == "(1, (2, None, None), (3, None, None))",
        "a valley: the minimum is the root",
    );

    let mut errors: Vec<String> = Vec::new();
    let dups: Vec<Vec<i32>> = vec![vec![1, 1], vec![3, 2, 3], vec![5, 4, 5, 4]];
    for bad in dups.iter() {
        if build_cartesian_tree(bad).is_ok() {
            errors.push(format!("{:?}", bad));
        }
    }
    t.check(
        7,
        errors.is_empty(),
        &format!("duplicate values raise IllegalArgumentException | Accepted: {:?}", errors),
    );

    let mut rng = Rng::new(137);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..1000 {
        let mut pool: Vec<i32> = Vec::new();
        for v in -30..60 {
            pool.push(v);
        }
        shuffle(&mut pool, &mut rng);
        let len = rng.next_int(15);
        let values: Vec<i32> = pool[0..len].to_vec();
        let built = build_cartesian_tree(&values).unwrap();
        if shape(&built) != build_by_splitting_shape(&values) || in_order(&built) != values || !is_heap_ordered(&built) {
            bad.push(format!("{:?}", values));
        }
    }
    let shown: Vec<String> = bad.iter().take(1).cloned().collect();
    t.check(
        8,
        bad.is_empty(),
        &format!(
            "1000 seeded random sequences: same tree as splitting at the minimum, in-order equals the input, heap-ordered | Bad: {:?}",
            shown
        ),
    );

    let n: i32 = 100_000;
    let ascending_input = range(0, n, 1);
    let descending_input = range(n, 0, -1);
    let ascending = build_cartesian_tree(&ascending_input).unwrap();
    let descending = build_cartesian_tree(&descending_input).unwrap();
    let ok = in_order(&ascending) == ascending_input
        && is_heap_ordered(&ascending)
        && in_order(&descending) == descending_input
        && is_heap_ordered(&descending);
    t.check(9, ok, "100000 sorted values give trees 100000 deep, built (and checked) without recursion");

    // 200000 distinct random values, kept in first-seen order.
    let mut chosen: HashSet<i32> = HashSet::new();
    let mut big: Vec<i32> = Vec::new();
    while big.len() < 200_000 {
        let v = rng.next_int(10_000_000) as i32;
        if chosen.insert(v) {
            big.push(v);
        }
    }
    let built = build_cartesian_tree(&big).unwrap();
    t.check(
        10,
        in_order(&built) == big && is_heap_ordered(&built),
        "200000 random values in a single linear pass",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
