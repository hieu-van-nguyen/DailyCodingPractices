// This problem was asked by Yelp.
//
// The horizontal distance of a binary tree node describes how far left or
// right the node will be when the tree is printed out.
//
// More rigorously, we can define it as follows:
//
// - The horizontal distance of the root is 0.
// - The horizontal distance of a left child is hd(parent) - 1.
// - The horizontal distance of a right child is hd(parent) + 1.
//
// For example, for the following tree, hd(1) = -2, and hd(6) = 0.
//
//              5
//           /     \
//         3         7
//       /  \      /   \
//     1     4    6     9
//    /                /
//   0                8
//
// The bottom view of a tree, then, consists of the lowest node at each
// horizontal distance. If there are two nodes at the same depth and
// horizontal distance, either is acceptable.
//
// For this tree, for example, the bottom view could be [0, 1, 3, 6, 8, 9].
//
// Given the root to a binary tree, return its bottom view.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, BTreeSet, VecDeque};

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

/// Breadth-first traversal, tracking each node's horizontal distance. Levels are visited from the top down,
/// so simply overwriting the entry for a distance with every newer node leaves the deepest node there. When
/// two nodes tie on depth and distance, the one later in left-to-right order wins (in the prompt's tree that
/// is 6, not 4, matching the prompt's sample output; either is acceptable). The result lists the values from
/// the leftmost distance to the rightmost.
///
/// Time Complexity: O(n + w log w) for w distinct distances (the sorted map)
/// Space Complexity: O(n)
pub fn bottom_view(root: &Option<Box<Node>>) -> Vec<i32> {
    let mut lowest: BTreeMap<i32, i32> = BTreeMap::new();
    let mut queue: VecDeque<(&Node, i32)> = VecDeque::new();
    if let Some(r) = root {
        queue.push_back((&**r, 0));
    }
    while let Some((node, distance)) = queue.pop_front() {
        lowest.insert(distance, node.val);
        if let Some(l) = &node.left {
            queue.push_back((&**l, distance - 1));
        }
        if let Some(r) = &node.right {
            queue.push_back((&**r, distance + 1));
        }
    }
    let mut result: Vec<i32> = Vec::new();
    for (_, v) in lowest.iter() {
        result.push(*v);
    }
    result
}

fn walk(node: &Option<Box<Node>>, distance: i32, depth: i32, by_distance: &mut BTreeMap<i32, Vec<(i32, i32)>>) {
    if let Some(n) = node {
        by_distance.entry(distance).or_insert_with(Vec::new).push((depth, n.val));
        walk(&n.left, distance - 1, depth + 1, by_distance);
        walk(&n.right, distance + 1, depth + 1, by_distance);
    }
}

/// Independent oracle: for every horizontal distance, ALL values at the maximum depth (a DFS records
/// (distance, depth, value) for every node). Returns the list of those sets ordered by distance.
pub fn acceptable_bottom_views(root: &Option<Box<Node>>) -> Vec<BTreeSet<i32>> {
    let mut by_distance: BTreeMap<i32, Vec<(i32, i32)>> = BTreeMap::new();
    walk(root, 0, 0, &mut by_distance);
    let mut views: Vec<BTreeSet<i32>> = Vec::new();
    for (_, entries) in by_distance.iter() {
        let mut deepest: i32 = i32::MIN;
        for e in entries.iter() {
            deepest = deepest.max(e.0);
        }
        let mut values: BTreeSet<i32> = BTreeSet::new();
        for e in entries.iter() {
            if e.0 == deepest {
                values.insert(e.1);
            }
        }
        views.push(values);
    }
    views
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
    if depth == 0 || rng.next_f64() < 0.3 {
        return None;
    }
    let label = *next_label;
    *next_label += 1;
    let left = random_tree(rng, depth - 1, next_label);
    let right = random_tree(rng, depth - 1, next_label);
    Node::new(label, left, right)
}

fn set_of(items: &[i32]) -> BTreeSet<i32> {
    let mut s: BTreeSet<i32> = BTreeSet::new();
    for x in items.iter() {
        s.insert(*x);
    }
    s
}

fn main() {
    let mut t = Tester { failures: 0 };

    let tree = Node::new(
        5,
        Node::new(3, Node::new(1, Node::leaf(0), None), Node::leaf(4)),
        Node::new(7, Node::leaf(6), Node::new(9, Node::leaf(8), None)),
    );
    let result = bottom_view(&tree);
    t.check(
        1,
        result == vec![0, 1, 3, 6, 8, 9],
        &format!("prompt example | Expected: [0, 1, 3, 6, 8, 9], Got: {:?}", result),
    );

    let acceptable = acceptable_bottom_views(&tree);
    let expected_sets: Vec<BTreeSet<i32>> = vec![
        set_of(&[0]),
        set_of(&[1]),
        set_of(&[3]),
        set_of(&[4, 6]),
        set_of(&[8]),
        set_of(&[9]),
    ];
    let ok = acceptable == expected_sets;
    t.check(2, ok, &format!("the tie at distance 0 is between 4 and 6 (oracle) | Got: {:?}", acceptable));

    let empty: Option<Box<Node>> = None;
    t.check(3, bottom_view(&empty).is_empty(), "empty tree");
    t.check(4, bottom_view(&Node::leaf(1)) == vec![1], "single node");

    let left_chain = Node::new(1, Node::new(2, Node::leaf(3), None), None);
    let lc = bottom_view(&left_chain);
    t.check(
        5,
        lc == vec![3, 2, 1],
        &format!("left chain is one node per distance | Got: {:?}", lc),
    );

    // 1 has children 2 and 3; 2's right child 4 and 3's left child 5 land on distance 0 with the root,
    // all at different depths: 4 and 5 (depth 2) hide the root and each other's tie.
    let crossing = Node::new(
        1,
        Node::new(2, None, Node::leaf(4)),
        Node::new(3, Node::leaf(5), None),
    );
    let result = bottom_view(&crossing);
    t.check(
        6,
        result == vec![2, 5, 3],
        &format!(
            "deeper nodes hide shallower ones at the same distance; later of a tie wins | Got: {:?}",
            result
        ),
    );

    let mut rng = Rng::new(38);
    let mut next_label: i32 = 0;
    let mut bad: i32 = 0;
    for _round in 0..300 {
        let root = random_tree(&mut rng, 5, &mut next_label);
        let view = bottom_view(&root);
        let expected_sets = acceptable_bottom_views(&root);
        let mut good = view.len() == expected_sets.len();
        let mut i: usize = 0;
        while good && i < view.len() {
            good = expected_sets[i].contains(&view[i]);
            i += 1;
        }
        if !good {
            bad += 1;
        }
    }
    t.check(
        7,
        bad == 0,
        &format!("300 seeded random trees: every distance holds a deepest node | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
