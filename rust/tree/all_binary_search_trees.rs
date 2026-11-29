// This problem was asked by Amazon.
//
// Given an integer N, construct all possible binary search trees with N
// nodes.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TreeNode {
    pub val: i32,
    pub left: Tree,
    pub right: Tree,
}

/// A possibly empty tree (Java null -> None).
pub type Tree = Option<Box<TreeNode>>;

fn leaf(val: i32) -> Tree {
    Some(Box::new(TreeNode { val: val, left: None, right: None }))
}

fn build(low: i32, high: i32) -> Vec<Tree> {
    let mut trees: Vec<Tree> = Vec::new();
    if low > high {
        trees.push(None);
        return trees;
    }
    for root in low..=high {
        let lefts = build(low, root - 1);
        let rights = build(root + 1, high); // each side is built once per root
        for left in lefts.iter() {
            for right in rights.iter() {
                // Cloning gives every tree its own, fully independent nodes.
                trees.push(Some(Box::new(TreeNode {
                    val: root,
                    left: left.clone(),
                    right: right.clone(),
                })));
            }
        }
    }
    trees
}

/// Uses the keys 1..N. Each key in turn is the root; every key below it must go in the left subtree and every
/// key above it in the right one, and those two ranges are independent. So the trees over a range
/// [low, high] are every (left tree over [low, root-1], right tree over [root+1, high]) pairing, for every
/// root. The empty range has exactly one tree: None.
///
/// Each returned tree is a separate, fully independent structure: no node is shared with another
/// tree (the subtrees are cloned when they are paired up), so changing one tree never changes another.
///
/// N = 0 returns a list holding a single None: there is exactly one tree with no nodes, the empty tree.
/// The count is the Catalan number C(N) = 1, 1, 2, 5, 14, 42, ...; the output itself is that many trees of N
/// nodes each. Returns `Err` for negative N.
///
/// Time Complexity: O(N * C(N)) to build and copy the output (the intermediate subtree lists are smaller
/// than the final list, and cloning costs O(N) per tree)
/// Space Complexity: O(N * C(N)) for the output
pub fn all_binary_search_trees(n: i32) -> Result<Vec<Tree>, String> {
    if n < 0 {
        return Err("N must not be negative".to_string());
    }
    Ok(build(1, n))
}

/// Independent count: C(n) = C(0) C(n-1) + C(1) C(n-2) + ... + C(n-1) C(0). Exact in an i64 up to n = 35;
/// returns None on overflow (Java: ArithmeticException).
pub fn catalan(n: usize) -> Option<i64> {
    let mut counts: Vec<i64> = vec![0; n + 1];
    counts[0] = 1;
    for size in 1..=n {
        let mut total: i64 = 0;
        for i in 0..size {
            let product = counts[i].checked_mul(counts[size - 1 - i])?;
            total = total.checked_add(product)?;
        }
        counts[size] = total;
    }
    Some(counts[n])
}

/// A string that identifies the tree's exact shape and keys.
pub fn serialize(node: &Tree) -> String {
    match node {
        None => "#".to_string(),
        Some(b) => format!("({} {} {})", b.val, serialize(&b.left), serialize(&b.right)),
    }
}

fn insert(root: Tree, key: i32) -> Tree {
    match root {
        None => leaf(key),
        Some(mut node) => {
            if key < node.val {
                let l = node.left.take();
                node.left = insert(l, key);
            } else {
                let r = node.right.take();
                node.right = insert(r, key);
            }
            Some(node)
        }
    }
}

fn permute(keys: &mut Vec<i32>, index: usize, shapes: &mut HashSet<String>) {
    if index == keys.len() {
        let mut root: Tree = None;
        for i in 0..keys.len() {
            root = insert(root, keys[i]);
        }
        shapes.insert(serialize(&root));
        return;
    }
    for i in index..keys.len() {
        keys.swap(index, i);
        permute(keys, index + 1, shapes);
        keys.swap(index, i);
    }
}

