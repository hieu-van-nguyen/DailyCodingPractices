// This problem was asked by Pandora.
//
// Given an undirected graph, determine if it contains a cycle.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet};
use std::hash::Hash;

/// An undirected edge between two vertices (u == v is a self-loop).
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct Edge<V> {
    pub u: V,
    pub v: V,
}

impl<V> Edge<V> {
    pub fn new(u: V, v: V) -> Edge<V> {
        Edge { u: u, v: v }
    }
}

const NO_EDGE: usize = usize::MAX;

/// Returns the dense id of a vertex, registering it (and an empty adjacency list) on first sight.
fn vertex_id<V: Clone + Eq + Hash>(
    ids: &mut HashMap<V, usize>,
    adjacency: &mut Vec<Vec<(usize, usize)>>,
    vertex: &V,
) -> usize {
    if let Some(&id) = ids.get(vertex) {
        return id;
    }
    let id = adjacency.len();
    ids.insert(vertex.clone(), id);
    adjacency.push(Vec::new());
    id
}

/// Iterative depth-first search over an edge list. Walking from a vertex, any edge that leads to an
/// already-visited vertex, other than the very edge we arrived by, closes a cycle. Edges are identified by
/// their position in the list rather than by their endpoints, so that
/// - two parallel edges between the same vertices ARE a cycle (the second is a different edge from the one
///   arrived by), and
/// - a self-loop (u, u) IS a cycle.
///
/// Each connected component is searched separately.
///
/// (The graph is given as edges rather than an adjacency list, because an adjacency list cannot tell one
/// friendship listed twice from two real parallel edges. `edges_from_adjacency` converts a symmetric
/// adjacency list, treating a repeated pair as one edge.)
///
/// Time Complexity: O(V + E)
/// Space Complexity: O(V + E)
pub fn has_cycle<V: Clone + Eq + Hash>(edges: &[Edge<V>]) -> bool {
    let mut ids: HashMap<V, usize> = HashMap::new();
    // adjacency[vertex] = list of (neighbour, edge index)
    let mut adjacency: Vec<Vec<(usize, usize)>> = Vec::new();
    for (index, edge) in edges.iter().enumerate() {
        if edge.u == edge.v {
            return true;
        }
        let a = vertex_id(&mut ids, &mut adjacency, &edge.u);
        let b = vertex_id(&mut ids, &mut adjacency, &edge.v);
        adjacency[a].push((b, index));
        adjacency[b].push((a, index));
    }

    let n = adjacency.len();
    let mut visited: Vec<bool> = vec![false; n];
    for root in 0..n {
        if visited[root] {
            continue;
        }
        visited[root] = true;
        // (vertex, edge used to reach it)
        let mut stack: Vec<(usize, usize)> = Vec::new();
        stack.push((root, NO_EDGE));
        while let Some((vertex, arrival)) = stack.pop() {
            for &(to, edge_index) in adjacency[vertex].iter() {
                if edge_index == arrival {
                    continue;
                }
                if visited[to] {
                    return true;
                }
                visited[to] = true;
                stack.push((to, edge_index));
            }
        }
    }
    false
}

