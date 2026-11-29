// This question was asked by Snapchat.
//
// Given the head to a singly linked list, where each node also has a
// "random" pointer that points to anywhere in the linked list, deep clone
// the list

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// A node lives in an arena (`Arena::nodes`); `next` and `random` are indices into the same arena.
/// Two nodes are the same object exactly when their indices are equal (this replaces Java's reference identity).
pub struct Node {
    pub val: i32,
    pub next: Option<usize>,
    pub random: Option<usize>,
}

pub struct Arena {
    pub nodes: Vec<Node>,
}

impl Arena {
    pub fn new() -> Arena {
        Arena { nodes: Vec::new() }
    }

    pub fn add(&mut self, val: i32) -> usize {
        self.nodes.push(Node { val: val, next: None, random: None });
        self.nodes.len() - 1
    }
}

/// Two passes with an identity map from each original node to its clone. Pass 1 creates a clone (value only)
/// for every node. Pass 2 wires up each clone's `next` and `random` by translating the original's
/// pointers through the map, so every pointer in the copy refers to a node inside the copy -- never back into
/// the original list. None (end of list / no random target) maps to None.
///
/// The original list is not modified. The clones are appended to the same arena.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n) for the map
pub fn clone_list(arena: &mut Arena, head: Option<usize>) -> Option<usize> {
    let head_idx = match head {
        None => return None,
        Some(h) => h,
    };

    let mut clones: HashMap<usize, usize> = HashMap::new();
    let mut node: Option<usize> = head;
    while let Some(n) = node {
        let val = arena.nodes[n].val;
        let c = arena.add(val);
        clones.insert(n, c);
        node = arena.nodes[n].next;
    }

    node = head;
    while let Some(n) = node {
        let c = clones[&n];
        let orig_next = arena.nodes[n].next;
        let orig_random = arena.nodes[n].random;
        let new_next: Option<usize> = match orig_next {
            None => None,
            Some(x) => Some(clones[&x]),
        };
        let new_random: Option<usize> = match orig_random {
            None => None,
            Some(x) => Some(clones[&x]),
        };
        arena.nodes[c].next = new_next;
        arena.nodes[c].random = new_random;
        node = orig_next;
    }

    Some(clones[&head_idx])
}

/// Builds a list from values; random_indices[i] is an index, or -1 for no random pointer (Python's None).
pub fn build(arena: &mut Arena, values: &[i32], random_indices: &[i32]) -> Option<usize> {
    let mut ids: Vec<usize> = Vec::new();
    for i in 0..values.len() {
        let id = arena.add(values[i]);
        ids.push(id);
    }
    for i in 0..ids.len() {
        if i + 1 < ids.len() {
            arena.nodes[ids[i]].next = Some(ids[i + 1]);
        }
        if random_indices[i] >= 0 {
            arena.nodes[ids[i]].random = Some(ids[random_indices[i] as usize]);
        }
    }
    if ids.len() > 0 {
        Some(ids[0])
    } else {
        None
    }
}

pub fn walk(arena: &Arena, head: Option<usize>) -> Vec<usize> {
    let mut nodes: Vec<usize> = Vec::new();
    let mut cur: Option<usize> = head;
    while let Some(n) = cur {
        nodes.push(n);
        cur = arena.nodes[n].next;
    }
    nodes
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

    //  1 -> 2 -> 3 -> 4 with random: 1->3, 2->1, 3->3 (self), 4->None
    let mut arena = Arena::new();
    let original = build(&mut arena, &[1, 2, 3, 4], &[2, 0, 2, -1]);
    let original_nodes = walk(&arena, original);
    let clone = clone_list(&mut arena, original);
    let clone_nodes = walk(&arena, clone);

    let mut clone_values: Vec<i32> = Vec::new();
    for &n in clone_nodes.iter() {
        clone_values.push(arena.nodes[n].val);
    }
    t.check(1, clone_values == vec![1, 2, 3, 4], "values preserved in order");

    let mut no_shared = clone_nodes.len() == original_nodes.len();
    for i in 0..clone_nodes.len() {
        if i < original_nodes.len() {
            no_shared = no_shared && clone_nodes[i] != original_nodes[i];
        }
    }
    t.check(2, no_shared, "no clone node is an original node");

    let mut index_of_clone: HashMap<usize, usize> = HashMap::new();
    for i in 0..clone_nodes.len() {
        index_of_clone.insert(clone_nodes[i], i);
    }
    let mut random_targets: Vec<Option<usize>> = Vec::new();
    for &n in clone_nodes.iter() {
        match arena.nodes[n].random {
            Some(r) => random_targets.push(index_of_clone.get(&r).copied()),
            None => random_targets.push(None),
        }
    }
    let expected_targets: Vec<Option<usize>> = vec![Some(2), Some(0), Some(2), None];
    t.check(
        3,
        random_targets == expected_targets,
        &format!(
            "random pointers point INTO the clone, same shape | Expected: {:?}, Got: {:?}",
            expected_targets, random_targets
        ),
    );

    let mut leaks = false;
    for i in 0..clone_nodes.len() {
        let c = clone_nodes[i];
        let c_random = arena.nodes[c].random;
        if c_random.is_some() && c_random == arena.nodes[original_nodes[i]].random {
            leaks = true;
        }
    }
    t.check(4, !leaks, "no clone random pointer aliases an original node");

    let mut original_values: Vec<i32> = Vec::new();
    for n in walk(&arena, original) {
        original_values.push(arena.nodes[n].val);
    }
    let original_intact = original_values == vec![1, 2, 3, 4]
        && arena.nodes[original_nodes[0]].random == Some(original_nodes[2]);
    t.check(5, original_intact, "original list is unchanged");

    let mut empty_arena = Arena::new();
    t.check(6, clone_list(&mut empty_arena, None).is_none(), "empty list -> None (null)");

    // one node whose random points to itself
    let mut arena2 = Arena::new();
    let single = build(&mut arena2, &[7], &[0]);
    let cloned_single = clone_list(&mut arena2, single);
    let ok = match (single, cloned_single) {
        (Some(s), Some(c)) => c != s && arena2.nodes[c].random == Some(c),
        _ => false,
    };
    t.check(7, ok, "single node with self-random maps to the clone itself");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
