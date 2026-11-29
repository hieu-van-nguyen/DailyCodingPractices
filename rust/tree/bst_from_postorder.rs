// This problem was asked by Google.
//
// Given the sequence of keys visited by a postorder traversal of a binary
// search tree, reconstruct the tree.
//
// For example, given the sequence 2, 4, 3, 8, 7, 5, you should construct
// the following tree:
//
//     5
//    / \
//   3   7
//  / \   \
// 2   4   8

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

impl Node {
    pub fn new(val: i32) -> Node {
        Node { val, left: None, right: None }
    }
}

/// Postorder is left, right, root, so the LAST key is the root. Read the sequence backwards (root, then right
/// subtree, then left subtree) and keep an open interval (low, high) that the next key must fall in: a key
/// outside it belongs to some ancestor's other side, so the current subtree ends there. Going right first is
/// essential, because reversed postorder visits the right subtree before the left one.
///
/// Keys are assumed distinct. If the sequence is not the postorder of any BST (a key out of range is left
/// over, or a key repeats), Err is returned. An empty sequence returns Ok(None).
///
/// Time Complexity: O(n)
/// Space Complexity: O(h) recursion, h up to n for a skewed tree
pub fn build_bst_from_postorder(postorder: &[i32]) -> Result<Option<Box<Node>>, String> {
    // index is the number of keys not yet consumed (the next key is postorder[index - 1]).
    let mut index: usize = postorder.len();
    let root = build(postorder, &mut index, i64::MIN, i64::MAX);
    if index != 0 {
        return Err("sequence is not the postorder traversal of a BST".to_string());
    }
    Ok(root)
}

// low and high are exclusive bounds; i64::MIN / i64::MAX stand in for -infinity / +infinity.
fn build(postorder: &[i32], index: &mut usize, low: i64, high: i64) -> Option<Box<Node>> {
    if *index == 0 {
        return None;
    }
    let key = postorder[*index - 1] as i64;
    if !(low < key && key < high) {
        return None;
    }
    let mut node = Node::new(key as i32);
    *index -= 1;
    node.right = build(postorder, index, key, high);
    node.left = build(postorder, index, low, key);
    Some(Box::new(node))
}

pub fn postorder_of(node: &Option<Box<Node>>) -> Vec<i32> {
    let mut result: Vec<i32> = Vec::new();
    collect_postorder(node, &mut result);
    result
}

fn collect_postorder(node: &Option<Box<Node>>, out: &mut Vec<i32>) {
    if let Some(n) = node {
        collect_postorder(&n.left, out);
        collect_postorder(&n.right, out);
        out.push(n.val);
    }
}

/// Structure as (val, left, right) tuples, None for an empty child (rendered as a string).
pub fn to_tuple(node: &Option<Box<Node>>) -> String {
    match node {
        None => "None".to_string(),
        Some(n) => format!("({}, {}, {})", n.val, to_tuple(&n.left), to_tuple(&n.right)),
    }
}

/// Plain recursive BST insertion (duplicates go right); takes and returns the root by value.
pub fn insert(root: Option<Box<Node>>, val: i32) -> Option<Box<Node>> {
    match root {
        None => Some(Box::new(Node::new(val))),
        Some(mut n) => {
            if val < n.val {
                let l = n.left.take();
                n.left = insert(l, val);
            } else {
                let r = n.right.take();
                n.right = insert(r, val);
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

fn shuffle(items: &mut Vec<i32>, rng: &mut Rng) {
    let mut i: usize = items.len();
    while i > 1 {
        let j = rng.next_int(i);
        items.swap(i - 1, j);
        i -= 1;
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

fn throws_illegal_argument(bad: &[i32]) -> bool {
    build_bst_from_postorder(bad).is_err()
}

// Builds a tree and renders it; panics only if the (valid) input is rejected.
fn tuple_of(seq: &[i32]) -> String {
    match build_bst_from_postorder(seq) {
        Ok(tree) => to_tuple(&tree),
        Err(e) => format!("Err({})", e),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result = tuple_of(&[2, 4, 3, 8, 7, 5]);
    let mut expected = "(5, (3, (2, None, None), (4, None, None)), (7, None, (8, None, None)))".to_string();
    t.check(1, result == expected, &format!("prompt example | Expected: {}, Got: {}", expected, result));

    let empty_built = build_bst_from_postorder(&[]);
    let empty_ok = match empty_built {
        Ok(None) => true,
        _ => false,
    };
    t.check(2, empty_ok, "empty sequence -> None");

    result = tuple_of(&[7]);
    t.check(3, result == "(7, None, None)", &format!("single key | Got: {}", result));

    result = tuple_of(&[1, 2, 3]);
    expected = "(3, (2, (1, None, None), None), None)".to_string();
    t.check(4, result == expected, &format!("left-skewed chain | Got: {}", result));

    result = tuple_of(&[3, 2, 1]);
    expected = "(1, None, (2, None, (3, None, None)))".to_string();
    t.check(5, result == expected, &format!("right-skewed chain | Got: {}", result));

    // Round trip against independently built trees: insert a random permutation, take its postorder, rebuild,
    // and compare structure.
    let mut rng = Rng::new(11);
    let mut mismatches: Vec<String> = Vec::new();
    for _round in 0..300 {
        let mut pool: Vec<i32> = Vec::new();
        for i in 0..100 {
            pool.push(i);
        }
        shuffle(&mut pool, &mut rng);
        let count = 1 + rng.next_int(12);
        let keys: Vec<i32> = pool[0..count].to_vec();
        let mut original: Option<Box<Node>> = None;
        for key in keys.iter() {
            original = insert(original, *key);
        }
        let post: Vec<i32> = postorder_of(&original);
        let rebuilt = build_bst_from_postorder(&post);
        let same = match &rebuilt {
            Ok(tree) => to_tuple(tree) == to_tuple(&original),
            Err(_) => false,
        };
        if !same {
            mismatches.push(format!("{:?}", keys));
        }
    }
    let shown: Vec<String> = mismatches.iter().take(2).cloned().collect();
    t.check(
        6,
        mismatches.is_empty(),
        &format!(
            "300 seeded random BSTs round-trip with identical structure | Mismatches: {:?}",
            shown
        ),
    );

    let bads: Vec<Vec<i32>> = vec![vec![3, 1, 2], vec![1, 1]];
    let names: Vec<&str> = vec!["not a BST postorder", "duplicate key"];
    for i in 0..bads.len() {
        t.check(
            7 + i as u32,
            throws_illegal_argument(&bads[i]),
            &format!("{} {:?} raises IllegalArgumentException", names[i], bads[i]),
        );
    }

    let sequence: Vec<i32> = vec![2, 4, 3, 8, 7, 5];
    let ok = match build_bst_from_postorder(&sequence) {
        Ok(tree) => postorder_of(&tree) == vec![2, 4, 3, 8, 7, 5],
        Err(_) => false,
    };
    t.check(9, ok, "the rebuilt tree's postorder is the input");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
