// This problem was asked by Palantir.
//
// Typically, an implementation of in-order traversal of a binary tree has
// O(h) space complexity, where h is the height of the tree. Write a program
// to compute the in-order traversal of a binary tree using O(1) space
#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeMap;

/// Binary tree stored in an arena: node `i` has value `vals[i]` and children `left[i]` / `right[i]`.
/// The child pointers are mutable because the Morris traversal threads them temporarily.
pub struct Tree<T> {
    pub vals: Vec<T>,
    pub left: Vec<Option<usize>>,
    pub right: Vec<Option<usize>>,
}

impl<T> Tree<T> {
    pub fn new() -> Tree<T> {
        Tree {
            vals: Vec::new(),
            left: Vec::new(),
            right: Vec::new(),
        }
    }

    /// Adds a node with the given children and returns its index.
    pub fn add(&mut self, val: T, left: Option<usize>, right: Option<usize>) -> usize {
        self.vals.push(val);
        self.left.push(left);
        self.right.push(right);
        self.vals.len() - 1
    }

    /// Adds a node without children and returns its index.
    pub fn leaf(&mut self, val: T) -> usize {
        self.add(val, None, None)
    }
}

/// Morris traversal. Instead of a stack, temporarily thread the tree: for a node with a left subtree, find the
/// rightmost node of that subtree (its in-order predecessor) and point its empty right pointer back at the node.
/// Reaching the node a second time through that thread shows the left subtree is finished, so visit the node,
/// remove the thread, and move right. A node without a left child is visited immediately.
///
/// Every thread is removed again before the traversal ends, so the tree is returned exactly as it was (this
/// is why the function collects a list instead of being an iterator: abandoning an iterator half way would leave
/// threads in the tree).
///
/// Time Complexity: O(n) (each edge is walked at most about twice)
/// Space Complexity: O(1) extra, apart from the output list
pub fn inorder_constant_space<T: Clone>(tree: &mut Tree<T>, root: Option<usize>) -> Vec<T> {
    let mut values: Vec<T> = Vec::new();
    let mut node: Option<usize> = root;
    while let Some(n) = node {
        let left_child: Option<usize> = tree.left[n];
        match left_child {
            None => {
                values.push(tree.vals[n].clone());
                node = tree.right[n];
            }
            Some(l) => {
                let mut predecessor: usize = l;
                loop {
                    let next: Option<usize> = tree.right[predecessor];
                    match next {
                        Some(p) if p != n => {
                            predecessor = p;
                        }
                        _ => break,
                    }
                }

                if tree.right[predecessor].is_none() {
                    tree.right[predecessor] = Some(n); // create the thread, then go left
                    node = Some(l);
                } else {
                    tree.right[predecessor] = None; // left side done: remove the thread
                    values.push(tree.vals[n].clone());
                    node = tree.right[n];
                }
            }
        }
    }
    values
}

/// Independent oracle: the ordinary O(h)-space recursion.
pub fn inorder_recursive<T: Clone>(tree: &Tree<T>, node: Option<usize>) -> Vec<T> {
    let mut values: Vec<T> = Vec::new();
    collect(tree, node, &mut values);
    values
}

fn collect<T: Clone>(tree: &Tree<T>, node: Option<usize>, out: &mut Vec<T>) {
    match node {
        None => {}
        Some(n) => {
            collect(tree, tree.left[n], out);
            out.push(tree.vals[n].clone());
            collect(tree, tree.right[n], out);
        }
    }
}

/// Every node's identity with the identities of its children, to prove the tree is unchanged.
pub fn snapshot<T>(tree: &Tree<T>, root: Option<usize>) -> BTreeMap<usize, (Option<usize>, Option<usize>)> {
    let mut state: BTreeMap<usize, (Option<usize>, Option<usize>)> = BTreeMap::new();
    let mut stack: Vec<usize> = Vec::new();
    if let Some(r) = root {
        stack.push(r);
    }
    while let Some(node) = stack.pop() {
        state.insert(node, (tree.left[node], tree.right[node]));
        if let Some(l) = tree.left[node] {
            stack.push(l);
        }
        if let Some(r) = tree.right[node] {
            stack.push(r);
        }
    }
    state
}

