// This problem was asked by Google.
//
// Given a binary search tree and a range [a, b] (inclusive), return the sum of
// the elements of the binary search tree within the range.
//
// For example, given the following tree:
//
//     5
//    / \
//   3   8
//  / \ / \
// 2  4 6  10
//
// and the range [4, 9], return 23 (5 + 4 + 6 + 8).

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::sync::atomic::{AtomicUsize, Ordering};

// Counts how many times a counting node's value is read (the Java test used a CountingNode subclass).
static VISITS: AtomicUsize = AtomicUsize::new(0);

pub struct TreeNode {
    val: i32,
    counting: bool,
    pub left: Option<Box<TreeNode>>,
    pub right: Option<Box<TreeNode>>,
}

impl TreeNode {
    pub fn new(val: i32) -> TreeNode {
        TreeNode { val, counting: false, left: None, right: None }
    }

    pub fn with_children(val: i32, left: Option<Box<TreeNode>>, right: Option<Box<TreeNode>>) -> TreeNode {
        TreeNode { val, counting: false, left, right }
    }

    /// The node's value (an accessor so the test can count reads of counting nodes).
    pub fn val(&self) -> i32 {
        if self.counting {
            VISITS.fetch_add(1, Ordering::SeqCst);
        }
        self.val
    }
}

fn boxed(node: TreeNode) -> Option<Box<TreeNode>> {
    Some(Box::new(node))
}

fn leaf(val: i32) -> Option<Box<TreeNode>> {
    boxed(TreeNode::new(val))
}

fn node(val: i32, left: Option<Box<TreeNode>>, right: Option<Box<TreeNode>>) -> Option<Box<TreeNode>> {
    boxed(TreeNode::with_children(val, left, right))
}

/// Walk the tree but skip the parts that cannot contain anything in [low, high], using the BST ordering: when a
/// node is below the range (val < low), its whole LEFT subtree is smaller still, so only the right child
/// matters; when it is above the range (val > high), only the left child matters. A node inside the range
/// counts and both children are visited. Visits only the nodes in the range plus the nodes along the two
/// boundary paths: O(h + k) for k elements in the range.
///
/// The range is inclusive on both ends; an empty range (low > high) sums to 0. An explicit stack is used so
/// a degenerate (list-shaped) tree cannot overflow the call stack. Duplicate values, if the tree has any, are
/// each counted. The sum is an i64 (values are i32, so it cannot overflow for fewer than 2^32 nodes).
///
/// Time Complexity: O(h + k)
/// Space Complexity: O(h)
pub fn range_sum(root: &Option<Box<TreeNode>>, low: i32, high: i32) -> i64 {
    if low > high {
        return 0;
    }
    let mut total: i64 = 0;
    let mut stack: Vec<&TreeNode> = Vec::new();
    if let Some(r) = root {
        stack.push(&**r);
    }
    while let Some(n) = stack.pop() {
        let value = n.val();
        if value < low {
            if let Some(r) = &n.right {
                stack.push(&**r);
            }
        } else if value > high {
            if let Some(l) = &n.left {
                stack.push(&**l);
            }
        } else {
            total += value as i64;
            if let Some(l) = &n.left {
                stack.push(&**l);
            }
            if let Some(r) = &n.right {
                stack.push(&**r);
            }
        }
    }
    total
}

/// Independent oracle: an in-order traversal of the whole tree, summing the values that fall in range.
pub fn range_sum_by_flattening(root: &Option<Box<TreeNode>>, low: i32, high: i32) -> i64 {
    let mut values: Vec<i32> = Vec::new();
    let mut stack: Vec<&TreeNode> = Vec::new();
    let mut cur: Option<&TreeNode> = root.as_deref();
    while !stack.is_empty() || cur.is_some() {
        while let Some(n) = cur {
            stack.push(n);
            cur = n.left.as_deref();
        }
        let top = stack.pop().unwrap();
        values.push(top.val());
        cur = top.right.as_deref();
    }
    let mut sum: i64 = 0;
    for v in values.iter() {
        if low <= *v && *v <= high {
            sum += *v as i64;
        }
    }
    sum
}

