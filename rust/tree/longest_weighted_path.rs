// This problem was asked by Uber.
//
// Given a tree where each edge has a weight, compute the length of the
// longest path in the tree.
//
// For example, given the following tree:
//
//    a
//   /|\
//  b c d
//     / \
//    e   f
//   / \
//  g   h
//
// and the weights: a-b: 3, a-c: 5, a-d: 8, d-e: 2, d-f: 4, e-g: 1, e-h: 1,
// the longest path would be c -> a -> d -> f, with a length of 17.
//
// The path does not have to pass through the root, and each node can have
// any amount of children
//
// (Unlike `max_path_sum_two_nodes.rs`, this tree is n-ary and the weights
// sit on the edges, not the nodes.)
//
// (Rust note: nodes live in an arena `Tree`; a node is a `usize` id. `None`
// stands for the Java null/empty tree.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// A weighted edge to a child node.
struct Edge {
    child: usize,
    weight: i64,
}

/// An n-ary tree node; each child hangs off an edge with a weight.
struct Node {
    name: String,
    children: Vec<Edge>, // (child node, edge weight) pairs
}

/// Arena owning all nodes.
struct Tree {
    nodes: Vec<Node>,
}

impl Tree {
    fn new() -> Self {
        Tree { nodes: Vec::new() }
    }

    fn new_node(&mut self, name: &str) -> usize {
        self.nodes.push(Node { name: name.to_string(), children: Vec::new() });
        self.nodes.len() - 1
    }

    fn add(&mut self, parent: usize, child: usize, weight: i64) {
        self.nodes[parent].children.push(Edge { child: child, weight: weight });
    }
}

/// A (parent, child, weight) triple used by `build`.
struct EdgeSpec {
    parent: String,
    child: String,
    weight: i64,
}

fn overflow_err() -> String {
    "arithmetic overflow".to_string()
}

/// The longest path in a tree bends at exactly one "top" node, where it joins the two deepest branches hanging
/// below that node. So for each node, compute the longest downward path from it, and consider
/// (largest branch + second-largest branch) as a candidate for the global answer, where a branch's length is its
/// edge weight plus the child's own longest downward path. The best candidate over all nodes is the answer.
///
/// Edge weights must be non-negative (with negative weights the longest path may be a single node, which this
/// does not model); a negative weight returns `Err`. An empty tree (`None`) or a single
/// node has length 0. Iterative post-order, so deep trees don't overflow the stack. Lengths are kept in i64
/// and summed with `checked_add`, so an overflow returns `Err` instead of wrapping.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
fn longest_path(tree: &Tree, root: Option<usize>) -> Result<i64, String> {
    let root_id: usize = match root {
        None => return Ok(0),
        Some(r) => r,
    };

    let mut down: Vec<i64> = vec![0; tree.nodes.len()]; // node -> longest downward path starting at it
    let mut best: i64 = 0;
    let mut order: Vec<usize> = Vec::new();
    let mut stack: Vec<usize> = Vec::new();
    stack.push(root_id);
    while let Some(node) = stack.pop() {
        order.push(node);
        for edge in tree.nodes[node].children.iter() {
            if edge.weight < 0 {
                return Err("edge weights must be non-negative".to_string());
            }
            stack.push(edge.child);
        }
    }

    for i in (0..order.len()).rev() {
        // children are processed before parents
        let node = order[i];
        let mut largest: i64 = 0;
        let mut second: i64 = 0;
        for edge in tree.nodes[node].children.iter() {
            let branch = match edge.weight.checked_add(down[edge.child]) {
                Some(v) => v,
                None => return Err(overflow_err()),
            };
            if branch > largest {
                second = largest;
                largest = branch;
            } else if branch > second {
                second = branch;
            }
        }
        down[node] = largest;
        let candidate = match largest.checked_add(second) {
            Some(v) => v,
            None => return Err(overflow_err()),
        };
        if candidate > best {
            best = candidate;
        }
    }
    Ok(best)
}