/// Turns a list of (vertex, neighbours) entries into an edge list. In an undirected graph every edge appears at
/// both ends (u lists v and v lists u), so the mirrored entries collapse into one edge: between two different
/// vertices the multiplicity is the larger of the two directed counts (listing a pair twice from the same
/// side means two parallel edges). A vertex listing itself is a self-loop, once per listing.
pub fn edges_from_adjacency<V: Clone + Eq + Hash>(graph: &[(V, Vec<V>)]) -> Vec<Edge<V>> {
    let mut ids: HashMap<V, usize> = HashMap::new();
    let mut vertices: Vec<V> = Vec::new();
    // Directed pair counts, kept in first-seen order.
    let mut counts: HashMap<(usize, usize), usize> = HashMap::new();
    let mut order: Vec<(usize, usize)> = Vec::new();
    for entry in graph.iter() {
        let key = &entry.0;
        for neighbour in entry.1.iter() {
            let a = id_of(&mut ids, &mut vertices, key);
            let b = id_of(&mut ids, &mut vertices, neighbour);
            let pair = (a, b);
            if let Some(c) = counts.get_mut(&pair) {
                *c += 1;
            } else {
                counts.insert(pair, 1);
                order.push(pair);
            }
        }
    }

    let mut edges: Vec<Edge<V>> = Vec::new();
    let mut done: HashSet<(usize, usize)> = HashSet::new();
    for &(a, b) in order.iter() {
        let count: usize = counts[&(a, b)];
        if a == b {
            for _ in 0..count {
                edges.push(Edge::new(vertices[a].clone(), vertices[b].clone()));
            }
            continue;
        }
        let unordered = if a < b { (a, b) } else { (b, a) };
        if !done.insert(unordered) {
            continue;
        }
        let reverse: usize = match counts.get(&(b, a)) {
            Some(&c) => c,
            None => 0,
        };
        let multiplicity = if count > reverse { count } else { reverse };
        for _ in 0..multiplicity {
            edges.push(Edge::new(vertices[a].clone(), vertices[b].clone()));
        }
    }
    edges
}

fn id_of<V: Clone + Eq + Hash>(ids: &mut HashMap<V, usize>, vertices: &mut Vec<V>, vertex: &V) -> usize {
    if let Some(&id) = ids.get(vertex) {
        return id;
    }
    let id = vertices.len();
    ids.insert(vertex.clone(), id);
    vertices.push(vertex.clone());
    id
}

/// Independent oracle: a graph is a forest exactly when E = V - C (edges = vertices - components); any extra
/// edge, including a parallel edge or a self-loop, means a cycle. Components come from union-find.
pub fn has_cycle_by_counting<V: Clone + Eq + Hash>(edges: &[Edge<V>]) -> bool {
    let mut ids: HashMap<V, usize> = HashMap::new();
    let mut vertices: Vec<V> = Vec::new();
    let mut parent: Vec<usize> = Vec::new();
    for edge in edges.iter() {
        let a = id_of(&mut ids, &mut vertices, &edge.u);
        let b = id_of(&mut ids, &mut vertices, &edge.v);
        while parent.len() < vertices.len() {
            let next = parent.len();
            parent.push(next);
        }
        let root_u = find(&mut parent, a);
        let root_v = find(&mut parent, b);
        parent[root_u] = root_v;
    }
    let vertex_count = vertices.len();
    let mut roots: HashSet<usize> = HashSet::new();
    for v in 0..vertex_count {
        let r = find(&mut parent, v);
        roots.insert(r);
    }
    edges.len() > vertex_count - roots.len()
}

fn find(parent: &mut Vec<usize>, start: usize) -> usize {
    let mut v = start;
    while parent[v] != v {
        let grandparent = parent[parent[v]];
        parent[v] = grandparent;
        v = parent[v];
    }
    v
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

    fn expect(&mut self, number: u32, name: &str, result: bool, expected: bool) {
        self.check(
            number,
            result == expected,
            &format!("{} | Expected: {}, Got: {}", name, expected, result),
        );
    }
}

/// Edge list from flat pairs: ints(&[1, 2, 2, 3]) is [(1, 2), (2, 3)].
fn ints(flat: &[i32]) -> Vec<Edge<i32>> {
    let mut edges: Vec<Edge<i32>> = Vec::new();
    let mut i = 0;
    while i + 1 < flat.len() {
        edges.push(Edge::new(flat[i], flat[i + 1]));
        i += 2;
    }
    edges
}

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
}

