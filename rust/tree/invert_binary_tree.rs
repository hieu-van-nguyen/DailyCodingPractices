// This problem was asked by Google.
//
// Invert a binary tree.
//
// For example, given the following tree:
//
//     a
//    / \
//   b   c
//  / \  /
// d   e f
//
// should become:
//
//   a
//  / \
//  c  b
//  \  / \
//   f e  d
#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Binary tree node; the children are mutable because inversion swaps them in place.
pub struct Node<T> {
    pub val: T,
    pub left: Option<Box<Node<T>>>,
    pub right: Option<Box<Node<T>>>,
}

pub fn node<T>(val: T, left: Option<Box<Node<T>>>, right: Option<Box<Node<T>>>) -> Option<Box<Node<T>>> {
    Some(Box::new(Node { val, left, right }))
}

pub fn leaf<T>(val: T) -> Option<Box<Node<T>>> {
    node(val, None, None)
}

/// Recursively swap each node's left and right children, then invert both (now-swapped) subtrees. Mutates the
/// tree in place (the root stays the root, so nothing needs to be returned); an empty tree is left as None.
///
/// Time Complexity: O(n)
/// Space Complexity: O(h), recursion depth
pub fn invert_tree<T>(root: &mut Option<Box<Node<T>>>) {
    if let Some(boxed) = root {
        let n: &mut Node<T> = &mut **boxed;
        std::mem::swap(&mut n.left, &mut n.right);
        invert_tree(&mut n.left);
        invert_tree(&mut n.right);
    }
}

pub fn to_preorder<T: Clone>(root: &Option<Box<Node<T>>>) -> Vec<T> {
    let mut values: Vec<T> = Vec::new();
    preorder(root, &mut values);
    values
}

fn preorder<T: Clone>(node: &Option<Box<Node<T>>>, out: &mut Vec<T>) {
    if let Some(n) = node {
        out.push(n.val.clone());
        preorder(&n.left, out);
        preorder(&n.right, out);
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

fn strs(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    //     a            a
    //    / \          / \
    //   b   c   ->   c   b
    //  / \  /         \ / \
    // d   e f          f e d
    let d = leaf("d".to_string());
    let e = leaf("e".to_string());
    let f = leaf("f".to_string());
    let b = node("b".to_string(), d, e);
    let c = node("c".to_string(), f, None);
    let mut a = node("a".to_string(), b, c);

    invert_tree(&mut a);
    let result: Vec<String> = to_preorder(&a);
    // After inversion: a -> (c -> (None, f)) , (b -> (e, d))
    let expected: Vec<String> = strs(&["a", "c", "f", "b", "e", "d"]);
    t.check(
        1,
        result == expected,
        &format!("Expected preorder: {:?}, Got: {:?}", expected, result),
    );

    // Inverting twice should restore the original shape.
    invert_tree(&mut a);
    let result2: Vec<String> = to_preorder(&a);
    let original_expected: Vec<String> = strs(&["a", "b", "d", "e", "c", "f"]);
    t.check(
        2,
        result2 == original_expected,
        &format!(
            "Double inversion restores original | Expected: {:?}, Got: {:?}",
            original_expected, result2
        ),
    );

    // Single node and empty tree.
    let mut single = leaf("x".to_string());
    invert_tree(&mut single);
    let single_ok = match &single {
        Some(n) => n.left.is_none() && n.right.is_none() && n.val == "x",
        None => false,
    };
    t.check(3, single_ok, "Single node unchanged");

    let mut result4: Option<Box<Node<String>>> = None;
    invert_tree(&mut result4);
    t.check(
        4,
        result4.is_none(),
        &format!("Empty tree | Expected: None, Got: {}", if result4.is_none() { "None" } else { "Some" }),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
