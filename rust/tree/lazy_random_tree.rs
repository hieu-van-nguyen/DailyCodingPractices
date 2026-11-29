// This problem was asked by Jane Street.
//
// Generate a finite, but an arbitrarily large binary tree quickly in O(1).
//
// That is, generate() should return a tree whose size is unbounded but
// finite.
#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;

/// Arena of lazily created nodes. A node knows only its remaining height and creates its children the first
/// time they are accessed. Nothing below a node exists until someone walks there, which is what lets generate()
/// return in O(1) regardless of how large the tree is going to be.
///
/// The Java class kept a static `created` counter that the tests reset; here every tree owns its arena, so
/// `created()` is the number of nodes materialized in this tree and a "reset" is simply a fresh `LazyTree`.
pub struct LazyTree {
    heights: Vec<i32>,
    left: Vec<Option<usize>>,
    right: Vec<Option<usize>>,
}

impl LazyTree {
    pub fn new() -> LazyTree {
        LazyTree {
            heights: Vec::new(),
            left: Vec::new(),
            right: Vec::new(),
        }
    }

    fn new_node(&mut self, height: i32) -> usize {
        self.heights.push(height);
        self.left.push(None);
        self.right.push(None);
        self.heights.len() - 1
    }

    /// Number of nodes materialized so far.
    pub fn created(&self) -> usize {
        self.heights.len()
    }

    pub fn height(&self, node: usize) -> i32 {
        self.heights[node]
    }

    /// The left child (created and cached on first access), or None for a height-0 leaf.
    pub fn left(&mut self, node: usize) -> Option<usize> {
        let h: i32 = self.heights[node];
        if h > 0 && self.left[node].is_none() {
            let child: usize = self.new_node(h - 1);
            self.left[node] = Some(child);
        }
        self.left[node]
    }

    /// The right child (created and cached on first access), or None for a height-0 leaf.
    pub fn right(&mut self, node: usize) -> Option<usize> {
        let h: i32 = self.heights[node];
        if h > 0 && self.right[node].is_none() {
            let child: usize = self.new_node(h - 1);
            self.right[node] = Some(child);
        }
        self.right[node]
    }
}

/// Chooses the tree's height by counting consecutive heads from a fair coin, then returns only the root; the
/// tree is a complete binary tree of that height whose nodes are built on demand.
///
/// Every outcome is a finite integer height, so every tree returned is finite (size 2^(height + 1) - 1),
/// yet no height is impossible, so the size is unbounded. The number of coin flips is geometric, so the
/// expected setup cost is O(1) and independent of the tree's size.
///
/// Note: the *expected* size of the tree is infinite (a heavy tail), so fully traversing a tree from
/// the default coin is not safe in general; tests inject a seeded coin.
///
/// `coin` is a zero-argument function returning Ok(true) for heads (Err if a scripted coin runs out).
///
/// Time Complexity: O(1) expected, independent of the tree's size
/// Space Complexity: O(1) until nodes are accessed
pub fn generate<F: FnMut() -> Result<bool, String>>(tree: &mut LazyTree, mut coin: F) -> Result<usize, String> {
    let mut height: i32 = 0;
    while coin()? {
        height += 1;
    }
    Ok(tree.new_node(height))
}

/// generate() with the default fair coin (seeded from the clock).
pub fn generate_default(tree: &mut LazyTree) -> usize {
    let seed: u64 = match std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH) {
        Ok(d) => d.as_nanos() as u64,
        Err(_) => 12345,
    };
    let mut rng = Rng::new(seed);
    match generate(tree, || Ok(rng.next_f64() < 0.5)) {
        Ok(root) => root,
        Err(_) => tree.new_node(0),
    }
}

/// Counts the nodes of a (small enough) tree with an explicit stack, materializing them as it goes.
///
/// Time Complexity: O(n)
/// Space Complexity: O(h)
pub fn count_nodes(tree: &mut LazyTree, root: usize) -> u64 {
    let mut count: u64 = 0;
    let mut stack: Vec<usize> = Vec::new();
    stack.push(root);
    while let Some(node) = stack.pop() {
        count += 1;
        if let Some(l) = tree.left(node) {
            stack.push(l);
        }
        if let Some(r) = tree.right(node) {
            stack.push(r);
        }
    }
    count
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

/// A scripted coin; like Python's next(iterator) it fails once the flips run out.
fn coin_from(flips: Vec<bool>) -> impl FnMut() -> Result<bool, String> {
    let mut position: usize = 0;
    move || {
        if position >= flips.len() {
            return Err("coin script exhausted".to_string());
        }
        let value: bool = flips[position];
        position += 1;
        Ok(value)
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    // Height 3: three heads, then a tail.
    let mut tree = LazyTree::new();
    let root: usize = generate(&mut tree, coin_from(vec![true, true, true, false])).unwrap();
    t.check(
        1,
        tree.created() == 1,
        &format!("generate() materializes only the root | Expected: 1, Got: {}", tree.created()),
    );

    let left: Option<usize> = tree.left(root);
    let same_again: Option<usize> = tree.left(root);
    t.check(
        2,
        tree.created() == 2 && left == same_again,
        &format!(
            "children appear on first access and are cached | Expected: created=2, Got: {}",
            tree.created()
        ),
    );

    let total: u64 = count_nodes(&mut tree, root);
    t.check(
        3,
        total == 15 && tree.created() == 15,
        &format!(
            "full traversal of a height-3 tree | Expected: 15 nodes, Got: {} (created {})",
            total,
            tree.created()
        ),
    );

    let mut tree4 = LazyTree::new();
    let leaf: usize = generate(&mut tree4, coin_from(vec![false])).unwrap();
    let leaf_left = tree4.left(leaf);
    let leaf_right = tree4.right(leaf);
    let leaf_count = count_nodes(&mut tree4, leaf);
    t.check(
        4,
        leaf_left.is_none() && leaf_right.is_none() && leaf_count == 1,
        "height 0 gives a single leaf",
    );

    // Arbitrarily large: 1000 heads in a row still returns instantly with one node, and the tree is exactly
    // 1000 levels deep when walked.
    let mut tree5 = LazyTree::new();
    let mut flips: Vec<bool> = vec![false; 1001];
    for i in 0..1000 {
        flips[i] = true;
    }
    let deep: usize = generate(&mut tree5, coin_from(flips)).unwrap();
    let created_at_start: usize = tree5.created();
    let mut depth: i32 = 0;
    let mut node: usize = deep;
    while let Some(next) = tree5.left(node) {
        node = next;
        depth += 1;
    }
    t.check(
        5,
        created_at_start == 1 && depth == 1000 && tree5.created() == 1001,
        &format!(
            "height-1000 tree is lazy but finite | Expected: start=1, depth=1000, Got: start={}, depth={}",
            created_at_start, depth
        ),
    );

    // Live generator path with a seeded coin (deterministic, bounded): every tree must be finite and complete,
    // i.e. size + 1 is a power of two.
    let mut rng = Rng::new(7);
    let mut all_complete = true;
    let mut sizes: BTreeSet<u64> = BTreeSet::new();
    for i in 0..50 {
        let mut tree6 = LazyTree::new();
        let root6: usize = generate(&mut tree6, || Ok(rng.next_f64() < 0.5)).unwrap();
        let size: u64 = count_nodes(&mut tree6, root6);
        sizes.insert(size);
        all_complete = all_complete && ((size + 1) & size) == 0;
    }
    t.check(
        6,
        all_complete,
        &format!("50 seeded trees are all finite complete trees | sizes: {:?}", sizes),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
