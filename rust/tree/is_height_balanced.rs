// This problem was asked by PayPal.
//
// Given a binary tree, determine whether or not it is height-balanced. A
// height-balanced binary tree can be defined as one in which the heights of
// the two subtrees of any node never differ by more than one.
#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Binary tree stored in an arena: node `i` has value `vals[i]` and children `left[i]` / `right[i]`.
pub struct Tree {
    pub vals: Vec<i32>,
    pub left: Vec<Option<usize>>,
    pub right: Vec<Option<usize>>,
}

impl Tree {
    pub fn new() -> Tree {
        Tree {
            vals: Vec::new(),
            left: Vec::new(),
            right: Vec::new(),
        }
    }

    /// Adds a node with the given children and returns it as a (Some) root handle.
    pub fn node(&mut self, val: i32, left: Option<usize>, right: Option<usize>) -> Option<usize> {
        self.vals.push(val);
        self.left.push(left);
        self.right.push(right);
        Some(self.vals.len() - 1)
    }

    pub fn leaf(&mut self, val: i32) -> Option<usize> {
        self.node(val, None, None)
    }
}

/// One post-order pass that computes every node's height from its children's heights and checks the balance
/// rule on the way, instead of recomputing heights at every node (which would cost O(n^2) on a long chain).
/// The first node whose subtrees differ in height by more than one ends the search with false. The traversal
/// uses an explicit stack, so a very deep tree cannot overflow the call stack. An empty tree (None) has
/// height 0 and is balanced.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn is_balanced(tree: &Tree, root: Option<usize>) -> bool {
    let mut heights: Vec<i32> = vec![0; tree.vals.len()]; // node -> height, filled children-first
    // Each frame is (node, children_done).
    let mut stack: Vec<(Option<usize>, bool)> = Vec::new();
    stack.push((root, false));
    while let Some((maybe_node, children_done)) = stack.pop() {
        let node: usize = match maybe_node {
            None => continue,
            Some(n) => n,
        };
        if !children_done {
            stack.push((Some(node), true));
            stack.push((tree.right[node], false));
            stack.push((tree.left[node], false));
        } else {
            let left: i32 = height_of(&heights, tree.left[node]);
            let right: i32 = height_of(&heights, tree.right[node]);
            if (left - right).abs() > 1 {
                return false;
            }
            heights[node] = 1 + std::cmp::max(left, right);
        }
    }
    true
}

fn height_of(heights: &Vec<i32>, child: Option<usize>) -> i32 {
    match child {
        Some(c) => heights[c],
        None => 0,
    }
}

/// Independent oracle: the textbook recursion that recomputes heights at every node.
pub fn is_balanced_naive(tree: &Tree, node: Option<usize>) -> bool {
    match node {
        None => true,
        Some(n) => {
            (height(tree, tree.left[n]) - height(tree, tree.right[n])).abs() <= 1
                && is_balanced_naive(tree, tree.left[n])
                && is_balanced_naive(tree, tree.right[n])
        }
    }
}

fn height(tree: &Tree, node: Option<usize>) -> i32 {
    match node {
        None => 0,
        Some(n) => 1 + std::cmp::max(height(tree, tree.left[n]), height(tree, tree.right[n])),
    }
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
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

fn random_tree(rng: &mut Rng, depth: u32, tree: &mut Tree) -> Option<usize> {
    if depth == 0 || rng.next_f64() < 0.2 {
        return None;
    }
    let left = random_tree(rng, depth - 1, tree);
    let right = random_tree(rng, depth - 1, tree);
    tree.node(0, left, right)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let empty = Tree::new();
    t.check(1, is_balanced(&empty, None), "empty tree | Expected: true");

    let mut t2 = Tree::new();
    let r2 = t2.leaf(1);
    t.check(2, is_balanced(&t2, r2), "single node | Expected: true");

    let mut t3 = Tree::new();
    let c3 = t3.leaf(2);
    let r3 = t3.node(1, c3, None);
    t.check(
        3,
        is_balanced(&t3, r3),
        "a child on one side only: heights 1 and 0 | Expected: true",
    );

    let mut t4 = Tree::new();
    let a4 = t4.leaf(3);
    let b4 = t4.node(2, a4, None);
    let r4 = t4.node(1, b4, None);
    t.check(
        4,
        !is_balanced(&t4, r4),
        "a chain of three: heights 2 and 0 | Expected: false",
    );

    let mut t5 = Tree::new();
    let n4 = t5.leaf(4);
    let n5 = t5.leaf(5);
    let n2 = t5.node(2, n4, n5);
    let n6 = t5.leaf(6);
    let n7 = t5.leaf(7);
    let n3 = t5.node(3, n6, n7);
    let r5 = t5.node(1, n2, n3);
    t.check(5, is_balanced(&t5, r5), "perfect tree | Expected: true");

    // The root's two subtrees both have height 3, but the left one is itself unbalanced:
    // node 2 has a chain of height 2 on the left and nothing on the right.
    let mut t6 = Tree::new();
    let n8 = t6.leaf(8);
    let n4b = t6.node(4, n8, None);
    let n2b = t6.node(2, n4b, None);
    let n9 = t6.leaf(9);
    let n5b = t6.node(5, n9, None);
    let n6b = t6.leaf(6);
    let n3b = t6.node(3, n5b, n6b);
    let r6 = t6.node(1, n2b, n3b);
    t.check(
        6,
        !is_balanced(&t6, r6),
        "balanced at the root but not deeper down | Expected: false",
    );

    let mut chain = Tree::new();
    let mut chain_root: Option<usize> = None;
    for i in 0..5000i32 {
        chain_root = chain.node(i, chain_root, None);
    }
    t.check(
        7,
        !is_balanced(&chain, chain_root),
        "a 5000-deep chain is handled without recursion | Expected: false",
    );

    let mut rng = Rng::new(66);
    let mut bad: u32 = 0;
    let mut saw_true = false;
    let mut saw_false = false;
    for round in 0..400 {
        let mut tree = Tree::new();
        let root = random_tree(&mut rng, 5, &mut tree);
        let result: bool = is_balanced(&tree, root);
        if result {
            saw_true = true;
        } else {
            saw_false = true;
        }
        if result != is_balanced_naive(&tree, root) {
            bad += 1;
        }
    }
    t.check(
        8,
        bad == 0 && saw_true && saw_false,
        &format!(
            "400 seeded random trees match the naive recursion (both outcomes occur) | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
