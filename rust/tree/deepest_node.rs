// This problem was asked by Google.
//
// Given the root of a binary tree, return a deepest node. For example, in
// the following tree, return d.
//
//     a
//    / \
//   b   c
//  /
// d

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Arena-backed generic binary tree. A node is an index into the vectors, so node identity is index equality
/// (the Java tests compared nodes by reference). `None` children / root play the role of `null`.
pub struct Tree<T> {
    vals: Vec<T>,
    left: Vec<Option<usize>>,
    right: Vec<Option<usize>>,
}

impl<T> Tree<T> {
    pub fn new() -> Tree<T> {
        Tree { vals: Vec::new(), left: Vec::new(), right: Vec::new() }
    }

    /// Adds a node with the given children and returns its id.
    pub fn add(&mut self, val: T, left: Option<usize>, right: Option<usize>) -> usize {
        self.vals.push(val);
        self.left.push(left);
        self.right.push(right);
        self.vals.len() - 1
    }

    pub fn leaf(&mut self, val: T) -> usize {
        self.add(val, None, None)
    }
}

/// Level-order (BFS) traversal: the last node dequeued is guaranteed to be on the deepest level, since every
/// shallower level is fully drained from the queue before any deeper node is added. Returns `None` for an empty
/// tree.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n) for the queue (worst case, a full last level)
pub fn deepest_node<T>(tree: &Tree<T>, root: Option<usize>) -> Option<usize> {
    let root_id = match root {
        Some(r) => r,
        None => return None,
    };

    let mut queue: Vec<usize> = Vec::new();
    queue.push(root_id);
    let mut last = root_id;

    while !queue.is_empty() {
        let mut next_queue: Vec<usize> = Vec::new();
        for &node in queue.iter() {
            last = node;
            if let Some(l) = tree.left[node] {
                next_queue.push(l);
            }
            if let Some(r) = tree.right[node] {
                next_queue.push(r);
            }
        }
        queue = next_queue;
    }

    Some(last)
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

/// Text of a node's value, or "None" for no node.
fn show(tree: &Tree<String>, node: Option<usize>) -> String {
    match node {
        Some(i) => tree.vals[i].clone(),
        None => "None".to_string(),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    //     a
    //    / \
    //   b   c
    //  /
    // d
    let mut tree: Tree<String> = Tree::new();
    let d = tree.leaf("d".to_string());
    let b = tree.add("b".to_string(), Some(d), None);
    let c = tree.leaf("c".to_string());
    let a = tree.add("a".to_string(), Some(b), Some(c));

    let result1 = deepest_node(&tree, Some(a));
    t.check(
        1,
        result1 == Some(d),
        &format!("Unique deepest node | Expected: d, Got: {}", show(&tree, result1)),
    );

    // Two nodes tied for deepest -- assert membership, not one hardcoded node.
    let e = tree.leaf("e".to_string());
    let f = tree.leaf("f".to_string());
    let b2 = tree.add("b".to_string(), Some(e), None);
    let c2 = tree.add("c".to_string(), None, Some(f));
    let a2 = tree.add("a".to_string(), Some(b2), Some(c2));
    let result2 = deepest_node(&tree, Some(a2));
    t.check(
        2,
        result2 == Some(e) || result2 == Some(f),
        &format!("Two-deepest tie | Expected: e or f, Got: {}", show(&tree, result2)),
    );

    // Single node tree.
    let single = tree.leaf("x".to_string());
    let result3 = deepest_node(&tree, Some(single));
    t.check(
        3,
        result3 == Some(single),
        &format!("Single-node tree | Expected: x, Got: {}", show(&tree, result3)),
    );

    // Empty tree.
    let result4 = deepest_node(&tree, None);
    t.check(4, result4.is_none(), &format!("Empty tree | Expected: None, Got: {}", show(&tree, result4)));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