/// Plain BST insertion (duplicates go right); used to build test trees. Takes and returns the root by value
/// (the random test trees are small, so the recursion is shallow).
pub fn insert(root: Option<Box<TreeNode>>, value: i32) -> Option<Box<TreeNode>> {
    match root {
        None => leaf(value),
        Some(mut n) => {
            if value < n.val() {
                let l = n.left.take();
                n.left = insert(l, value);
            } else {
                let r = n.right.take();
                n.right = insert(r, value);
            }
            Some(n)
        }
    }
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

fn balanced(low: i32, high: i32) -> Option<Box<TreeNode>> {
    if low > high {
        return None;
    }
    let mid = (low + high) / 2;
    let left = balanced(low, mid - 1);
    let right = balanced(mid + 1, high);
    let mut n = TreeNode::with_children(mid, left, right);
    n.counting = true;
    boxed(n)
}

fn run_tests() -> u32 {
    let mut t = Tester { failures: 0 };

    let root = node(
        5,
        node(3, leaf(2), leaf(4)),
        node(8, leaf(6), leaf(10)),
    );
    let mut result = range_sum(&root, 4, 9);
    t.check(1, result == 23, &format!("prompt example [4, 9]: 5 + 4 + 6 + 8 | Expected: 23, Got: {}", result));

    let ranges: Vec<(i32, i32)> = vec![
        (2, 10),
        (0, 100),
        (6, 6),
        (7, 7),
        (9, 20),
        (-5, 1),
        (5, 5),
        (2, 2),
        (10, 10),
        (9, 4),
        (3, 8),
    ];
    let expecteds: Vec<i64> = vec![38, 38, 6, 0, 10, 0, 5, 2, 10, 0, 26];
    let mut test_number: u32 = 1;
    for i in 0..ranges.len() {
        test_number += 1;
        let low = ranges[i].0;
        let high = ranges[i].1;
        result = range_sum(&root, low, high);
        t.check(
            test_number,
            result == expecteds[i] && expecteds[i] == range_sum_by_flattening(&root, low, high),
            &format!("range [{}, {}] | Expected: {}, Got: {}", low, high, expecteds[i], result),
        );
    }

    test_number += 1;
    let empty: Option<Box<TreeNode>> = None;
    t.check(test_number, range_sum(&empty, 1, 5) == 0, "empty tree");

    test_number += 1;
    let mut rng = Rng::new(150);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..500 {
        let mut tree: Option<Box<TreeNode>> = None;
        let count = rng.next_int(21);
        for _i in 0..count {
            let v = rng.next_int(61) as i32 - 20; // duplicates possible
            tree = insert(tree, v);
        }
        let low = rng.next_int(71) as i32 - 25;
        let high = rng.next_int(71) as i32 - 25;
        if range_sum(&tree, low, high) != range_sum_by_flattening(&tree, low, high) {
            bad.push(format!("({}, {})", low, high));
        }
    }
    let shown: Vec<String> = bad.iter().take(2).cloned().collect();
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "500 seeded random BSTs (with duplicates) and random ranges match flatten-and-filter | Bad: {:?}",
            shown
        ),
    );

    test_number += 1;
    let mut chain: Option<Box<TreeNode>> = None;
    let mut value: i32 = 99_999;
    while value >= 0 {
        chain = node(value, None, chain);
        value -= 1;
    }
    t.check(test_number, range_sum(&chain, 10, 20) == 165, "a 100000-node list-shaped tree (no recursion)");

    test_number += 1;
    let n: i32 = (1 << 14) - 1;
    let tree = balanced(1, n);
    VISITS.store(0, Ordering::SeqCst);
    result = range_sum(&tree, 100, 110);
    let visits = VISITS.load(Ordering::SeqCst);
    t.check(
        test_number,
        result == 1155 && visits < 80,
        &format!(
            "pruning: a narrow range in a {}-node balanced tree touches only {} value reads, not {}",
            n, visits, n
        ),
    );

    t.failures
}

fn main() {
    // Dropping the 100000-deep chain recurses, so run on a thread with a big stack.
    let handle = std::thread::Builder::new()
        .stack_size(512 * 1024 * 1024)
        .spawn(move || run_tests())
        .unwrap();
    let failures = handle.join().unwrap();
    if failures > 0 {
        std::process::exit(1);
    }
}
