// This problem was asked by Salesforce.
//
// Write a program to merge two binary trees. Each node in the new tree should
// hold a value equal to the sum of the values of the corresponding nodes of
// the input trees.
//
// If only one input tree has a node in a given position, the corresponding
// node in the new tree should match that input node.
//
// (Rust note: all trees live in one arena (`Arena`) and a node is a `usize` id,
// which keeps node identity observable for the "no shared nodes" test and avoids
// deep recursive drops. `None` stands for the Java null/empty tree.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::collections::HashSet;

/// Binary tree node; values are i64 and sums use `checked_add`, so overflow is never silent.
pub struct TreeNode {
    pub val: i64,
    pub left: Option<usize>,
    pub right: Option<usize>,
}

/// Owns every node of every tree in the program.
pub struct Arena {
    pub nodes: Vec<TreeNode>,
}

/// Nested description of a small tree: {value, left, right}; `None` is an empty side.
#[derive(Debug, Clone, PartialEq)]
pub struct Spec {
    pub val: i64,
    pub left: Option<Box<Spec>>,
    pub right: Option<Box<Spec>>,
}

fn overflow_err() -> String {
    "arithmetic overflow".to_string()
}

impl Arena {
    pub fn new() -> Self {
        Arena { nodes: Vec::new() }
    }

    pub fn new_node(&mut self, val: i64) -> usize {
        self.nodes.push(TreeNode { val: val, left: None, right: None });
        self.nodes.len() - 1
    }

    /// Iterative deep copy of a whole subtree.
    fn copy(&mut self, node: Option<usize>) -> Option<usize> {
        let start: usize = match node {
            None => return None,
            Some(n) => n,
        };
        let start_val: i64 = self.nodes[start].val;
        let root = self.new_node(start_val);
        let mut stack: Vec<(usize, usize)> = Vec::new();
        stack.push((start, root));
        while let Some((original, duplicate)) = stack.pop() {
            if let Some(ol) = self.nodes[original].left {
                let v: i64 = self.nodes[ol].val;
                let nl = self.new_node(v);
                self.nodes[duplicate].left = Some(nl);
                stack.push((ol, nl));
            }
            if let Some(or) = self.nodes[original].right {
                let v: i64 = self.nodes[or].val;
                let nr = self.new_node(v);
                self.nodes[duplicate].right = Some(nr);
                stack.push((or, nr));
            }
        }
        Some(root)
    }

    /// Walk both trees together, position by position. Where both have a node, create a new node holding the sum
    /// of the two values and continue into each pair of children. Where only one tree has a node, the merged tree
    /// gets a copy of that node's entire subtree (nothing in the other tree to add to it).
    ///
    /// The result is a brand-new tree: it shares no nodes with either input, and the inputs are left unchanged.
    /// An explicit stack replaces recursion so that very deep trees cannot overflow it. An overflowing sum
    /// returns `Err`.
    ///
    /// Time Complexity: O(min(n, m)) to combine, plus O(size of the larger leftover subtrees) to copy them:
    /// O(n + m) in the worst case
    /// Space Complexity: O(h) for the stack, plus the output
    pub fn merge_trees(&mut self, first: Option<usize>, second: Option<usize>) -> Result<Option<usize>, String> {
        if first.is_none() || second.is_none() {
            let source: Option<usize> = if first.is_some() { first } else { second };
            return Ok(self.copy(source));
        }
        let f: usize = first.unwrap();
        let s: usize = second.unwrap();
        let root_val: i64 = match self.nodes[f].val.checked_add(self.nodes[s].val) {
            Some(v) => v,
            None => return Err(overflow_err()),
        };
        let root = self.new_node(root_val);
        let mut stack: Vec<(usize, usize, usize)> = Vec::new();
        stack.push((f, s, root));
        while let Some((a, b, merged)) = stack.pop() {
            let al: Option<usize> = self.nodes[a].left;
            let bl: Option<usize> = self.nodes[b].left;
            if al.is_some() && bl.is_some() {
                let x: usize = al.unwrap();
                let y: usize = bl.unwrap();
                let v: i64 = match self.nodes[x].val.checked_add(self.nodes[y].val) {
                    Some(v) => v,
                    None => return Err(overflow_err()),
                };
                let m = self.new_node(v);
                self.nodes[merged].left = Some(m);
                stack.push((x, y, m));
            } else if al.is_some() || bl.is_some() {
                let source: Option<usize> = if al.is_some() { al } else { bl };
                let c = self.copy(source);
                self.nodes[merged].left = c;
            }

            let ar: Option<usize> = self.nodes[a].right;
            let br: Option<usize> = self.nodes[b].right;
            if ar.is_some() && br.is_some() {
                let x: usize = ar.unwrap();
                let y: usize = br.unwrap();
                let v: i64 = match self.nodes[x].val.checked_add(self.nodes[y].val) {
                    Some(v) => v,
                    None => return Err(overflow_err()),
                };
                let m = self.new_node(v);
                self.nodes[merged].right = Some(m);
                stack.push((x, y, m));
            } else if ar.is_some() || br.is_some() {
                let source: Option<usize> = if ar.is_some() { ar } else { br };
                let c = self.copy(source);
                self.nodes[merged].right = c;
            }
        }
        Ok(Some(root))
    }