/// Builds a tree from (parent, child, weight) triples; returns the arena and the root id.
fn build(edges: &[EdgeSpec], root_name: &str) -> (Tree, usize) {
    let mut tree = Tree::new();
    let mut ids: HashMap<String, usize> = HashMap::new();
    let root = tree.new_node(root_name);
    ids.insert(root_name.to_string(), root);
    for edge in edges.iter() {
        if !ids.contains_key(&edge.child) {
            let id = tree.new_node(&edge.child);
            ids.insert(edge.child.clone(), id);
        }
        let parent_id: usize = ids[&edge.parent];
        let child_id: usize = ids[&edge.child];
        tree.add(parent_id, child_id, edge.weight);
    }
    (tree, root)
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

fn e(parent: &str, child: &str, weight: i64) -> EdgeSpec {
    EdgeSpec { parent: parent.to_string(), child: child.to_string(), weight: weight }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_edges: Vec<EdgeSpec> = vec![
        e("a", "b", 3),
        e("a", "c", 5),
        e("a", "d", 8),
        e("d", "e", 2),
        e("d", "f", 4),
        e("e", "g", 1),
        e("e", "h", 1),
    ];
    let (tree, root) = build(&prompt_edges, "a");
    let result = longest_path(&tree, Some(root)).unwrap();
    t.check(1, result == 17, &format!("prompt example (c -> a -> d -> f) | Expected: 17, Got: {}", result));

    let (tree, root) = build(&vec![e("a", "b", 6)], "a");
    let result = longest_path(&tree, Some(root)).unwrap();
    t.check(2, result == 6, &format!("single edge | Expected: 6, Got: {}", result));

    let mut single = Tree::new();
    let x = single.new_node("x");
    t.check(3, longest_path(&single, Some(x)) == Ok(0), "single node | Expected: 0");
    t.check(4, longest_path(&single, None) == Ok(0), "empty tree | Expected: 0");

    // The best path bends at a deep node and never touches the root: p and q hang below y with heavy edges,
    // while the root's own branches are tiny.
    let deep_edges: Vec<EdgeSpec> =
        vec![e("r", "x", 1), e("x", "y", 1), e("y", "p", 10), e("y", "q", 10), e("r", "z", 1)];
    let (tree, root) = build(&deep_edges, "r");
    let result = longest_path(&tree, Some(root)).unwrap();
    t.check(5, result == 20, &format!("path that bends below the root (p-y-q) | Expected: 20, Got: {}", result));

    // A plain chain: the whole chain is the path.
    let chain: Vec<EdgeSpec> = vec![e("a", "b", 2), e("b", "c", 3), e("c", "d", 4)];
    let (tree, root) = build(&chain, "a");
    let result = longest_path(&tree, Some(root)).unwrap();
    t.check(6, result == 9, &format!("chain | Expected: 9, Got: {}", result));

    // A star: the two heaviest spokes win.
    let star: Vec<EdgeSpec> = vec![e("hub", "s1", 4), e("hub", "s2", 9), e("hub", "s3", 7), e("hub", "s4", 1)];
    let (tree, root) = build(&star, "hub");
    let result = longest_path(&tree, Some(root)).unwrap();
    t.check(7, result == 16, &format!("star graph: two heaviest spokes | Expected: 16, Got: {}", result));

    let (tree, root) = build(&vec![e("a", "b", -1)], "a");
    let negative = longest_path(&tree, Some(root));
    if negative.is_err() {
        t.check(8, true, "negative weight returns Err (Java: IllegalArgumentException)");
    } else {
        t.check(8, false, "negative weight | Expected: Err, Got: Ok");
    }

    // Deep tree (10,000-node chain) must not overflow the stack.
    let mut long_chain: Vec<EdgeSpec> = Vec::new();
    for i in 0..10000i32 {
        long_chain.push(e(&i.to_string(), &(i + 1).to_string(), 1));
    }
    let (tree, root) = build(&long_chain, "0");
    let result = longest_path(&tree, Some(root)).unwrap();
    t.check(9, result == 10000, &format!("10,000-edge chain works without recursion | Expected: 10000, Got: {}", result));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