/// True if both snapshots hold the same nodes with the same child identities.
pub fn same_snapshot(
    a: &BTreeMap<usize, (Option<usize>, Option<usize>)>,
    b: &BTreeMap<usize, (Option<usize>, Option<usize>)>,
) -> bool {
    if a.len() != b.len() {
        return false;
    }
    for (key, value) in a.iter() {
        match b.get(key) {
            None => return false,
            Some(other) => {
                if other.0 != value.0 || other.1 != value.1 {
                    return false;
                }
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

fn random_tree(rng: &mut Rng, depth: u32, tree: &mut Tree<i32>, next_label: &mut i32) -> Option<usize> {
    if depth == 0 || rng.next_f64() < 0.25 {
        return None;
    }
    let label: i32 = *next_label;
    *next_label += 1;
    let left = random_tree(rng, depth - 1, tree, next_label);
    let right = random_tree(rng, depth - 1, tree, next_label);
    Some(tree.add(label, left, right))
}

fn strs(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    //        4
    //       / \
    //      2   6
    //     / \ / \
    //    1  3 5  7
    let mut tree: Tree<i32> = Tree::new();
    let n1 = tree.leaf(1);
    let n3 = tree.leaf(3);
    let n2 = tree.add(2, Some(n1), Some(n3));
    let n5 = tree.leaf(5);
    let n7 = tree.leaf(7);
    let n6 = tree.add(6, Some(n5), Some(n7));
    let n4 = tree.add(4, Some(n2), Some(n6));
    let root: Option<usize> = Some(n4);
    let result: Vec<i32> = inorder_constant_space(&mut tree, root);
    t.check(
        1,
        result == vec![1, 2, 3, 4, 5, 6, 7],
        &format!("balanced tree | Got: {:?}", result),
    );

    let mut empty: Tree<i32> = Tree::new();
    t.check(2, inorder_constant_space(&mut empty, None).is_empty(), "empty tree");

    let mut single: Tree<i32> = Tree::new();
    let s9 = single.leaf(9);
    t.check(3, inorder_constant_space(&mut single, Some(s9)) == vec![9], "single node");

    let before = snapshot(&tree, root);
    inorder_constant_space(&mut tree, root);
    t.check(
        4,
        same_snapshot(&snapshot(&tree, root), &before),
        "the tree's pointers are exactly as before (all threads removed)",
    );

    // Not a BST: in-order is simply left, node, right.
    let mut odd: Tree<String> = Tree::new();
    let lr = odd.leaf("LR".to_string());
    let l = odd.add("L".to_string(), None, Some(lr));
    let rl = odd.leaf("RL".to_string());
    let r = odd.add("R".to_string(), Some(rl), None);
    let odd_root = odd.add("root".to_string(), Some(l), Some(r));
    let odd_result: Vec<String> = inorder_constant_space(&mut odd, Some(odd_root));
    t.check(
        5,
        odd_result == strs(&["L", "LR", "root", "RL", "R"]),
        &format!("arbitrary values, not a search tree | Got: {:?}", odd_result),
    );

    // A left-leaning chain 100000 deep (the arena keeps this free of recursion).
    let mut chain: Tree<i32> = Tree::new();
    let mut chain_root: Option<usize> = None;
    for value in 0..100000i32 {
        let idx = chain.add(value, chain_root, None);
        chain_root = Some(idx);
    }
    let chain_result: Vec<i32> = inorder_constant_space(&mut chain, chain_root);
    let mut ok = chain_result.len() == 100000;
    let mut i: usize = 0;
    while ok && i < chain_result.len() {
        ok = chain_result[i] == i as i32;
        i += 1;
    }
    t.check(6, ok, "100000-deep chain, which would overflow a recursive traversal");

    let mut rng = Rng::new(43);
    let mut next_label: i32 = 0;
    let mut bad: u32 = 0;
    for round in 0..300 {
        let mut rt: Tree<i32> = Tree::new();
        let rroot = random_tree(&mut rng, 6, &mut rt, &mut next_label);
        let state = snapshot(&rt, rroot);
        let fast: Vec<i32> = inorder_constant_space(&mut rt, rroot);
        let slow: Vec<i32> = inorder_recursive(&rt, rroot);
        if fast != slow || !same_snapshot(&snapshot(&rt, rroot), &state) {
            bad += 1;
        }
    }
    t.check(
        7,
        bad == 0,
        &format!("300 seeded random trees: same order as the recursion, structure untouched | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
