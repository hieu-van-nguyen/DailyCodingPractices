// This problem was asked by Google.
//
// Given pre-order and in-order traversals of a binary tree, write a
// function to reconstruct the tree.
//
// For example, given the following preorder traversal:
//
// [a, b, d, e, c, f, g]
//
// And the following inorder traversal:
//
// [d, b, e, a, f, c, g]
//
// You should return the following tree:
//
//     a
//    / \
//   b   c
//  / \ / \
// d  e f  g

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::fmt::Debug;
use std::hash::Hash;
use std::thread;

pub struct Node<T> {
    pub val: T,
    pub left: Option<Box<Node<T>>>,
    pub right: Option<Box<Node<T>>>,
}

impl<T> Node<T> {
    pub fn new(val: T) -> Node<T> {
        Node { val, left: None, right: None }
    }
}

/// The first element of `preorder` is always the current subtree's root. Its position in `inorder` splits that
/// traversal into the left subtree's in-order sequence (everything before it) and the right subtree's
/// (everything after it), and their sizes tell us exactly how to split the remaining `preorder` slice the same way.
/// A precomputed value -> index map turns each lookup into an O(1) operation instead of a linear scan.
///
/// Values must be distinct. A value of `preorder` missing from `inorder`, or a preorder that runs out before the
/// in-order ranges are exhausted, gives `Err` (Java's NoSuchElementException / Python's KeyError / StopIteration).
/// The recursion depth equals the tree height.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn build_tree<T: Clone + Eq + Hash + Debug>(
    preorder: &[T],
    inorder: &[T],
) -> Result<Option<Box<Node<T>>>, String> {
    let mut index_of: HashMap<T, usize> = HashMap::new();
    for i in 0..inorder.len() {
        index_of.insert(inorder[i].clone(), i);
    }
    let mut pos: usize = 0;
    build(preorder, &mut pos, &index_of, 0, inorder.len() as i64 - 1)
}

fn build<T: Clone + Eq + Hash + Debug>(
    preorder: &[T],
    pos: &mut usize,
    index_of: &HashMap<T, usize>,
    in_start: i64,
    in_end: i64,
) -> Result<Option<Box<Node<T>>>, String> {
    if in_start > in_end {
        return Ok(None);
    }

    if *pos >= preorder.len() {
        return Err("preorder is exhausted before the inorder ranges are".to_string());
    }
    let root_val: T = preorder[*pos].clone();
    *pos += 1;

    let mid: i64 = match index_of.get(&root_val) {
        Some(&m) => m as i64,
        None => {
            return Err(format!("value {:?} is not in the inorder traversal", root_val));
        }
    };
    let mut root = Node::new(root_val);
    root.left = build(preorder, pos, index_of, in_start, mid - 1)?;
    root.right = build(preorder, pos, index_of, mid + 1, in_end)?;

    Ok(Some(Box::new(root)))
}

pub fn to_preorder<T: Clone>(root: &Option<Box<Node<T>>>) -> Vec<T> {
    let mut out: Vec<T> = Vec::new();
    preorder_walk(root, &mut out);
    out
}

fn preorder_walk<T: Clone>(node: &Option<Box<Node<T>>>, out: &mut Vec<T>) {
    if let Some(n) = node {
        out.push(n.val.clone());
        preorder_walk(&n.left, out);
        preorder_walk(&n.right, out);
    }
}

pub fn to_inorder<T: Clone>(root: &Option<Box<Node<T>>>) -> Vec<T> {
    let mut out: Vec<T> = Vec::new();
    inorder_walk(root, &mut out);
    out
}

