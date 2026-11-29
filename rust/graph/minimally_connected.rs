// This problem was asked by Facebook.
//
// A graph is minimally-connected if it is connected and there is no edge
// that can be removed while still leaving the graph connected. For example,
// any binary tree is minimally-connected.
//
// Given an undirected graph, check if the graph is minimally-connected. You
// can choose to represent the graph as either an adjacency matrix or
// adjacency list.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, BTreeSet};

/// Distinct undirected edges (as ordered pairs (min, max); a self-loop is (v, v)) and the full vertex set of an
/// adjacency list.
struct EdgeSet<V> {
    vertices: BTreeSet<V>,
    edges: BTreeSet<(V, V)>,
}

fn edge_set<V: Clone + Ord>(graph: &BTreeMap<V, Vec<V>>) -> EdgeSet<V> {
    let mut vertices: BTreeSet<V> = BTreeSet::new();
    let mut edges: BTreeSet<(V, V)> = BTreeSet::new();
    for (key, neighbours) in graph.iter() {
        vertices.insert(key.clone());
    }
    for (key, neighbours) in graph.iter() {
        for v in neighbours.iter() {
            vertices.insert(v.clone());
            if key <= v {
                edges.insert((key.clone(), v.clone()));
            } else {
                edges.insert((v.clone(), key.clone()));
            }
        }
    }
    EdgeSet { vertices, edges }
}

fn is_connected<V: Clone + Ord>(vertices: &BTreeSet<V>, edges: &BTreeSet<(V, V)>) -> bool {
    if vertices.is_empty() {
        return false;
    }
    let mut adjacency: BTreeMap<V, Vec<V>> = BTreeMap::new();
    for v in vertices.iter() {
        adjacency.insert(v.clone(), Vec::new());
    }
    for (u, v) in edges.iter() {
        adjacency.get_mut(u).unwrap().push(v.clone());
        adjacency.get_mut(v).unwrap().push(u.clone());
    }

    let start: V = vertices.iter().next().unwrap().clone();
    let mut seen: BTreeSet<V> = BTreeSet::new();
    seen.insert(start.clone());
    let mut stack: Vec<V> = Vec::new();
    stack.push(start);
    while let Some(current) = stack.pop() {
        let neighbours: Vec<V> = adjacency.get(&current).unwrap().clone();
        for neighbour in neighbours {
            if seen.insert(neighbour.clone()) {
                stack.push(neighbour);
            }
        }
    }
    seen.len() == vertices.len()
}

/// A connected graph on n vertices has at least n - 1 edges, and it is minimally connected exactly when it has
/// exactly n - 1, i.e. when it is a tree: with any extra edge there is a cycle, and an edge on a cycle can be
/// removed without disconnecting anything; with exactly n - 1 every edge is a bridge. So: count distinct edges,
/// require n - 1, then check connectivity with an iterative DFS.
///
/// `graph` is an adjacency list {vertex: neighbours} of an undirected graph (listing an edge from either
/// end or both is fine; duplicates are collapsed). A self-loop is an extra edge, so it makes the graph not
/// minimally connected. A graph with no vertices is treated as not connected.
///
/// Time Complexity: O(V + E)
/// Space Complexity: O(V + E)
pub fn is_minimally_connected<V: Clone + Ord>(graph: &BTreeMap<V, Vec<V>>) -> bool {
    let es = edge_set(graph);
    if es.vertices.is_empty() || es.edges.len() != es.vertices.len() - 1 {
        return false;
    }
    is_connected(&es.vertices, &es.edges)
}

/// The same check for a symmetric 0/1 adjacency matrix.
pub fn is_minimally_connected_matrix(matrix: &[Vec<i32>]) -> bool {
    let mut graph: BTreeMap<i32, Vec<i32>> = BTreeMap::new();
    for i in 0..matrix.len() {
        let mut neighbours: Vec<i32> = Vec::new();
        for j in 0..matrix[i].len() {
            if matrix[i][j] != 0 {
                neighbours.push(j as i32);
            }
        }
        graph.insert(i as i32, neighbours);
    }
    is_minimally_connected(&graph)
}