fn main() {
    let mut t = Tester { failures: 0 };

    t.expect(1, "empty graph", has_cycle(&ints(&[])), false);
    t.expect(2, "single edge", has_cycle(&ints(&[1, 2])), false);
    t.expect(3, "path", has_cycle(&ints(&[1, 2, 2, 3, 3, 4])), false);
    t.expect(4, "triangle", has_cycle(&ints(&[1, 2, 2, 3, 3, 1])), true);
    t.expect(5, "tree", has_cycle(&ints(&[1, 2, 1, 3, 2, 4, 2, 5])), false);
    t.expect(6, "tree plus one edge", has_cycle(&ints(&[1, 2, 1, 3, 2, 4, 2, 5, 4, 5])), true);
    t.expect(7, "self-loop", has_cycle(&ints(&[1, 1])), true);
    t.expect(8, "parallel edges", has_cycle(&ints(&[1, 2, 1, 2])), true);
    t.expect(9, "cycle in the second component", has_cycle(&ints(&[1, 2, 3, 4, 4, 5, 5, 3])), true);
    t.expect(10, "two separate trees", has_cycle(&ints(&[1, 2, 3, 4])), false);
    let square: Vec<Edge<char>> = vec![
        Edge::new('a', 'b'),
        Edge::new('b', 'c'),
        Edge::new('c', 'd'),
        Edge::new('d', 'a'),
    ];
    t.expect(11, "a 4-cycle", has_cycle(&square), true);
    t.expect(12, "reversed duplicate of the same pair", has_cycle(&ints(&[1, 2, 2, 1])), true);

    let mirrored: Vec<(i32, Vec<i32>)> = vec![
        (0, vec![1, 2]),
        (1, vec![0, 3]),
        (2, vec![0]),
        (3, vec![1]),
    ];
    let cyclic: Vec<(i32, Vec<i32>)> = vec![
        (0, vec![1, 2]),
        (1, vec![0, 2]),
        (2, vec![0, 1]),
    ];
    let adjacency_ok = !has_cycle(&edges_from_adjacency(&mirrored))
        && has_cycle(&edges_from_adjacency(&cyclic))
        && edges_from_adjacency(&mirrored).len() == 3
        && edges_from_adjacency(&cyclic).len() == 3;
    t.check(
        13,
        adjacency_ok,
        "adjacency-list input: mirrored entries are one edge (a tree is acyclic), a triangle is a cycle",
    );

    let mut rng = Rng(103);
    let mut bad: u32 = 0;
    let mut cyclic_count: u32 = 0;
    let mut acyclic_count: u32 = 0;
    let mut first_bad = String::new();
    for _round in 0..1500 {
        let n: usize = 1 + rng.next_int(8);
        let count: usize = rng.next_int(9);
        let mut edges: Vec<Edge<i32>> = Vec::new();
        for _i in 0..count {
            let a = rng.next_int(n) as i32;
            let b = rng.next_int(n) as i32;
            edges.push(Edge::new(a, b));
        }
        let result = has_cycle(&edges);
        if result {
            cyclic_count += 1;
        } else {
            acyclic_count += 1;
        }
        if result != has_cycle_by_counting(&edges) {
            if bad == 0 {
                first_bad = format!("{:?}", edges);
            }
            bad += 1;
        }
    }
    t.check(
        14,
        bad == 0 && cyclic_count > 100 && acyclic_count > 100,
        &format!(
            "1500 seeded random multigraphs match the E > V - C oracle ({} cyclic, {} acyclic) | Bad: {} {}",
            cyclic_count, acyclic_count, bad, first_bad
        ),
    );

    let mut path: Vec<Edge<i32>> = Vec::new();
    for i in 0..100_000 {
        path.push(Edge::new(i, i + 1));
    }
    let path_acyclic = !has_cycle(&path);
    let mut ring: Vec<Edge<i32>> = path.clone();
    ring.push(Edge::new(100_000, 0));
    t.check(
        15,
        path_acyclic && has_cycle(&ring),
        "a 100000-edge path, then closed into a ring (no recursion)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
