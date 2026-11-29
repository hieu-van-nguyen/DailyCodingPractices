// This problem was asked by Yahoo.
//
// Recall that a full binary tree is one in which each node is either a leaf
// node, or has two children. Given a binary tree, convert it to a full one
// by removing nodes with only one child.
//
// For example, given the following tree:
//
//          0
//       /     \
//     1         2
//   /            \
// 3                 4
//   \             /   \
//     5          6     7
//
// You should convert it to:
//
//      0
//   /     \
// 5         4
//         /   \
//        6     7

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

impl Node {
    pub fn leaf(val: i32) -> Option<Box<Node>> {
        Some(Box::new(Node { val, left: None, right: None }))
    }

    pub fn new(val: i32, left: Option<Box<Node>>, right: Option<Box<Node>>) -> Option<Box<Node>> {
        Some(Box::new(Node { val, left, right }))
    }
}

/// Post-order. A node with two children stays, with both subtrees converted. A node with exactly one child is
/// removed: it is replaced by its converted child subtree (which may itself have been replaced). A leaf stays as
/// it is. The tree is edited in place by re-linking (ownership of the tree is taken and the converted root is
/// returned), and the root of the converted tree is a different node when the original root had a single child
/// (a chain of single children collapses to the leaf at its end). An empty tree stays empty.
///
/// Time Complexity: O(n)
/// Space Complexity: O(h) for the recursion
pub fn make_full(root: Option<Box<Node>>) -> Option<Box<Node>> {
    match root {
        None => None,
        Some(mut n) => {
            if n.left.is_some() && n.right.is_some() {
                let l = n.left.take();
                let r = n.right.take();
                n.left = make_full(l);
                n.right = make_full(r);
                Some(n)
            } else if n.left.is_some() {
                let l = n.left.take();
                make_full(l)
            } else if n.right.is_some() {
                let r = n.right.take();
                make_full(r)
            } else {
                Some(n)
            }
        }
    }
}

pub fn is_full(root: &Option<Box<Node>>) -> bool {
    match root {
        None => true,
        Some(n) => {
            if n.left.is_none() != n.right.is_none() {
                return false;
            }
            is_full(&n.left) && is_full(&n.right)
        }
    }
}

pub fn to_tuple(node: &Option<Box<Node>>) -> String {
    match node {
        None => "None".to_string(),
        Some(n) => format!("({}, {}, {})", n.val, to_tuple(&n.left), to_tuple(&n.right)),
    }
}

/// Independent oracle input: values of nodes with 0 or 2 children, in preorder, from the ORIGINAL tree.
pub fn preorder_of_kept_nodes(node: &Option<Box<Node>>) -> Vec<i32> {
    let mut result: Vec<i32> = Vec::new();
    collect_kept(node, &mut result);
    result
}

fn collect_kept(node: &Option<Box<Node>>, out: &mut Vec<i32>) {
    if let Some(n) = node {
        if n.left.is_none() == n.right.is_none() {
            out.push(n.val);
        }
        collect_kept(&n.left, out);
        collect_kept(&n.right, out);
    }
}

pub fn preorder(node: &Option<Box<Node>>) -> Vec<i32> {
    let mut result: Vec<i32> = Vec::new();
    collect_preorder(node, &mut result);
    result
}

fn collect_preorder(node: &Option<Box<Node>>, out: &mut Vec<i32>) {
    if let Some(n) = node {
        out.push(n.val);
        collect_preorder(&n.left, out);
        collect_preorder(&n.right, out);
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

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / ((1u64 << 53) as f64)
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

fn random_tree(rng: &mut Rng, depth: i32, next_label: &mut i32) -> Option<Box<Node>> {
    if depth == 0 || rng.next_f64() < 0.25 {
        return None;
    }
    let label = *next_label;
    *next_label += 1;
    let left = random_tree(rng, depth - 1, next_label);
    let right = random_tree(rng, depth - 1, next_label);
    Node::new(label, left, right)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let tree = Node::new(
        0,
        Node::new(1, Node::new(3, None, Node::leaf(5)), None),
        Node::new(2, None, Node::new(4, Node::leaf(6), Node::leaf(7))),
    );
    let mut result = to_tuple(&make_full(tree));
    let mut expected = "(0, (5, None, None), (4, (6, None, None), (7, None, None)))".to_string();
    t.check(1, result == expected, &format!("prompt example | Expected: {}, Got: {}", expected, result));

    t.check(2, make_full(None).is_none(), "empty tree");
    t.check(3, to_tuple(&make_full(Node::leaf(1))) == "(1, None, None)", "single node stays");

    result = to_tuple(&make_full(Node::new(1, Node::new(2, None, Node::leaf(3)), None)));
    t.check(
        4,
        result == "(3, None, None)",
        &format!("a chain of single children collapses to its leaf, so the root changes | Got: {}", result),
    );

    let full = Node::new(1, Node::new(2, Node::leaf(4), Node::leaf(5)), Node::leaf(3));
    let snapshot = to_tuple(&full);
    t.check(5, to_tuple(&make_full(full)) == snapshot, "a tree that is already full is unchanged");

    // A one-child node in the middle of a deeper tree: 1 -> (2 -> 3 only-right) and 4.
    let tree = Node::new(
        1,
        Node::new(2, None, Node::new(3, Node::leaf(5), Node::leaf(6))),
        Node::leaf(4),
    );
    result = to_tuple(&make_full(tree));
    expected = "(1, (3, (5, None, None), (6, None, None)), (4, None, None))".to_string();
    t.check(
        6,
        result == expected,
        &format!("a single-child node deep inside is spliced out | Got: {}", result),
    );

    let mut rng = Rng::new(73);
    let mut next_label: i32 = 0;
    let mut bad: i32 = 0;
    for _round in 0..400 {
        let original = random_tree(&mut rng, 6, &mut next_label);
        let expected_values = preorder_of_kept_nodes(&original);
        let converted = make_full(original);
        if !is_full(&converted) || preorder(&converted) != expected_values {
            bad += 1;
        }
    }
    t.check(
        7,
        bad == 0,
        &format!(
            "400 seeded random trees: the result is full and holds exactly the 0- and 2-child nodes in their original preorder | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
