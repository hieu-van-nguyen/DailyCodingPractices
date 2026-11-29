// This problem was asked by Apple.
//
// Given a tree, find the largest tree/subtree that is a BST.
//
// Given a tree, return the size of the largest tree/subtree that is a BST.
//
// (Using the same BST definition as p89: the left subtree's values are all
// <= the root, and the right subtree's values are all >= the root.)
#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

pub fn node(val: i32, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Option<Box<Node>> {
    Some(Box::new(Node { val, left, right }))
}

pub fn leaf(val: i32) -> Option<Box<Node>> {
    node(val, None, None)
}

/// Per-subtree summary: validity, size and value range (min/max are +/- infinity for an empty subtree).
struct Info {
    is_bst: bool,
    size: i32,
    min: i64,
    max: i64,
}

/// Post-order: for each node, first learn whether its left and right subtrees are themselves valid BSTs (and
/// their size/min/max), then decide whether the current node extends that into a larger valid BST or whether
/// the subtree is broken. Each subtree reports (is_bst, size, min, max) so each parent can check the
/// `<=`/`>=` constraint against its children's min/max without re-walking the subtree. An empty
/// subtree reports (true, 0, +infinity, -infinity), played here by i64::MAX / i64::MIN (every
/// i32 value lies strictly between them).
///
/// Whenever a subtree turns out not to be a BST, its reported size is irrelevant to the parent (the parent
/// can never be a BST either), but the running best size found so far has already recorded it.
///
/// Time Complexity: O(n)
/// Space Complexity: O(h), recursion depth
pub fn largest_bst_subtree(root: &Option<Box<Node>>) -> i32 {
    let mut best: i32 = 0;
    helper(root, &mut best);
    best
}

fn helper(node: &Option<Box<Node>>, best: &mut i32) -> Info {
    let n: &Node = match node {
        None => {
            return Info {
                is_bst: true,
                size: 0,
                min: i64::MAX,
                max: i64::MIN,
            };
        }
        Some(boxed) => &**boxed,
    };

    let left: Info = helper(&n.left, best);
    let right: Info = helper(&n.right, best);
    let val: i64 = n.val as i64;

    if left.is_bst && right.is_bst && left.max <= val && val <= right.min {
        let size: i32 = left.size + right.size + 1;
        if size > *best {
            *best = size;
        }
        return Info {
            is_bst: true,
            size,
            min: std::cmp::min(left.min, val),
            max: std::cmp::max(right.max, val),
        };
    }

    Info {
        is_bst: false,
        size: 0,
        min: i64::MIN,
        max: i64::MAX,
    }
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

    // Entire tree is a valid BST -> answer is the whole tree's size.
    let whole_bst = node(5, leaf(3), leaf(8));
    let result1 = largest_bst_subtree(&whole_bst);
    t.check(
        1,
        result1 == 3,
        &format!("Entire tree is a BST | Expected: 3, Got: {}", result1),
    );

    //        10
    //       /  \
    //      5    15
    //     / \     \
    //    1   8     7   <- 7 breaks the BST property at the root (7 < 10
    //                     but sits in the right subtree), and also at 15
    //                     (7 < 15, fine) -- but the left subtree {5,1,8}
    //                     is itself a valid 3-node BST.
    let left_subtree_bst = node(10, node(5, leaf(1), leaf(8)), node(15, None, leaf(7)));
    let result2 = largest_bst_subtree(&left_subtree_bst);
    t.check(
        2,
        result2 == 3,
        &format!("Largest valid BST is the left subtree | Expected: 3, Got: {}", result2),
    );

    // Single node.
    let result3 = largest_bst_subtree(&leaf(42));
    t.check(3, result3 == 1, &format!("Single node | Expected: 1, Got: {}", result3));

    // Empty tree.
    let empty: Option<Box<Node>> = None;
    let result4 = largest_bst_subtree(&empty);
    t.check(4, result4 == 0, &format!("Empty tree | Expected: 0, Got: {}", result4));

    // Equal values allowed (per the <=/>= rule) without breaking the BST.
    let equal_values = node(5, leaf(5), leaf(5));
    let result5 = largest_bst_subtree(&equal_values);
    t.check(
        5,
        result5 == 3,
        &format!("Equal values form a valid BST | Expected: 3, Got: {}", result5),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
