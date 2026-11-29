// This problem was asked by Microsoft.
//
// Recall that the minimum spanning tree is the subset of edges of a tree
// that connect all its vertices with the smallest possible total edge
// weight. Given an undirected graph with weighted edges, compute the
// maximum weight spanning tree

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet};
use std::hash::Hash;

/// An undirected weighted edge (u, v, weight).
#[derive(Debug, Clone, PartialEq)]
pub struct Edge<V> {
    pub u: V,
    pub v: V,
    pub weight: i64,
}

/// The total weight and the chosen edges, in the order chosen (Python's (total_weight, chosen_edges) tuple).
#[derive(Debug, Clone)]
pub struct MstResult<V> {
    pub total: i64,
    pub chosen: Vec<Edge<V>>,
}

/// The distinct vertices of the graph, in first-seen order: the extra `vertices` first, then edge endpoints.
fn collect_vertices<V: Clone + Eq + Hash>(edges: &[Edge<V>], vertices: &[V]) -> Vec<V> {
    let mut seen: HashSet<V> = HashSet::new();
    let mut ordered: Vec<V> = Vec::new();
    for v in vertices.iter() {
        if seen.insert(v.clone()) {
            ordered.push(v.clone());
        }
    }
    for edge in edges.iter() {
        if seen.insert(edge.u.clone()) {
            ordered.push(edge.u.clone());
        }
        if seen.insert(edge.v.clone()) {
            ordered.push(edge.v.clone());
        }
    }
    ordered
}

/// Kruskal's algorithm run from the heaviest edge down: sort the edges by weight descending and keep an edge
/// exactly when it joins two groups not yet connected (tracked with a union-find structure), skipping edges that
/// would close a cycle. The same exchange argument that makes Kruskal optimal for minimum trees works for maximum
/// ones (it is the minimum spanning tree of the negated weights).
///
/// `edges` is a list of (u, v, weight); weights may be negative or equal, parallel edges and self-loops
/// are fine (loops are never chosen). `vertices` lists extra vertices that have no edges. Returns the total
/// weight and the chosen edges in the order chosen. A graph with one vertex yields (0, []). Returns `Err` if the
/// graph is disconnected, since no spanning tree exists. Weights are i64 and the total is accumulated with
/// `checked_add` (overflow is an `Err`, like Java's `Math.addExact`).
///
/// Time Complexity: O(E log E)
/// Space Complexity: O(V)
pub fn maximum_spanning_tree<V: Clone + Eq + Hash>(
    edges: &[Edge<V>],
    vertices: &[V],
) -> Result<MstResult<V>, String> {
    let all_vertices: Vec<V> = collect_vertices(edges, vertices);

    let mut parent: HashMap<V, V> = HashMap::new();
    for v in all_vertices.iter() {
        parent.insert(v.clone(), v.clone());
    }

    let mut sorted: Vec<Edge<V>> = edges.to_vec();
    sorted.sort_by(|a, b| b.weight.cmp(&a.weight)); // stable, heaviest first

    let mut chosen: Vec<Edge<V>> = Vec::new();
    let mut total: i64 = 0;
    for edge in sorted.iter() {
        let root_u = find(&mut parent, &edge.u);
        let root_v = find(&mut parent, &edge.v);
        if root_u != root_v {
            parent.insert(root_u, root_v);
            chosen.push(edge.clone());
            total = match total.checked_add(edge.weight) {
                Some(x) => x,
                None => return Err("integer overflow".to_string()),
            };
        }
    }

    let needed = if all_vertices.len() > 0 { all_vertices.len() - 1 } else { 0 };
    if chosen.len() != needed {
        return Err("graph is not connected, so it has no spanning tree".to_string());
    }
    Ok(MstResult { total, chosen })
}

fn find<V: Clone + Eq + Hash>(parent: &mut HashMap<V, V>, start: &V) -> V {
    let mut current: V = start.clone();
    loop {
        let p: V = parent.get(&current).unwrap().clone();
        if p == current {
            return current;
        }
        let grand: V = parent.get(&p).unwrap().clone();
        parent.insert(current.clone(), grand.clone()); // path halving
        current = grand;
    }
}

/// Independent oracle: try every set of V - 1 edges, keep those that connect everything.
pub fn maximum_spanning_tree_weight_brute_force<V: Clone + Eq + Hash>(
    edges: &[Edge<V>],
    vertices: &[V],
) -> Result<i64, String> {
    let all_vertices: Vec<V> = collect_vertices(edges, vertices);
    let n = all_vertices.len();
    if n <= 1 {
        return Ok(0);
    }
    let mut best: i64 = 0;
    let mut found: bool = false;
    let mut subset: Vec<usize> = Vec::new();
    combine(edges, n - 1, 0, &mut subset, &all_vertices, &mut best, &mut found);
    if !found {
        return Err("graph is not connected".to_string());
    }
    Ok(best)
}