    /// Independent view of a tree: {path: value}, where a path is a string of 'L' and 'R' moves from the root
    /// ("" is the root itself).
    pub fn values_by_path(&self, root: Option<usize>) -> HashMap<String, i64> {
        let mut mapping: HashMap<String, i64> = HashMap::new();
        let mut stack: Vec<(String, usize)> = Vec::new();
        if let Some(r) = root {
            stack.push((String::new(), r));
        }
        while let Some((path, id)) = stack.pop() {
            mapping.insert(path.clone(), self.nodes[id].val);
            if let Some(l) = self.nodes[id].left {
                stack.push((format!("{}L", path), l));
            }
            if let Some(r) = self.nodes[id].right {
                stack.push((format!("{}R", path), r));
            }
        }
        mapping
    }

    /// Builds a tree from a nested spec. Meant for small test trees (recursive).
    pub fn from_nested(&mut self, spec: &Option<Box<Spec>>) -> Option<usize> {
        match spec {
            None => None,
            Some(s) => {
                let left = self.from_nested(&s.left);
                let right = self.from_nested(&s.right);
                let id = self.new_node(s.val);
                self.nodes[id].left = left;
                self.nodes[id].right = right;
                Some(id)
            }
        }
    }

    /// The inverse of `from_nested`: a nested spec, comparable with `==`.
    pub fn to_nested(&self, root: Option<usize>) -> Option<Box<Spec>> {
        match root {
            None => None,
            Some(id) => Some(Box::new(Spec {
                val: self.nodes[id].val,
                left: self.to_nested(self.nodes[id].left),
                right: self.to_nested(self.nodes[id].right),
            })),
        }
    }

    /// Every node id reachable from `root`.
    fn collect(&self, root: Option<usize>) -> Vec<usize> {
        let mut result: Vec<usize> = Vec::new();
        let mut stack: Vec<usize> = Vec::new();
        if let Some(r) = root {
            stack.push(r);
        }
        while let Some(id) = stack.pop() {
            result.push(id);
            if let Some(l) = self.nodes[id].left {
                stack.push(l);
            }
            if let Some(r) = self.nodes[id].right {
                stack.push(r);
            }
        }
        result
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

/// Shorthand for a nested spec {value, left, right}.
fn n(value: i64, left: Option<Box<Spec>>, right: Option<Box<Spec>>) -> Option<Box<Spec>> {
    Some(Box::new(Spec { val: value, left: left, right: right }))
}

fn same(x: &Option<Box<Spec>>, y: &Option<Box<Spec>>) -> bool {
    x == y
}

fn show(nested: &Option<Box<Spec>>) -> String {
    match nested {
        None => "None".to_string(),
        Some(s) => format!("({}, {}, {})", s.val, show(&s.left), show(&s.right)),
    }
}

/// Small deterministic generator (splitmix64) standing in for java.util.Random.
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        ((self.next_u64() >> 11) % (bound as u64)) as usize
    }

    fn next_bool(&mut self) -> bool {
        (self.next_u64() >> 40) & 1 == 1
    }
}

fn random_tree(arena: &mut Arena, rng: &mut Rng, size: usize) -> Option<usize> {
    if size == 0 {
        return None;
    }
    let root_val: i64 = rng.next_int(19) as i64 - 9;
    let root = arena.new_node(root_val);
    let mut nodes: Vec<usize> = Vec::new();
    nodes.push(root);
    for _ in 0..(size - 1) {
        loop {
            let parent: usize = nodes[rng.next_int(nodes.len())];
            let go_left: bool = rng.next_bool();
            let slot: Option<usize> = if go_left { arena.nodes[parent].left } else { arena.nodes[parent].right };
            if slot.is_none() {
                let val: i64 = rng.next_int(19) as i64 - 9;
                let node = arena.new_node(val);
                if go_left {
                    arena.nodes[parent].left = Some(node);
                } else {
                    arena.nodes[parent].right = Some(node);
                }
                nodes.push(node);
                break;
            }
        }
    }
    Some(root)
}

