// This problem was asked by LinkedIn.
//
// Determine whether a tree is a valid binary search tree.
//
// A binary search tree is a tree with two children, left and right, and
// satisfies the constraint that the key in the left child must be less
// than or equal to the root and the key in the right child must be
// greater than or equal to the root.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// A binary tree node.
#[derive(Debug, Clone, PartialEq)]
pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

type Tree = Option<Box<Node>>;

/// Carry a (lower, upper) bound down from the root, not just a check against the immediate parent -- a node
/// must respect every ancestor's constraint, not only its direct parent's. Each step down narrows the bound:
/// going left tightens the upper bound to the current value, going right tightens the lower bound. The bounds
/// start at i64::MIN / i64::MAX (Python used -inf / inf), which every i32 value satisfies.
///
/// Time Complexity: O(n)
/// Space Complexity: O(h), recursion depth
pub fn is_valid_bst(root: &Tree) -> bool {
    is_valid_bst_bounded(root, i64::MIN, i64::MAX)
}

pub fn is_valid_bst_bounded(root: &Tree, lower: i64, upper: i64) -> bool {
    let n = match root {
        None => return true,
        Some(b) => b,
    };

    let v = n.val as i64;
    if !(lower <= v && v <= upper) {
        return false;
    }

    is_valid_bst_bounded(&n.left, lower, v) && is_valid_bst_bounded(&n.right, v, upper)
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

fn nd(val: i32, left: Tree, right: Tree) -> Tree {
    Some(Box::new(Node { val, left, right }))
}

fn lf(val: i32) -> Tree {
    nd(val, None, None)
}

fn main() {
    let mut t = Tester { failures: 0 };

    //   5
    //  / \
    // 3   8
    let valid = nd(5, lf(3), lf(8));
    let result1 = is_valid_bst(&valid);
    t.check(1, result1, &format!("Valid small BST | Expected: true, Got: {:?}", result1));

    //   5
    //  / \
    // 8   3   <- direct children swapped relative to the root
    let invalid_direct = nd(5, lf(8), lf(3));
    let result2 = is_valid_bst(&invalid_direct);
    t.check(2, !result2, &format!("Direct child violation | Expected: false, Got: {:?}", result2));

    // Ancestor-bound violation that a parent-only check would miss:
    //      10
    //     /
    //    5
    //     \
    //      15     <- 15 > 5 passes a check against its immediate parent,
    //                but 15 sits in 10's LEFT subtree, where every value
    //                must be <= 10. A BST checker that only compares each
    //                node to its direct parent would wrongly call this
    //                valid.
    let grandparent_violation = nd(10, nd(5, None, lf(15)), None);
    let result3 = is_valid_bst(&grandparent_violation);
    t.check(
        3,
        !result3,
        &format!("15 violates ancestor 10 despite passing parent 5 | Expected: false, Got: {:?}", result3),
    );

    // Equal values allowed on both sides, per this prompt's <= / >= rule.
    let equal_values = nd(5, lf(5), lf(5));
    let result4 = is_valid_bst(&equal_values);
    t.check(4, result4, &format!("Equal values allowed | Expected: true, Got: {:?}", result4));

    // Single node and empty tree.
    t.check(5, is_valid_bst(&lf(1)), "Single node | Expected: true");
    t.check(6, is_valid_bst(&None), "Empty tree | Expected: true");

    let extremes = nd(0, lf(i32::MIN), lf(i32::MAX));
    let extremes_bad = nd(i32::MIN, None, nd(i32::MIN, lf(0), None));
    t.check(
        7,
        is_valid_bst(&extremes) && !is_valid_bst(&extremes_bad),
        "extreme int values stay within the initial bounds | Expected: true then false",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