fn combine<V: Clone + Eq + Hash>(
    edges: &[Edge<V>],
    size: usize,
    start: usize,
    subset: &mut Vec<usize>,
    vertices: &[V],
    best: &mut i64,
    found: &mut bool,
) {
    if subset.len() == size {
        let mut reached: HashSet<V> = HashSet::new();
        reached.insert(vertices[0].clone());
        let mut grew = true;
        while grew {
            grew = false;
            for &idx in subset.iter() {
                let e = &edges[idx];
                if reached.contains(&e.u) != reached.contains(&e.v) {
                    reached.insert(e.u.clone());
                    reached.insert(e.v.clone());
                    grew = true;
                }
            }
        }
        if reached.len() == vertices.len() {
            let mut weight: i64 = 0;
            for &idx in subset.iter() {
                weight += edges[idx].weight;
            }
            if !*found || weight > *best {
                *best = weight;
                *found = true;
            }
        }
        return;
    }
    for i in start..edges.len() {
        subset.push(i);
        combine(edges, size, i + 1, subset, vertices, best, found);
        subset.pop();
    }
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

fn e<V>(u: V, v: V, w: i64) -> Edge<V> {
    Edge { u, v, weight: w }
}

fn es(u: &str, v: &str, w: i64) -> Edge<String> {
    Edge { u: u.to_string(), v: v.to_string(), weight: w }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let no_strings: Vec<String> = Vec::new();
    let no_ints: Vec<i32> = Vec::new();

    let triangle: Vec<Edge<String>> = vec![es("a", "b", 1), es("b", "c", 2), es("a", "c", 3)];
    let (r_total, r_chosen) = match maximum_spanning_tree(&triangle, &no_strings) {
        Ok(r) => (r.total, r.chosen),
        Err(_) => (-1, Vec::new()),
    };
    t.check(
        1,
        r_total == 5 && r_chosen.len() == 2,
        &format!("triangle keeps the two heaviest edges | Expected: 5, Got: {}, {:?}", r_total, r_chosen),
    );

    let four: Vec<Edge<i32>> = vec![e(1, 2, 10), e(2, 3, 5), e(3, 4, 7), e(1, 4, 2), e(1, 3, 9)];
    let (ri_total, ri_chosen) = match maximum_spanning_tree(&four, &no_ints) {
        Ok(r) => (r.total, r.chosen),
        Err(_) => (-1, Vec::new()),
    };
    t.check(
        2,
        ri_total == 26,
        &format!("4 vertices: 10 + 9 + 7 | Expected: 26, Got: {}, {:?}", ri_total, ri_chosen),
    );

    let no_edges: Vec<Edge<String>> = Vec::new();
    let only_x: Vec<String> = vec!["x".to_string()];
    let (s_total, s_chosen) = match maximum_spanning_tree(&no_edges, &only_x) {
        Ok(r) => (r.total, r.chosen),
        Err(_) => (-1, vec![es("err", "err", 0)]),
    };
    t.check(3, s_total == 0 && s_chosen.is_empty(), "one vertex, no edges");

    let negatives: Vec<Edge<i32>> = vec![e(1, 2, -4), e(2, 3, -1), e(1, 3, -9)];
    let neg_total: i64 = match maximum_spanning_tree(&negatives, &no_ints) {
        Ok(r) => r.total,
        Err(_) => i64::MIN,
    };
    t.check(
        4,
        neg_total == -5,
        &format!("all weights negative: the least negative edges win | Expected: -5, Got: {}", neg_total),
    );

    let loops: Vec<Edge<i32>> = vec![e(1, 1, 100), e(1, 2, 3), e(1, 2, 8)];
    let (l_total, l_chosen) = match maximum_spanning_tree(&loops, &no_ints) {
        Ok(r) => (r.total, r.chosen),
        Err(_) => (-1, Vec::new()),
    };
    t.check(
        5,
        l_total == 8 && l_chosen == vec![e(1, 2, 8)],
        &format!("self-loops are ignored and the heavier parallel edge wins | Got: {}, {:?}", l_total, l_chosen),
    );

    let names: Vec<&str> = vec!["two components", "an isolated extra vertex"];
    let graph_edges: Vec<Vec<Edge<i32>>> = vec![vec![e(1, 2, 5), e(3, 4, 6)], vec![e(1, 2, 5)]];
    let graph_vertices: Vec<Vec<i32>> = vec![vec![], vec![9]];
    for i in 0..2 {
        match maximum_spanning_tree(&graph_edges[i], &graph_vertices[i]) {
            Ok(_) => t.check(
                (6 + i) as u32,
                false,
                &format!("{} | Expected: an error (Err)", names[i]),
            ),
            Err(_) => t.check(
                (6 + i) as u32,
                true,
                &format!("{} is rejected with Err", names[i]),
            ),
        }
    }

    let mut rng = Rng(53);
    let mut bad: u32 = 0;
    let mut tested: u32 = 0;
    let mut first_bad: Option<Vec<Edge<i32>>> = None;
    for _round in 0..300 {
        let n: usize = 1 + rng.next_int(6);
        let mut edges: Vec<Edge<i32>> = Vec::new();
        for u in 0..n {
            for v in (u + 1)..n {
                if rng.next_f64() < 0.6 {
                    let w: i64 = rng.next_int(15) as i64 - 5;
                    edges.push(e(u as i32, v as i32, w));
                }
            }
        }
        let mut vertices: Vec<i32> = Vec::new();
        for v in 0..n {
            vertices.push(v as i32);
        }
        let expected: i64 = match maximum_spanning_tree_weight_brute_force(&edges, &vertices) {
            Ok(x) => x,
            Err(_) => continue, // disconnected sample: covered by tests 6 and 7
        };
        tested += 1;
        let mut got_total: i64 = i64::MIN;
        let mut got_len: usize = 0;
        let mut sum: i64 = 0;
        if let Ok(got) = maximum_spanning_tree(&edges, &vertices) {
            got_total = got.total;
            got_len = got.chosen.len();
            for edge in got.chosen.iter() {
                sum += edge.weight;
            }
        }
        if got_total != expected || got_len != n - 1 || sum != got_total {
            bad += 1;
            if first_bad.is_none() {
                first_bad = Some(edges.clone());
            }
        }
    }
    t.check(
        8,
        bad == 0 && tested > 50,
        &format!("{} connected random graphs match the exhaustive best tree | Bad: {:?}", tested, first_bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
