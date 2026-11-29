// This problem was asked by Yahoo.
//
// Write an algorithm that computes the reversal of a directed graph. For
// example, if a graph consists of A -> B -> C, it should become A <- B <- C
//
// (Rust: a graph is an insertion-ordered adjacency list, a slice of (vertex, successors) pairs.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::hash::Hash;

/// Every edge u -> v becomes v -> u. Walk each adjacency list once and append u to v's list in the new graph.
/// Every vertex that appears anywhere (as a source or only as a target) is a key of the result, possibly with
/// an empty list, so no vertex is lost. Parallel edges are preserved, and the input graph is not modified.
///
/// `graph` is an adjacency list [(vertex, successors)] with each vertex listed at most once.
///
/// Time Complexity: O(V + E)
/// Space Complexity: O(V + E)
pub fn reverse_graph<V: Clone + Eq + Hash>(graph: &[(V, Vec<V>)]) -> Vec<(V, Vec<V>)> {
    let mut reversed: Vec<(V, Vec<V>)> = Vec::new();
    let mut index: HashMap<V, usize> = HashMap::new();
    for entry in graph.iter() {
        if !index.contains_key(&entry.0) {
            index.insert(entry.0.clone(), reversed.len());
            reversed.push((entry.0.clone(), Vec::new()));
        }
    }
    for entry in graph.iter() {
        for v in entry.1.iter() {
            let found: Option<usize> = index.get(v).copied();
            let idx: usize = match found {
                Some(i) => i,
                None => {
                    let i: usize = reversed.len();
                    index.insert(v.clone(), i);
                    reversed.push((v.clone(), Vec::new()));
                    i
                }
            };
            reversed[idx].1.push(entry.0.clone());
        }
    }
    reversed
}

/// Counts how many times each (u, v) edge occurs.
pub fn edge_multiset<V: Clone + Eq + Hash>(graph: &[(V, Vec<V>)]) -> HashMap<(V, V), i32> {
    let mut counts: HashMap<(V, V), i32> = HashMap::new();
    for entry in graph.iter() {
        for v in entry.1.iter() {
            *counts.entry((entry.0.clone(), v.clone())).or_insert(0) += 1;
        }
    }
    counts
}

// --- Test Suite ---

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
        (self.next_u64() % (bound as u64)) as usize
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

/// Map equality like Java's Map.equals: same keys, equal successor lists, key order ignored.
fn graph_eq<V: Clone + Eq + Hash>(a: &[(V, Vec<V>)], b: &[(V, Vec<V>)]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    for entry in a.iter() {
        let mut found: bool = false;
        for other in b.iter() {
            if other.0 == entry.0 {
                found = true;
                if other.1 != entry.1 {
                    return false;
                }
            }
        }
        if !found {
            return false;
        }
    }
    true
}

fn gs(list: &[(&str, Vec<&str>)]) -> Vec<(String, Vec<String>)> {
    let mut out: Vec<(String, Vec<String>)> = Vec::new();
    for entry in list.iter() {
        let mut succ: Vec<String> = Vec::new();
        for s in entry.1.iter() {
            succ.push(s.to_string());
        }
        out.push((entry.0.to_string(), succ));
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    // A -> B -> C becomes A <- B <- C, i.e. B -> A and C -> B.
    let result: Vec<(String, Vec<String>)> =
        reverse_graph(&gs(&[("A", vec!["B"]), ("B", vec!["C"]), ("C", vec![])]));
    let expected: Vec<(String, Vec<String>)> = gs(&[("A", vec![]), ("B", vec!["A"]), ("C", vec!["B"])]);
    t.check(
        1,
        graph_eq(&result, &expected),
        &format!("prompt example | Expected: {:?}, Got: {:?}", expected, result),
    );

    let empty: Vec<(String, Vec<String>)> = Vec::new();
    t.check(2, reverse_graph(&empty).is_empty(), "empty graph");

    let only_target: Vec<(String, Vec<String>)> = reverse_graph(&gs(&[("A", vec!["B"])]));
    t.check(
        3,
        graph_eq(&only_target, &gs(&[("A", vec![]), ("B", vec!["A"])])),
        &format!("a vertex that is only a target is kept | Got: {:?}", only_target),
    );

    let cycle_in: Vec<(i32, Vec<i32>)> = vec![(1, vec![2, 3]), (2, vec![3]), (3, vec![1])];
    let cycle: Vec<(i32, Vec<i32>)> = reverse_graph(&cycle_in);
    let cycle_expected: Vec<(i32, Vec<i32>)> = vec![(1, vec![3]), (2, vec![1]), (3, vec![1, 2])];
    t.check(
        4,
        graph_eq(&cycle, &cycle_expected),
        &format!("cycle with a shortcut | Expected: {:?}, Got: {:?}", cycle_expected, cycle),
    );

    let loop_in: Vec<(i32, Vec<i32>)> = vec![(1, vec![1])];
    let looped: Vec<(i32, Vec<i32>)> = reverse_graph(&loop_in);
    t.check(
        5,
        graph_eq(&looped, &loop_in),
        &format!("self-loop is its own reverse | Got: {:?}", looped),
    );

    let parallel_in: Vec<(i32, Vec<i32>)> = vec![(1, vec![2, 2])];
    let parallel: Vec<(i32, Vec<i32>)> = reverse_graph(&parallel_in);
    let parallel_expected: Vec<(i32, Vec<i32>)> = vec![(1, vec![]), (2, vec![1, 1])];
    t.check(
        6,
        graph_eq(&parallel, &parallel_expected),
        &format!("parallel edges are preserved | Got: {:?}", parallel),
    );

    let original: Vec<(String, Vec<String>)> = gs(&[("A", vec!["B", "C"]), ("B", vec!["C"])]);
    let snapshot: Vec<(String, Vec<String>)> = original.clone();
    let _unused: Vec<(String, Vec<String>)> = reverse_graph(&original);
    t.check(7, original == snapshot, "input is not modified");

    let twice: Vec<(String, Vec<String>)> = reverse_graph(&reverse_graph(&original));
    let mut keys_ok: bool = twice.len() == 3;
    for name in ["A", "B", "C"].iter() {
        let mut present: bool = false;
        for entry in twice.iter() {
            if entry.0 == *name {
                present = true;
            }
        }
        if !present {
            keys_ok = false;
        }
    }
    let ok: bool = edge_multiset(&twice) == edge_multiset(&original) && keys_ok;
    t.check(8, ok, "reversing twice gives back the same edges");

    let mut rng = Rng(39);
    let mut bad: u32 = 0;
    for _round in 0..300 {
        let n: usize = rng.next_int(8);
        let mut graph: Vec<(i32, Vec<i32>)> = Vec::new();
        for v in 0..n {
            let mut successors: Vec<i32> = Vec::new();
            let count: usize = rng.next_int(4);
            for _k in 0..count {
                successors.push(rng.next_int(n) as i32);
            }
            graph.push((v as i32, successors));
        }
        let mut flipped: HashMap<(i32, i32), i32> = HashMap::new();
        let multiset: HashMap<(i32, i32), i32> = edge_multiset(&graph);
        for (edge, count) in multiset.iter() {
            flipped.insert((edge.1, edge.0), *count);
        }
        if edge_multiset(&reverse_graph(&graph)) != flipped {
            bad += 1;
        }
    }
    t.check(
        9,
        bad == 0,
        &format!("300 seeded random graphs: the edge multiset is exactly flipped | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
