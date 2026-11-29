// This problem was asked by Microsoft.
//
// Print the nodes in a binary tree level-wise. For example, the following
// should print 1, 2, 3, 4, 5.
//
//   1
//  / \
// 2   3
//    / \
//   4   5
#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::VecDeque;
use std::fmt::Display;
use std::io::Write;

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

/// Breadth-first traversal that processes one whole level per loop iteration, returning a list of levels
/// (each a list of values, left to right). An empty tree gives an empty list.
///
/// Time Complexity: O(n)
/// Space Complexity: O(w), where w is the maximum width of the tree
pub fn level_order<T: Clone>(root: &Option<Box<Node<T>>>) -> Vec<Vec<T>> {
    let mut levels: Vec<Vec<T>> = Vec::new();
    let mut queue: VecDeque<&Node<T>> = VecDeque::new();
    match root {
        None => return levels,
        Some(r) => queue.push_back(&**r),
    }

    while !queue.is_empty() {
        let mut level: Vec<T> = Vec::new();
        let mut remaining: usize = queue.len();
        while remaining > 0 {
            let current: &Node<T> = queue.pop_front().unwrap();
            level.push(current.val.clone());
            if let Some(l) = &current.left {
                queue.push_back(&**l);
            }
            if let Some(r) = &current.right {
                queue.push_back(&**r);
            }
            remaining -= 1;
        }
        levels.push(level);
    }
    levels
}

/// Writes the values level by level on one line, separated by ", " (e.g. "1, 2, 3, 4, 5\n"), to any writer.
pub fn print_level_order_to<T: Clone + Display, W: Write>(
    root: &Option<Box<Node<T>>>,
    out: &mut W,
) -> std::io::Result<()> {
    let mut parts: Vec<String> = Vec::new();
    for level in level_order(root).iter() {
        for value in level.iter() {
            parts.push(format!("{}", value));
        }
    }
    let flat: String = parts.join(", ");
    out.write_all(format!("{}\n", flat).as_bytes())
}

/// Prints the values level by level on one line, separated by ", " (e.g. "1, 2, 3, 4, 5") to stdout.
pub fn print_level_order<T: Clone + Display>(root: &Option<Box<Node<T>>>) {
    let stdout = std::io::stdout();
    let mut handle = stdout.lock();
    let _ = print_level_order_to(root, &mut handle);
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

    //   1
    //  / \
    // 2   3
    //    / \
    //   4   5
    let tree = node(1, leaf(2), node(3, leaf(4), leaf(5)));

    let result1: Vec<Vec<i32>> = level_order(&tree);
    t.check(
        1,
        result1 == vec![vec![1], vec![2, 3], vec![4, 5]],
        &format!("Levels | Expected: [[1], [2, 3], [4, 5]], Got: {:?}", result1),
    );

    let mut flat: Vec<i32> = Vec::new();
    for level in result1.iter() {
        for value in level.iter() {
            flat.push(*value);
        }
    }
    t.check(
        2,
        flat == vec![1, 2, 3, 4, 5],
        &format!("Flattened order | Expected: [1, 2, 3, 4, 5], Got: {:?}", flat),
    );

    let empty: Option<Box<Node<i32>>> = None;
    let result3: Vec<Vec<i32>> = level_order(&empty);
    t.check(
        3,
        result3.is_empty(),
        &format!("Empty tree | Expected: [], Got: {:?}", result3),
    );

    // The Java test swapped System.out for a buffer; here the writer-based variant captures the output.
    let mut buffer: Vec<u8> = Vec::new();
    print_level_order_to(&tree, &mut buffer).unwrap();
    let printed: String = String::from_utf8(buffer).unwrap();
    t.check(
        4,
        printed == "1, 2, 3, 4, 5\n",
        &format!(
            "Printed output | Expected: '1, 2, 3, 4, 5\\n', Got: '{}'",
            printed.replace("\n", "\\n")
        ),
    );

    let result5: Vec<Vec<i32>> = level_order(&leaf(9));
    t.check(
        5,
        result5 == vec![vec![9]],
        &format!("Single node | Expected: [[9]], Got: {:?}", result5),
    );

    let chain = node(1, node(2, leaf(3), None), None);
    let result6: Vec<Vec<i32>> = level_order(&chain);
    t.check(
        6,
        result6 == vec![vec![1], vec![2], vec![3]],
        &format!("Left-skewed chain | Expected: [[1], [2], [3]], Got: {:?}", result6),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