fn inorder_walk<T: Clone>(node: &Option<Box<Node<T>>>, out: &mut Vec<T>) {
    if let Some(n) = node {
        inorder_walk(&n.left, out);
        out.push(n.val.clone());
        inorder_walk(&n.right, out);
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

fn round_trips<T: Clone + Eq + Hash + Debug>(
    t: &mut Tester,
    number: u32,
    preorder: &[T],
    inorder: &[T],
) -> bool {
    match build_tree(preorder, inorder) {
        Err(e) => {
            t.check(number, false, &format!("preorder={:?}, inorder={:?} | Error: {}", preorder, inorder, e));
            false
        }
        Ok(tree) => {
            let result_pre: Vec<T> = to_preorder(&tree);
            let result_in: Vec<T> = to_inorder(&tree);
            let ok = result_pre.as_slice() == preorder && result_in.as_slice() == inorder;
            t.check(
                number,
                ok,
                &format!(
                    "preorder={:?}, inorder={:?} | Rebuilt preorder={:?}, inorder={:?}",
                    preorder, inorder, result_pre, result_in
                ),
            );
            ok
        }
    }
}

/// Follows a path of 'L' / 'R' steps from the root and returns the value there (None if the path leaves the tree).
fn val_at(root: &Option<Box<Node<String>>>, path: &str) -> Option<String> {
    let mut cur: &Option<Box<Node<String>>> = root;
    for c in path.chars() {
        match cur {
            None => return None,
            Some(n) => {
                cur = if c == 'L' { &n.left } else { &n.right };
            }
        }
    }
    match cur {
        None => None,
        Some(n) => Some(n.val.clone()),
    }
}

fn strs(items: &[&str]) -> Vec<String> {
    let mut v: Vec<String> = Vec::new();
    for s in items {
        v.push(s.to_string());
    }
    v
}

fn run() -> u32 {
    let mut t = Tester { failures: 0 };

    round_trips(
        &mut t,
        1,
        &strs(&["a", "b", "d", "e", "c", "f", "g"]),
        &strs(&["d", "b", "e", "a", "f", "c", "g"]),
    );
    round_trips(&mut t, 2, &[1], &[1]);
    let empty_pre: Vec<i32> = Vec::new();
    let empty_in: Vec<i32> = Vec::new();
    round_trips(&mut t, 3, &empty_pre, &empty_in);
    round_trips(&mut t, 4, &[1, 2, 3], &[2, 1, 3]); // balanced 3-node tree
    round_trips(&mut t, 5, &[1, 2, 3], &[3, 2, 1]); // entirely left-skewed

    // Extra: the prompt tree has the expected shape.
    let tree = build_tree(
        &strs(&["a", "b", "d", "e", "c", "f", "g"]),
        &strs(&["d", "b", "e", "a", "f", "c", "g"]),
    )
    .unwrap();
    let shape_ok = val_at(&tree, "") == Some("a".to_string())
        && val_at(&tree, "L") == Some("b".to_string())
        && val_at(&tree, "R") == Some("c".to_string())
        && val_at(&tree, "LL") == Some("d".to_string())
        && val_at(&tree, "LR") == Some("e".to_string())
        && val_at(&tree, "RL") == Some("f".to_string())
        && val_at(&tree, "RR") == Some("g".to_string());
    t.check(6, shape_ok, "prompt tree has the drawn shape");

    // Extra: inconsistent input is reported rather than silently accepted.
    let missing = build_tree(&[1, 2], &[1, 3]).is_err();
    let exhausted = build_tree(&[1], &[1, 2]).is_err();
    t.check(7, missing && exhausted, "value missing from inorder, or preorder too short -> Err");

    // Extra: a 100000-deep left-skewed tree (recursive, so the whole test body runs on a big-stack thread).
    let n: i32 = 100_000;
    let mut pre: Vec<i32> = Vec::new();
    let mut inn: Vec<i32> = Vec::new();
    for i in 0..n {
        pre.push(n - i);
        inn.push(i + 1);
    }
    let deep = build_tree(&pre, &inn).unwrap();
    let deep_ok = to_preorder(&deep) == pre && to_inorder(&deep) == inn;
    t.check(8, deep_ok, "100000-deep left-skewed tree rebuilds correctly");

    t.failures
}

fn main() {
    let handle = thread::Builder::new()
        .stack_size(512 * 1024 * 1024)
        .spawn(run)
        .unwrap();
    let failures = handle.join().unwrap();
    if failures > 0 {
        std::process::exit(1);
    }
}