/// Oracle straight from the definition: connected, and removing any single edge disconnects it.
pub fn is_minimally_connected_by_definition<V: Clone + Ord>(graph: &BTreeMap<V, Vec<V>>) -> bool {
    let es = edge_set(graph);
    if !is_connected(&es.vertices, &es.edges) {
        return false;
    }
    for edge in es.edges.iter() {
        let mut without: BTreeSet<(V, V)> = es.edges.clone();
        without.remove(edge);
        if is_connected(&es.vertices, &without) {
            return false;
        }
    }
    true
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        ((self.next_u64() >> 11) % (bound as u64)) as usize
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

/// Builds an integer fixture graph from (key, neighbour-list) pairs.
fn gi(pairs: Vec<(i32, Vec<i32>)>) -> BTreeMap<i32, Vec<i32>> {
    let mut m: BTreeMap<i32, Vec<i32>> = BTreeMap::new();
    for (k, v) in pairs {
        m.insert(k, v);
    }
    m
}

/// Builds a string fixture graph from (key, neighbour-list) pairs.
fn gs(pairs: Vec<(&str, Vec<&str>)>) -> BTreeMap<String, Vec<String>> {
    let mut m: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for (k, v) in pairs {
        let neighbours: Vec<String> = v.iter().map(|s| s.to_string()).collect();
        m.insert(k.to_string(), neighbours);
    }
    m
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut names: Vec<String> = Vec::new();
    let mut results: Vec<bool> = Vec::new();
    let mut expecteds: Vec<bool> = Vec::new();

    names.push("binary tree".to_string());
    results.push(is_minimally_connected(&gi(vec![
        (1, vec![2, 3]),
        (2, vec![4, 5]),
        (3, vec![]),
        (4, vec![]),
        (5, vec![]),
    ])));
    expecteds.push(true);
    names.push("path".to_string());
    results.push(is_minimally_connected(&gs(vec![("a", vec!["b"]), ("b", vec!["c"])])));
    expecteds.push(true);
    names.push("triangle (cycle)".to_string());
    results.push(is_minimally_connected(&gi(vec![(1, vec![2, 3]), (2, vec![3])])));
    expecteds.push(false);
    names.push("disconnected".to_string());
    results.push(is_minimally_connected(&gi(vec![(1, vec![2]), (3, vec![4])])));
    expecteds.push(false);
    names.push("single vertex".to_string());
    results.push(is_minimally_connected(&gi(vec![(1, vec![])])));
    expecteds.push(true);
    names.push("two isolated vertices".to_string());
    results.push(is_minimally_connected(&gi(vec![(1, vec![]), (2, vec![])])));
    expecteds.push(false);
    names.push("empty graph".to_string());
    results.push(is_minimally_connected(&gi(vec![])));
    expecteds.push(false);
    names.push("cycle plus a tail".to_string());
    results.push(is_minimally_connected(&gi(vec![(1, vec![2]), (2, vec![3]), (3, vec![1, 4])])));
    expecteds.push(false);
    names.push("edge listed from both ends".to_string());
    results.push(is_minimally_connected(&gi(vec![(1, vec![2]), (2, vec![1])])));
    expecteds.push(true);
    names.push("self-loop on a single vertex".to_string());
    results.push(is_minimally_connected(&gi(vec![(1, vec![1])])));
    expecteds.push(false);
    names.push("connected with a cycle but n-1 edges is impossible; 4-cycle".to_string());
    results.push(is_minimally_connected(&gi(vec![
        (1, vec![2]),
        (2, vec![3]),
        (3, vec![4]),
        (4, vec![1]),
    ])));
    expecteds.push(false);

    for i in 0..names.len() {
        t.check(
            (i + 1) as u32,
            results[i] == expecteds[i],
            &format!("{} | Expected: {}, Got: {}", names[i], expecteds[i], results[i]),
        );
    }

    let mut test_number: u32 = (names.len() + 1) as u32;
    let matrix_tree: Vec<Vec<i32>> = vec![vec![0, 1, 0], vec![1, 0, 1], vec![0, 1, 0]];
    let matrix_cycle: Vec<Vec<i32>> = vec![vec![0, 1, 1], vec![1, 0, 1], vec![1, 1, 0]];
    t.check(
        test_number,
        is_minimally_connected_matrix(&matrix_tree) && !is_minimally_connected_matrix(&matrix_cycle),
        "adjacency matrix: path is minimal, triangle is not",
    );

    test_number += 1;
    let mut rng = Rng(5);
    let mut disagreements: Vec<BTreeMap<i32, Vec<i32>>> = Vec::new();
    let mut seen: BTreeSet<bool> = BTreeSet::new();
    for _round in 0..600 {
        let n: usize = 1 + rng.next_int(6);
        let mut graph: BTreeMap<i32, Vec<i32>> = BTreeMap::new();
        for v in 0..n {
            graph.insert(v as i32, Vec::new());
        }
        for u in 0..n {
            for v in (u + 1)..n {
                if rng.next_f64() < 0.35 {
                    graph.get_mut(&(u as i32)).unwrap().push(v as i32);
                }
            }
        }
        let fast = is_minimally_connected(&graph);
        seen.insert(fast);
        if fast != is_minimally_connected_by_definition(&graph) {
            disagreements.push(graph.clone());
        }
    }
    let shown = std::cmp::min(2, disagreements.len());
    t.check(
        test_number,
        disagreements.is_empty() && seen.len() == 2,
        &format!(
            "600 seeded random graphs match the remove-any-edge definition (both outcomes occur) | Bad: {:?}, outcomes: {:?}",
            &disagreements[0..shown],
            seen
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
