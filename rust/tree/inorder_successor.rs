// This problem was asked by Amazon.
//
// Given a node in a binary search tree, return the next bigger element,
// also known as the inorder successor.
//
// For example, the inorder successor of 22 is 30.
//
//    10
//   /  \
//  5    30
//      /  \
//    22    35
//
// You can assume each node has a parent pointer.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Arena-backed BST with parent pointers. A node is an index into the vectors, so node identity is index
/// equality (the Java tests compared nodes by reference). `add` sets the parent of each child it is given,
/// like the Java constructor.
pub struct Tree {
    val: Vec<i32>,
    left: Vec<Option<usize>>,
    right: Vec<Option<usize>>,
    parent: Vec<Option<usize>>,
}

impl Tree {
    pub fn new() -> Tree {
        Tree { val: Vec::new(), left: Vec::new(), right: Vec::new(), parent: Vec::new() }
    }

    /// Adds a node with the given children and returns its id.
    pub fn add(&mut self, val: i32, left: Option<usize>, right: Option<usize>) -> usize {
        let id = self.val.len();
        self.val.push(val);
        self.left.push(left);
        self.right.push(right);
        self.parent.push(None);
        if let Some(l) = left {
            self.parent[l] = Some(id);
        }
        if let Some(r) = right {
            self.parent[r] = Some(id);
        }
        id
    }

    pub fn leaf(&mut self, val: i32) -> usize {
        self.add(val, None, None)
    }
}

/// Two cases, no traversal of the whole tree needed:
/// 1. The node has a right subtree: the successor is that subtree's leftmost node (the smallest value larger
///    than the node).
/// 2. Otherwise climb parent pointers until we move up from a *left* child; that parent is the first
///    ancestor larger than the node. If we run out of ancestors, the node is the maximum and has no successor
///    (`None`).
///
/// A missing node (`None`) returns `Err`.
///
/// Time Complexity: O(h)
/// Space Complexity: O(1)
pub fn inorder_successor(tree: &Tree, node: Option<usize>) -> Result<Option<usize>, String> {
    let node: usize = match node {
        Some(n) => n,
        None => return Err("node must not be null".to_string()),
    };
    if let Some(right_child) = tree.right[node] {
        let mut current = right_child;
        while let Some(l) = tree.left[current] {
            current = l;
        }
        return Ok(Some(current));
    }

    let mut child = node;
    let mut parent = tree.parent[node];
    while let Some(p) = parent {
        if tree.right[p] == Some(child) {
            child = p;
            parent = tree.parent[p];
        } else {
            break;
        }
    }
    Ok(parent)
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

fn show(tree: &Tree, node: Option<usize>) -> String {
    match node {
        None => "null".to_string(),
        Some(i) => tree.val[i].to_string(),
    }
}

fn show_result(tree: &Tree, result: &Result<Option<usize>, String>) -> String {
    match result {
        Ok(node) => show(tree, *node),
        Err(message) => format!("error: {}", message),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    //    10
    //   /  \
    //  5    30
    //      /  \
    //    22    35
    let mut tree = Tree::new();
    let n22 = tree.leaf(22);
    let n35 = tree.leaf(35);
    let n30 = tree.add(30, Some(n22), Some(n35));
    let n5 = tree.leaf(5);
    let n10 = tree.add(10, Some(n5), Some(n30));

    let nodes: Vec<usize> = vec![n22, n5, n10, n30, n35];
    let expecteds: Vec<Option<usize>> = vec![
        Some(n30), // prompt example: no right child, parent is the successor
        Some(n10), // left child -> its parent
        Some(n22), // right subtree's leftmost node
        Some(n35), // right subtree with no left spine
        None,      // maximum has no successor
    ];
    let mut number: u32 = 0;
    for i in 0..nodes.len() {
        number += 1;
        let result = inorder_successor(&tree, Some(nodes[i]));
        t.check(
            number,
            result == Ok(expecteds[i]),
            &format!(
                "successor of {} | Expected: {}, Got: {}",
                tree.val[nodes[i]],
                show(&tree, expecteds[i]),
                show_result(&tree, &result)
            ),
        );
    }

    // Climb more than one level: 6 is a right child of 4, which is the
    // left child of 8, so the successor of 6 is 8.
    //      8
    //     /
    //    4
    //     \
    //      6
    let n6 = tree.leaf(6);
    let n4 = tree.add(4, None, Some(n6));
    let n8 = tree.add(8, Some(n4), None);
    let result = inorder_successor(&tree, Some(n6));
    t.check(
        6,
        result == Ok(Some(n8)),
        &format!(
            "climbs past a right-child link to the grandparent | Expected: 8, Got: {}",
            show_result(&tree, &result)
        ),
    );

    // Every node's successor must match the sorted order of the whole tree.
    let sorted: Vec<usize> = vec![n5, n10, n22, n30, n35];
    let mut ok = true;
    for i in 0..sorted.len() - 1 {
        ok = ok && inorder_successor(&tree, Some(sorted[i])) == Ok(Some(sorted[i + 1]));
    }
    t.check(7, ok, "chaining successors visits 5, 10, 22, 30, 35 in order");

    let rejected = inorder_successor(&tree, None).is_err();
    t.check(8, rejected, "a null node throws IllegalArgumentException");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
