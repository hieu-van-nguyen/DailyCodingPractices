// This problem was asked by Etsy.
//
// Given a sorted array, convert it into a height-balanced binary search tree.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// A binary tree node.
pub struct TreeNode {
    pub val: i32,
    pub left: Option<Box<TreeNode>>,
    pub right: Option<Box<TreeNode>>,
}

impl TreeNode {
    pub fn new(val: i32) -> TreeNode {
        TreeNode { val, left: None, right: None }
    }

    pub fn with_children(val: i32, left: Option<Box<TreeNode>>, right: Option<Box<TreeNode>>) -> TreeNode {
        TreeNode { val, left, right }
    }
}

/// Make the middle element the root: everything before it is not larger and goes into the left subtree,
/// everything after it is not smaller and goes into the right subtree, and the two halves differ in size by at
/// most one. Doing the same recursively keeps every node's two subtrees within one level of each other, so the
/// tree is height-balanced (and, in fact, as short as a tree of that size can be: the bit length of n levels,
/// i.e. 32 - n.leading_zeros()). For an even count, the lower of the two middle elements is the root.
///
/// The recursion works on index ranges, so no sub-arrays are copied, and its depth is only about log2(n).
/// Returns `Err` if the slice is not sorted (non-decreasing; equal values are allowed). An empty slice gives
/// None. The input is not modified.
///
/// Time Complexity: O(n)
/// Space Complexity: O(log n) of recursion, plus the O(n) tree
pub fn sorted_array_to_bst(values: &[i32]) -> Result<Option<Box<TreeNode>>, String> {
    let mut i: usize = 0;
    while i + 1 < values.len() {
        if values[i] > values[i + 1] {
            return Err("input must be sorted".to_string());
        }
        i += 1;
    }
    Ok(build(values, 0, values.len() as i64 - 1))
}

fn build(values: &[i32], low: i64, high: i64) -> Option<Box<TreeNode>> {
    if low > high {
        return None;
    }
    let mid: i64 = (low + high) >> 1;
    let left = build(values, low, mid - 1);
    let right = build(values, mid + 1, high);
    Some(Box::new(TreeNode::with_children(values[mid as usize], left, right)))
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

fn in_order_walk(node: &Option<Box<TreeNode>>, out: &mut Vec<i32>) {
    if let Some(n) = node {
        in_order_walk(&n.left, out);
        out.push(n.val);
        in_order_walk(&n.right, out);
    }
}

fn in_order(node: &Option<Box<TreeNode>>) -> Vec<i32> {
    let mut out: Vec<i32> = Vec::new();
    in_order_walk(node, &mut out);
    out
}

fn height(node: &Option<Box<TreeNode>>) -> i32 {
    match node {
        None => 0,
        Some(n) => 1 + std::cmp::max(height(&n.left), height(&n.right)),
    }
}

fn is_balanced(node: &Option<Box<TreeNode>>) -> bool {
    match node {
        None => true,
        Some(n) => {
            (height(&n.left) - height(&n.right)).abs() <= 1 && is_balanced(&n.left) && is_balanced(&n.right)
        }
    }
}

fn is_bst_range(node: &Option<Box<TreeNode>>, low: i64, high: i64) -> bool {
    match node {
        None => true,
        Some(n) => {
            let v = n.val as i64;
            low <= v && v <= high && is_bst_range(&n.left, low, v) && is_bst_range(&n.right, v, high)
        }
    }
}

fn is_bst(node: &Option<Box<TreeNode>>) -> bool {
    is_bst_range(node, i64::MIN, i64::MAX)
}

fn shape(node: &Option<Box<TreeNode>>) -> String {
    match node {
        None => "None".to_string(),
        Some(n) => format!("({}, {}, {})", n.val, shape(&n.left), shape(&n.right)),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    t.check(1, sorted_array_to_bst(&[]).unwrap().is_none(), "empty array gives no tree");
    t.check(
        2,
        shape(&sorted_array_to_bst(&[7]).unwrap()) == "(7, None, None)",
        "one element",
    );

    let mut result = shape(&sorted_array_to_bst(&[1, 2, 3]).unwrap());
    t.check(
        3,
        result == "(2, (1, None, None), (3, None, None))",
        &format!("three elements: the middle is the root | Got: {}", result),
    );

    result = shape(&sorted_array_to_bst(&[1, 2, 3, 4]).unwrap());
    t.check(
        4,
        result == "(2, (1, None, None), (3, None, (4, None, None)))",
        &format!("four elements: the lower middle is the root | Got: {}", result),
    );

    result = shape(&sorted_array_to_bst(&[1, 2, 3, 4, 5, 6, 7]).unwrap());
    let expected = "(4, (2, (1, None, None), (3, None, None)), (6, (5, None, None), (7, None, None)))";
    t.check(5, result == expected, &format!("seven elements make a perfect tree | Got: {}", result));

    let mut bad: Vec<usize> = Vec::new();
    for n in 0..200usize {
        let mut values: Vec<i32> = Vec::new();
        for i in 0..n {
            values.push(i as i32);
        }
        let root = sorted_array_to_bst(&values).unwrap();
        let bit_length: i32 = (32 - (n as u32).leading_zeros()) as i32;
        if !(in_order(&root) == values && is_bst(&root) && is_balanced(&root) && height(&root) == bit_length) {
            bad.push(n);
        }
    }
    let shown = std::cmp::min(5, bad.len());
    t.check(
        6,
        bad.is_empty(),
        &format!(
            "sizes 0-199: in-order equals the input, valid BST, height-balanced, and the minimum possible height | Bad: {:?}",
            &bad[..shown]
        ),
    );

    let dupes: Vec<i32> = vec![1, 1, 2, 2, 2, 3, 3];
    let mut root = sorted_array_to_bst(&dupes).unwrap();
    t.check(
        7,
        in_order(&root) == dupes && is_bst(&root) && is_balanced(&root),
        "duplicates are kept and the tree stays balanced",
    );

    root = sorted_array_to_bst(&[-9, -3, 0, 5, 9]).unwrap();
    t.check(
        8,
        shape(&root) == "(0, (-9, None, (-3, None, None)), (5, None, (9, None, None)))" && is_balanced(&root),
        &format!("negative numbers | Got: {}", shape(&root)),
    );

    let mut errors: Vec<String> = Vec::new();
    let bad_inputs: Vec<Vec<i32>> = vec![vec![2, 1], vec![1, 3, 2], vec![5, 4, 3]];
    for bad_input in bad_inputs.iter() {
        if sorted_array_to_bst(bad_input).is_ok() {
            errors.push(format!("{:?}", bad_input));
        }
    }
    t.check(
        9,
        errors.is_empty(),
        &format!("unsorted input is rejected with an error | Accepted: {:?}", errors),
    );

    let mut big: Vec<i32> = Vec::new();
    for i in 0..100_000 {
        big.push(i);
    }
    root = sorted_array_to_bst(&big).unwrap();
    t.check(
        10,
        height(&root) == 17 && in_order(&root) == big,
        "100000 elements: height 17 = ceil(log2(100001))",
    );

    let original: Vec<i32> = vec![1, 2, 3, 4];
    let _ = sorted_array_to_bst(&original);
    t.check(11, original == vec![1, 2, 3, 4], "the input is not modified");

    let extremes: Vec<i32> = vec![i32::MIN, -1, 0, i32::MAX];
    root = sorted_array_to_bst(&extremes).unwrap();
    t.check(
        12,
        in_order(&root) == extremes && is_bst(&root) && is_balanced(&root),
        "extreme int values (no overflow in comparisons or the midpoint)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