/// Independent oracle: insert each permutation of 1..N into a plain BST and collect the distinct results.
pub fn shapes_by_insertion(n: usize) -> HashSet<String> {
    let mut keys: Vec<i32> = Vec::new();
    for i in 0..n {
        keys.push((i + 1) as i32);
    }
    let mut shapes: HashSet<String> = HashSet::new();
    permute(&mut keys, 0, &mut shapes);
    shapes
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

fn in_order(node: &Tree, out: &mut Vec<i32>) {
    if let Some(b) = node {
        in_order(&b.left, out);
        out.push(b.val);
        in_order(&b.right, out);
    }
}

fn is_bst(node: &Tree, low: i64, high: i64) -> bool {
    match node {
        None => true,
        Some(b) => {
            let v = b.val as i64;
            low < v && v < high && is_bst(&b.left, low, v) && is_bst(&b.right, v, high)
        }
    }
}

/// Collects the address of every node (the Rust counterpart of Java object identity).
fn node_ids(node: &Tree, out: &mut Vec<usize>) {
    if let Some(b) = node {
        let address = &**b as *const TreeNode as usize;
        out.push(address);
        node_ids(&b.left, out);
        node_ids(&b.right, out);
    }
}

fn sorted_serials(trees: &[Tree]) -> Vec<String> {
    let mut serials: Vec<String> = Vec::new();
    for t in trees.iter() {
        serials.push(serialize(t));
    }
    serials.sort();
    serials
}

fn strs(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

fn trees_of(n: i32) -> Vec<Tree> {
    match all_binary_search_trees(n) {
        Ok(v) => v,
        Err(_) => Vec::new(),
    }
}

/// Follows left children (else right) down to a leaf and overwrites its key.
fn set_first_leaf(node: &mut TreeNode, value: i32) {
    if node.left.is_some() {
        set_first_leaf(node.left.as_mut().unwrap(), value);
    } else if node.right.is_some() {
        set_first_leaf(node.right.as_mut().unwrap(), value);
    } else {
        node.val = value;
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result = trees_of(0);
    t.check(
        1,
        result.len() == 1 && result[0].is_none(),
        &format!("N = 0: the single empty tree | Got: {:?}", result),
    );

    result = trees_of(1);
    t.check(2, sorted_serials(&result) == strs(&["(1 # #)"]), "N = 1");

    let mut serials = sorted_serials(&trees_of(2));
    t.check(
        3,
        serials == strs(&["(1 # (2 # #))", "(2 (1 # #) #)"]),
        &format!("N = 2: two trees | Got: {:?}", serials),
    );

    serials = sorted_serials(&trees_of(3));
    let mut expected: Vec<String> = strs(&[
        "(1 # (2 # (3 # #)))",
        "(1 # (3 (2 # #) #))",
        "(2 (1 # #) (3 # #))",
        "(3 (1 # (2 # #)) #)",
        "(3 (2 (1 # #) #) #)",
    ]);
    expected.sort();
    t.check(4, serials == expected, &format!("N = 3: the five trees | Got: {:?}", serials));

    let mut counts: Vec<i64> = Vec::new();
    let mut catalan_ok = true;
    for n in 0..10usize {
        counts.push(trees_of(n as i32).len() as i64);
        catalan_ok = catalan_ok && catalan(n) == Some(counts[n]);
    }
    let want_counts: Vec<i64> = vec![1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862];
    t.check(
        5,
        counts == want_counts && catalan_ok,
        &format!("counts are the Catalan numbers 1..4862 for N = 0..9 | Got: {:?}", counts),
    );

    let mut bad: Vec<i32> = Vec::new();
    for n in 1..8i32 {
        let trees = trees_of(n);
        let mut distinct: HashSet<String> = HashSet::new();
        let mut valid = true;
        let mut wanted: Vec<i32> = Vec::new();
        for i in 1..=n {
            wanted.push(i);
        }
        for tree in trees.iter() {
            distinct.insert(serialize(tree));
            let mut keys: Vec<i32> = Vec::new();
            in_order(tree, &mut keys);
            valid = valid && is_bst(tree, i64::MIN, i64::MAX) && keys == wanted;
        }
        if distinct.len() != trees.len() || !valid {
            bad.push(n);
        }
    }
    t.check(
        6,
        bad.is_empty(),
        &format!("N = 1..7: every tree is a valid BST holding exactly 1..N, and all trees are distinct | Bad N: {:?}", bad),
    );

    bad = Vec::new();
    for n in 1..7i32 {
        let generated: HashSet<String> = sorted_serials(&trees_of(n)).into_iter().collect();
        if generated != shapes_by_insertion(n as usize) {
            bad.push(n);
        }
    }
    t.check(
        7,
        bad.is_empty(),
        &format!("N = 1..6: the same set of trees as inserting every permutation into a BST | Bad N: {:?}", bad),
    );

    let trees5 = trees_of(5);
    let mut nodes: Vec<usize> = Vec::new();
    for tree in trees5.iter() {
        node_ids(tree, &mut nodes);
    }
    let unique: HashSet<usize> = nodes.iter().cloned().collect();
    t.check(
        8,
        nodes.len() == unique.len() && nodes.len() == 5 * trees5.len(),
        "no node object is shared between (or within) trees",
    );

    let mut trees4 = trees_of(4);
    let mut before: Vec<String> = Vec::new();
    for tree in trees4.iter() {
        before.push(serialize(tree));
    }
    if let Some(root) = trees4[0].as_mut() {
        root.val = 999;
        set_first_leaf(root, -1);
    }
    let mut others_same = true;
    for i in 1..trees4.len() {
        others_same = others_same && serialize(&trees4[i]) == before[i];
    }
    t.check(
        9,
        others_same && serialize(&trees4[0]) != before[0],
        "editing one tree leaves all the others unchanged",
    );

    let threw = all_binary_search_trees(-1).is_err();
    t.check(10, threw, "negative N is rejected (Err)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
