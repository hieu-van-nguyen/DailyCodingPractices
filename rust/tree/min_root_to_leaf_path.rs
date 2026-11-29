// This question was asked by Apple.
//
// Given a binary tree, find a minimum path sum from root to a leaf.
//
// For example, the minimum path in this tree is [10, 5, 1, -1], which has
// sum 15.
//
//   10
//  /  \
// 5    5
//  \     \
//    2    1
//        /
//      -1

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

/// The (sum, path) answer; `sum` is `None` and `path` empty for an empty tree.
#[derive(Debug, Clone, PartialEq)]
pub struct PathResult {
    pub sum: Option<i64>,
    pub path: Vec<i32>,
}

/// Builds a boxed node with the given children.
fn node(val: i32, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Option<Box<Node>> {
    Some(Box::new(Node { val: val, left: left, right: right }))
}

/// Builds a boxed leaf node.
fn leaf(val: i32) -> Option<Box<Node>> {
    node(val, None, None)
}

/// A leaf is a node with no children (an internal node with one child is not a leaf, so a path can't stop
/// there). Recursively, the best path from a node is its value followed by the cheaper of its children's best
/// paths (the left child wins a tie); a leaf's best path is just itself. Returns (sum, path), or (None, [])
/// for an empty tree. Sums are i64 added with `checked_add` (overflow returns `Err`).
///
/// Time Complexity: O(n)
/// Space Complexity: O(h) recursion depth
pub fn min_root_to_leaf_path(root: &Option<Box<Node>>) -> Result<PathResult, String> {
    match root {
        None => Ok(PathResult { sum: None, path: Vec::new() }),
        Some(r) => {
            let (sum, path) = best(&**r)?;
            Ok(PathResult { sum: Some(sum), path: path })
        }
    }
}

fn best(n: &Node) -> Result<(i64, Vec<i32>), String> {
    if n.left.is_none() && n.right.is_none() {
        return Ok((n.val as i64, vec![n.val]));
    }
    let mut chosen: Option<(i64, Vec<i32>)> = None;
    let children: [&Option<Box<Node>>; 2] = [&n.left, &n.right];
    for child in children.iter() {
        if let Some(c) = child {
            let option: (i64, Vec<i32>) = best(&**c)?;
            let take: bool = match &chosen {
                None => true,
                Some(ch) => option.0 < ch.0,
            };
            if take {
                chosen = Some(option);
            }
        }
    }
    let (chosen_sum, chosen_path) = chosen.unwrap();
    let mut path: Vec<i32> = Vec::new();
    path.push(n.val);
    for v in chosen_path.iter() {
        path.push(*v);
    }
    let total: i64 = match (n.val as i64).checked_add(chosen_sum) {
        Some(v) => v,
        None => return Err("arithmetic overflow".to_string()),
    };
    Ok((total, path))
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

fn show(r: &PathResult) -> String {
    let sum_text: String = match r.sum {
        None => "None".to_string(),
        Some(s) => s.to_string(),
    };
    format!("({}, {:?})", sum_text, r.path)
}

fn main() {
    let mut t = Tester { failures: 0 };

    //   10
    //  /  \
    // 5    5
    //  \     \
    //   2     1
    //        /
    //      -1
    let tree = node(10, node(5, None, leaf(2)), node(5, None, node(1, leaf(-1), None)));
    let mut result = min_root_to_leaf_path(&tree).unwrap();
    t.check(
        1,
        result == PathResult { sum: Some(15), path: vec![10, 5, 1, -1] },
        &format!("prompt example | Expected: (15, [10, 5, 1, -1]), Got: {}", show(&result)),
    );

    result = min_root_to_leaf_path(&leaf(4)).unwrap();
    t.check(
        2,
        result == PathResult { sum: Some(4), path: vec![4] },
        &format!("single node | Expected: (4, [4]), Got: {}", show(&result)),
    );

    result = min_root_to_leaf_path(&None).unwrap();
    t.check(
        3,
        result == PathResult { sum: None, path: Vec::new() },
        &format!("empty tree | Expected: (None, []), Got: {}", show(&result)),
    );

    // The root has only a left child, so the path must continue down to a leaf: stopping at the root (sum 1,
    // which looks cheaper than 1+9) is not allowed because the root is not a leaf.
    let one_child = node(1, leaf(9), None);
    result = min_root_to_leaf_path(&one_child).unwrap();
    t.check(
        4,
        result == PathResult { sum: Some(10), path: vec![1, 9] },
        &format!("node with one child is not a leaf | Expected: (10, [1, 9]), Got: {}", show(&result)),
    );

    // Negative values make a longer path cheaper than a shorter one.
    let negative = node(0, leaf(1), node(5, leaf(-10), None));
    result = min_root_to_leaf_path(&negative).unwrap();
    t.check(
        5,
        result == PathResult { sum: Some(-5), path: vec![0, 5, -10] },
        &format!("longer path with negatives wins | Expected: (-5, [0, 5, -10]), Got: {}", show(&result)),
    );

    let skewed = node(3, node(2, leaf(1), None), None);
    result = min_root_to_leaf_path(&skewed).unwrap();
    t.check(
        6,
        result == PathResult { sum: Some(6), path: vec![3, 2, 1] },
        &format!("left-skewed chain | Expected: (6, [3, 2, 1]), Got: {}", show(&result)),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