fn main() {
    let mut t = Tester { failures: 0 };
    let mut arena = Arena::new();

    let spec_a = n(1, n(3, n(5, None, None), None), n(2, None, None));
    let spec_b = n(2, n(1, None, n(4, None, None)), n(3, None, n(7, None, None)));
    let a = arena.from_nested(&spec_a);
    let b = arena.from_nested(&spec_b);
    let mut merged = arena.merge_trees(a, b).unwrap();
    let expected = n(3, n(4, n(5, None, None), n(4, None, None)), n(5, None, n(7, None, None)));
    let got = arena.to_nested(merged);
    t.check(
        1,
        same(&got, &expected),
        &format!(
            "overlapping trees: values add, one-sided positions are copied | Expected: {}, Got: {}",
            show(&expected),
            show(&got)
        ),
    );

    let empty_merge = arena.merge_trees(None, None).unwrap();
    t.check(2, empty_merge.is_none(), "two empty trees");
    let only_spec = n(4, n(2, None, None), None);
    let only = arena.from_nested(&only_spec);
    let m1 = arena.merge_trees(only, None).unwrap();
    let m2 = arena.merge_trees(None, only).unwrap();
    let ok = same(&arena.to_nested(m1), &arena.to_nested(only)) && same(&arena.to_nested(only), &arena.to_nested(m2));
    t.check(3, ok, "merging with an empty tree gives a copy of the other");

    let left_only = arena.from_nested(&n(1, n(2, n(3, None, None), None), None));
    let right_only = arena.from_nested(&n(10, None, n(20, None, n(30, None, None))));
    let m = arena.merge_trees(left_only, right_only).unwrap();
    let result = arena.to_nested(m);
    t.check(
        4,
        same(&result, &n(11, n(2, n(3, None, None), None), n(20, None, n(30, None, None)))),
        &format!("trees that only overlap at the root keep each other's branches | Got: {}", show(&result)),
    );

    let snapshot_a = arena.to_nested(a);
    let snapshot_b = arena.to_nested(b);
    merged = arena.merge_trees(a, b).unwrap();
    let mut input_nodes: HashSet<usize> = HashSet::new();
    for id in arena.collect(a) {
        input_nodes.insert(id);
    }
    for id in arena.collect(b) {
        input_nodes.insert(id);
    }
    let mut shared: usize = 0;
    for id in arena.collect(merged) {
        if input_nodes.contains(&id) {
            shared += 1;
        }
    }
    t.check(
        5,
        same(&arena.to_nested(a), &snapshot_a) && same(&arena.to_nested(b), &snapshot_b) && shared == 0,
        &format!("the inputs are unchanged and no node is shared with them | Shared: {}", shared),
    );

    let mutating = arena.merge_trees(only, None).unwrap().unwrap();
    arena.nodes[mutating].val = 999;
    t.check(
        6,
        arena.nodes[only.unwrap()].val == 4,
        "even a one-sided merge returns a copy: editing it does not touch the input",
    );

    let same_tree = arena.from_nested(&n(1, n(2, None, None), n(3, None, None)));
    let m = arena.merge_trees(same_tree, same_tree).unwrap();
    let result = arena.to_nested(m);
    t.check(
        7,
        same(&result, &n(2, n(4, None, None), n(6, None, None))),
        &format!("merging a tree with itself doubles every value | Got: {}", show(&result)),
    );

    let mut rng = Rng(138);
    let mut bad: u32 = 0;
    for round in 0..800 {
        let size_first = rng.next_int(13);
        let first = random_tree(&mut arena, &mut rng, size_first);
        let size_second = rng.next_int(13);
        let second = random_tree(&mut arena, &mut rng, size_second);
        let paths_a: HashMap<String, i64> = arena.values_by_path(first);
        let paths_b: HashMap<String, i64> = arena.values_by_path(second);
        let mut expected_paths: HashMap<String, i64> = HashMap::new();
        let mut all_paths: HashSet<String> = HashSet::new();
        for k in paths_a.keys() {
            all_paths.insert(k.clone());
        }
        for k in paths_b.keys() {
            all_paths.insert(k.clone());
        }
        for path in all_paths.iter() {
            let va: i64 = match paths_a.get(path) {
                Some(v) => *v,
                None => 0,
            };
            let vb: i64 = match paths_b.get(path) {
                Some(v) => *v,
                None => 0,
            };
            expected_paths.insert(path.clone(), va + vb);
        }
        let merged_root = arena.merge_trees(first, second).unwrap();
        if arena.values_by_path(merged_root) != expected_paths {
            bad += 1;
        }
    }
    t.check(
        8,
        bad == 0,
        &format!(
            "800 seeded random pairs: the merged tree has a node at every position either input has, holding the sum | Bad: {}",
            bad
        ),
    );

    let length: usize = 60_000;
    let chain_a = arena.new_node(1);
    let chain_b = arena.new_node(2);
    let mut node_a = chain_a;
    let mut node_b = chain_b;
    for _ in 0..length {
        let na = arena.new_node(1);
        let nb = arena.new_node(2);
        arena.nodes[node_a].left = Some(na);
        arena.nodes[node_b].left = Some(nb);
        node_a = na;
        node_b = nb;
    }
    let merged_chain = arena.merge_trees(Some(chain_a), Some(chain_b)).unwrap().unwrap();
    let mut depth: usize = 0;
    let mut walker: usize = merged_chain;
    while let Some(next) = arena.nodes[walker].left {
        depth += 1;
        walker = next;
    }
    t.check(
        9,
        depth == length && arena.nodes[walker].val == 3,
        "two chains of 60000 nodes merge without recursion",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
