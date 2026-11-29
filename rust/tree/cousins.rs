// This problem was asked by Yext.
//
// Two nodes in a binary tree can be called cousins if they are on the same
// level of the tree but have different parents. For example, in the
// following diagram 4 and 6 are cousins.
//
//     1
//    / \
//   2   3
//  / \   \
// 4   5   6
//
// Given a binary tree and a particular node, find all cousins of that node.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// "No node" marker (null child / null parent).
const NONE: usize = usize::MAX;

/// Arena-backed binary tree. A node is an index into the vectors, so node identity is index equality (the Java
/// code compared nodes by reference).
pub struct Tree {
    val: Vec<i32>,
    left: Vec<usize>,
    right: Vec<usize>,
}

impl Tree {
    pub fn new() -> Tree {
        Tree { val: Vec::new(), left: Vec::new(), right: Vec::new() }
    }

    /// Adds a node with the given children (`NONE` for no child) and returns its id.
    pub fn add(&mut self, val: i32, left: usize, right: usize) -> usize {
        self.val.push(val);
        self.left.push(left);
        self.right.push(right);
        self.val.len() - 1
    }

    pub fn leaf(&mut self, val: i32) -> usize {
        self.add(val, NONE, NONE)
    }
}

/// Level-order (breadth-first) search that remembers each node's parent. Process the tree one level at a time;
/// when the level containing `target` is reached, its cousins are all the other nodes of that level whose
/// parent is not target's parent. The search stops as soon as that level is complete, so deeper levels are
/// never visited.
///
/// `target` is a node of the tree, matched by identity (so equal values elsewhere in the tree are not
/// confused with it). Siblings are not cousins, and the root, which has no level-mates, has none. Cousins are
/// returned left to right. Returns `Err` if the node is not in the tree. `root` is `NONE` for an empty tree.
///
/// Time Complexity: O(n)
/// Space Complexity: O(w), w = the widest level
pub fn find_cousins(tree: &Tree, root: usize, target: usize) -> Result<Vec<usize>, String> {
    let mut level: Vec<usize> = Vec::new();
    let mut parents: Vec<usize> = Vec::new();
    if root != NONE {
        level.push(root);
        parents.push(NONE);
    }
    while !level.is_empty() {
        let mut target_parent = NONE;
        let mut found = false;
        for i in 0..level.len() {
            if level[i] == target {
                found = true;
                target_parent = parents[i];
                break;
            }
        }
        if found {
            let mut cousins: Vec<usize> = Vec::new();
            for i in 0..level.len() {
                if level[i] != target && parents[i] != target_parent {
                    cousins.push(level[i]);
                }
            }
            return Ok(cousins);
        }
        let mut next_level: Vec<usize> = Vec::new();
        let mut next_parents: Vec<usize> = Vec::new();
        for &node in level.iter() {
            let children = [tree.left[node], tree.right[node]];
            for &child in children.iter() {
                if child != NONE {
                    next_level.push(child);
                    next_parents.push(node);
                }
            }
        }
        level = next_level;
        parents = next_parents;
    }
    Err("target is not in the tree".to_string())
}

/// Independent oracle: record every node's depth and parent with a recursive walk, then filter.
/// The result is ordered by node id (the Java oracle's order was unspecified; callers compare as sets).
pub fn find_cousins_by_depth_map(tree: &Tree, root: usize, target: usize) -> Result<Vec<usize>, String> {
    // depth[i] / parent[i] are only meaningful where seen[i] is true.
    let count = tree.val.len();
    let mut seen: Vec<bool> = vec![false; count];
    let mut depth: Vec<usize> = vec![0; count];
    let mut parent: Vec<usize> = vec![NONE; count];
    walk(tree, root, NONE, 0, &mut seen, &mut depth, &mut parent);
    if target >= count || !seen[target] {
        return Err("target is not in the tree".to_string());
    }
    let mut result: Vec<usize> = Vec::new();
    for node in 0..count {
        if seen[node] && depth[node] == depth[target] && parent[node] != parent[target] && node != target {
            result.push(node);
        }
    }
    Ok(result)
}

fn walk(
    tree: &Tree,
    node: usize,
    parent_node: usize,
    node_depth: usize,
    seen: &mut Vec<bool>,
    depth: &mut Vec<usize>,
    parent: &mut Vec<usize>,
) {
    if node == NONE {
        return;
    }
    seen[node] = true;
    depth[node] = node_depth;
    parent[node] = parent_node;
    walk(tree, tree.left[node], node, node_depth + 1, seen, depth, parent);
    walk(tree, tree.right[node], node, node_depth + 1, seen, depth, parent);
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

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }

    fn next_bool(&mut self) -> bool {
        (self.next_u64() >> 63) == 1
    }
}

/// Values of the given nodes, sorted ascending.
fn values(tree: &Tree, nodes: &[usize]) -> Vec<i32> {
    let mut vals: Vec<i32> = Vec::new();
    for &node in nodes.iter() {
        vals.push(tree.val[node]);
    }
    vals.sort();
    vals
}

fn id_set(nodes: &[usize]) -> HashSet<usize> {
    let mut set: HashSet<usize> = HashSet::new();
    for &node in nodes.iter() {
        set.insert(node);
    }
    set
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut tree = Tree::new();
    let n4 = tree.leaf(4);
    let n5 = tree.leaf(5);
    let n6 = tree.leaf(6);
    let n2 = tree.add(2, n4, n5);
    let n3 = tree.add(3, NONE, n6);
    let root = tree.add(1, n2, n3);

    let c4 = find_cousins(&tree, root, n4).unwrap();
    t.check(
        1,
        values(&tree, &c4) == vec![6],
        &format!("prompt example: 4 and 6 are cousins | Got: {:?}", values(&tree, &c4)),
    );
    let c6 = find_cousins(&tree, root, n6).unwrap();
    t.check(2, values(&tree, &c6) == vec![4, 5], "6's cousins are 4 and 5");
    let c5 = find_cousins(&tree, root, n5).unwrap();
    t.check(3, values(&tree, &c5) == vec![6], "5's cousin is 6; its sibling 4 is not");
    let c2 = find_cousins(&tree, root, n2).unwrap();
    let c3 = find_cousins(&tree, root, n3).unwrap();
    t.check(4, c2.is_empty() && c3.is_empty(), "2 and 3 are siblings, not cousins");
    let c_root = find_cousins(&tree, root, root).unwrap();
    t.check(5, c_root.is_empty(), "the root has no cousins");
    let unsorted_vals: Vec<i32> = c6.iter().map(|&node| tree.val[node]).collect();
    t.check(6, unsorted_vals == vec![4, 5], "cousins come out left to right");

    let mut single = Tree::new();
    let leaf = single.leaf(1);
    let leaf_cousins = find_cousins(&single, leaf, leaf).unwrap();
    t.check(7, leaf_cousins.is_empty(), "single-node tree");

    let stranger = tree.leaf(4);
    let mut errors: Vec<String> = Vec::new();
    let tree_roots: [usize; 2] = [root, NONE];
    for &tree_root in tree_roots.iter() {
        match find_cousins(&tree, tree_root, stranger) {
            Ok(_) => errors.push("accepted".to_string()),
            Err(_) => {}
        }
    }
    t.check(
        8,
        errors.is_empty(),
        "a node that is not in the tree (even one with an equal value) raises IllegalArgumentException",
    );

    let mut twin = Tree::new();
    let a = twin.leaf(7);
    let b = twin.leaf(7);
    let twin_left = twin.add(1, a, NONE);
    let twin_right = twin.add(2, b, NONE);
    let twin_root = twin.add(0, twin_left, twin_right);
    let for_a = find_cousins(&twin, twin_root, a).unwrap();
    let for_b = find_cousins(&twin, twin_root, b).unwrap();
    let mut ok = for_a.len() == 1 && for_a[0] == b && for_b.len() == 1 && for_b[0] == a;
    t.check(9, ok, "nodes with equal values are told apart by identity");

    let mut rng = Rng::new(106);
    let mut bad: Vec<String> = Vec::new();
    let mut nonempty: u32 = 0;
    for round in 0..400 {
        let size: usize = 1 + rng.next_int(14);
        let mut rt = Tree::new();
        let mut nodes: Vec<usize> = Vec::new();
        let mut tree_root = NONE;
        for value in 0..size {
            let node = rt.leaf(value as i32);
            nodes.push(node);
            if tree_root == NONE {
                tree_root = node;
                continue;
            }
            loop {
                let parent = nodes[rng.next_int(nodes.len() - 1)];
                let left = rng.next_bool();
                let slot_free = if left { rt.left[parent] == NONE } else { rt.right[parent] == NONE };
                if slot_free {
                    if left {
                        rt.left[parent] = node;
                    } else {
                        rt.right[parent] = node;
                    }
                    break;
                }
            }
        }
        for &node in nodes.iter() {
            let found = find_cousins(&rt, tree_root, node).unwrap();
            if !found.is_empty() {
                nonempty += 1;
            }
            let oracle = find_cousins_by_depth_map(&rt, tree_root, node).unwrap();
            if found.len() != oracle.len() || id_set(&found) != id_set(&oracle) {
                bad.push(format!("{}->{:?}", rt.val[node], values(&rt, &found)));
            }
        }
    }
    ok = bad.is_empty() && nonempty > 200;
    let bad_head = &bad[..bad.len().min(2)];
    t.check(
        10,
        ok,
        &format!(
            "every node of 400 seeded random trees matches the depth-map oracle ({} non-empty answers) | Bad: {:?}",
            nonempty, bad_head
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
