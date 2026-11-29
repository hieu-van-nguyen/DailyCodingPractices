// This problem was asked by Mozilla.
//
// A bridge in a connected (undirected) graph is an edge that, if removed,
// causes the graph to become disconnected. Find all the bridges in a graph

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, HashMap};
use std::fmt;

/// An undirected edge between two vertices (Python: a (u, v) tuple).
#[derive(Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct Edge<V> {
    pub u: V,
    pub v: V,
}

impl<V: fmt::Debug> fmt::Debug for Edge<V> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "({:?}, {:?})", self.u, self.v)
    }
}

impl<V: Ord + Clone> Edge<V> {
    pub fn new(u: V, v: V) -> Edge<V> {
        Edge { u, v }
    }

    /// The same edge written as (smaller, larger).
    pub fn ordered(&self) -> Edge<V> {
        if self.u <= self.v {
            self.clone()
        } else {
            Edge { u: self.v.clone(), v: self.u.clone() }
        }
    }
}

/// Tarjan's bridge-finding algorithm with a depth-first search that records, for every vertex v, its
/// discovery time and `low[v]`: the earliest discovery time reachable from v's subtree using tree edges
/// and at most one back edge. A tree edge (parent, v) is a bridge exactly when low[v] > discovery[parent],
/// i.e. nothing in v's subtree can reach parent or above except through that edge. Edges are tracked by
/// their position in the input, so two parallel edges between the same pair are correctly not bridges (the
/// second one is a way around the first), and self-loops are ignored. The DFS uses an explicit stack, so
/// long paths cannot overflow the call stack.
///
/// `edges` is a slice of undirected edges. The graph need not be connected: bridges are reported for
/// every component. The result is a sorted list of edges written (smaller, larger).
///
/// Time Complexity: O(V + E)
/// Space Complexity: O(V + E)
pub fn find_bridges<V: Ord + Clone>(edges: &[Edge<V>]) -> Vec<Edge<V>> {
    let mut id: BTreeMap<V, usize> = BTreeMap::new();
    let mut names: Vec<V> = Vec::new();
    // per vertex: (neighbour, edge index)
    let mut adjacency: Vec<Vec<(usize, usize)>> = Vec::new();
    for index in 0..edges.len() {
        let edge = &edges[index];
        let u: usize = vertex_id(&edge.u, &mut id, &mut names, &mut adjacency);
        let v: usize = vertex_id(&edge.v, &mut id, &mut names, &mut adjacency);
        if u != v {
            adjacency[u].push((v, index));
            adjacency[v].push((u, index));
        }
    }

    let n: usize = names.len();
    let mut discovery: Vec<i64> = vec![-1; n];
    let mut low: Vec<i64> = vec![0; n];
    let mut bridges: Vec<Edge<V>> = Vec::new();
    let mut clock: i64 = 0;

    let none_edge: usize = usize::MAX;
    let mut stack_vertex: Vec<usize> = vec![0; n];
    let mut stack_arrival_edge: Vec<usize> = vec![none_edge; n];
    // next neighbour to look at (the "iterator")
    let mut stack_position: Vec<usize> = vec![0; n];

    for root in 0..n {
        if discovery[root] != -1 {
            continue;
        }
        discovery[root] = clock;
        low[root] = clock;
        clock += 1;
        stack_vertex[0] = root;
        stack_arrival_edge[0] = none_edge;
        stack_position[0] = 0;
        let mut top: usize = 1;
        while top > 0 {
            let vertex: usize = stack_vertex[top - 1];
            let arrival_edge: usize = stack_arrival_edge[top - 1];
            let mut advanced = false;
            while stack_position[top - 1] < adjacency[vertex].len() {
                let (neighbour, edge_index) = adjacency[vertex][stack_position[top - 1]];
                stack_position[top - 1] += 1;
                if edge_index == arrival_edge {
                    continue;
                }
                if discovery[neighbour] != -1 {
                    // a back edge
                    if discovery[neighbour] < low[vertex] {
                        low[vertex] = discovery[neighbour];
                    }
                } else {
                    discovery[neighbour] = clock;
                    low[neighbour] = clock;
                    clock += 1;
                    stack_vertex[top] = neighbour;
                    stack_arrival_edge[top] = edge_index;
                    stack_position[top] = 0;
                    top += 1;
                    advanced = true;
                    break;
                }
            }
            if advanced {
                continue;
            }
            top -= 1;
            if top > 0 {
                let parent: usize = stack_vertex[top - 1];
                if low[vertex] < low[parent] {
                    low[parent] = low[vertex];
                }
                if low[vertex] > discovery[parent] {
                    let bridge: Edge<V> = Edge { u: names[parent].clone(), v: names[vertex].clone() };
                    bridges.push(bridge.ordered());
                }
            }
        }
    }
    bridges.sort();
    bridges
}

fn vertex_id<V: Ord + Clone>(
    vertex: &V,
    id: &mut BTreeMap<V, usize>,
    names: &mut Vec<V>,
    adjacency: &mut Vec<Vec<(usize, usize)>>,
) -> usize {
    if let Some(existing) = id.get(vertex) {
        return *existing;
    }
    let created: usize = names.len();
    id.insert(vertex.clone(), created);
    names.push(vertex.clone());
    adjacency.push(Vec::new());
    created
}

/// Number of connected components over the vertices of `all`, using only the edges of `used`.
fn components<V: Ord + Clone>(all: &[Edge<V>], used: &[Edge<V>]) -> usize {
    let mut index: BTreeMap<V, usize> = BTreeMap::new();
    for edge in all.iter() {
        let size_u: usize = index.len();
        index.entry(edge.u.clone()).or_insert(size_u);
        let size_v: usize = index.len();
        index.entry(edge.v.clone()).or_insert(size_v);
    }
    let mut parent: Vec<usize> = Vec::new();
    for i in 0..index.len() {
        parent.push(i);
    }
    for edge in used.iter() {
        let a: usize = *index.get(&edge.u).unwrap();
        let b: usize = *index.get(&edge.v).unwrap();
        let root_a: usize = find(&mut parent, a);
        let root_b: usize = find(&mut parent, b);
        parent[root_a] = root_b;
    }
    let mut count: usize = 0;
    for i in 0..parent.len() {
        if find(&mut parent, i) == i {
            count += 1;
        }
    }
    count
}

fn find(parent: &mut Vec<usize>, start: usize) -> usize {
    let mut v: usize = start;
    while parent[v] != v {
        let grand: usize = parent[parent[v]];
        parent[v] = grand;
        v = parent[v];
    }
    v
}

/// Independent oracle: an edge is a bridge if deleting it increases the number of connected components.
pub fn find_bridges_by_removal<V: Ord + Clone>(edges: &[Edge<V>]) -> Vec<Edge<V>> {
    let base: usize = components(edges, edges);
    let mut result: Vec<Edge<V>> = Vec::new();
    for i in 0..edges.len() {
        let edge = &edges[i];
        if edge.u == edge.v {
            continue;
        }
        let mut without: Vec<Edge<V>> = Vec::new();
        for j in 0..edges.len() {
            if j != i {
                without.push(edges[j].clone());
            }
        }
        if components(edges, &without) > base {
            result.push(edge.ordered());
        }
    }
    result.sort();
    result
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

/// edges_of(&[1, 2, 2, 3]) is the edge list [(1, 2), (2, 3)].
fn edges_of<V: Ord + Clone>(endpoints: &[V]) -> Vec<Edge<V>> {
    let mut result: Vec<Edge<V>> = Vec::new();
    let mut i: usize = 0;
    while i + 1 < endpoints.len() {
        result.push(Edge { u: endpoints[i].clone(), v: endpoints[i + 1].clone() });
        i += 2;
    }
    result
}

fn run_case(t: &mut Tester, number: u32, name: &str, edges: Vec<Edge<i32>>, expected: Vec<Edge<i32>>) {
    let result: Vec<Edge<i32>> = find_bridges(&edges);
    t.check(
        number,
        result == expected,
        &format!("{} | Expected: {:?}, Got: {:?}", name, expected, result),
    );
}

fn main() {
    let mut t = Tester { failures: 0 };

    let path_letters: Vec<Edge<&str>> = edges_of(&["A", "B", "B", "C"]);
    let letter_result: Vec<Edge<&str>> = find_bridges(&path_letters);
    t.check(
        1,
        letter_result == path_letters,
        &format!(
            "path A-B-C: every edge is a bridge | Expected: {:?}, Got: {:?}",
            path_letters, letter_result
        ),
    );
    run_case(&mut t, 2, "triangle: no bridges", edges_of(&[1, 2, 2, 3, 3, 1]), edges_of(&[]));
    run_case(&mut t, 3, "triangle with a tail", edges_of(&[1, 2, 2, 3, 3, 1, 3, 4]), edges_of(&[3, 4]));
    run_case(
        &mut t,
        4,
        "two triangles joined by one edge",
        edges_of(&[1, 2, 2, 3, 3, 1, 3, 4, 4, 5, 5, 6, 6, 4]),
        edges_of(&[3, 4]),
    );
    run_case(
        &mut t,
        5,
        "a tree: all edges",
        edges_of(&[1, 2, 1, 3, 3, 4, 3, 5]),
        edges_of(&[1, 2, 1, 3, 3, 4, 3, 5]),
    );
    run_case(&mut t, 6, "parallel edges are not bridges", edges_of(&[1, 2, 1, 2, 2, 3]), edges_of(&[2, 3]));
    run_case(&mut t, 7, "self-loops are ignored", edges_of(&[1, 1, 1, 2]), edges_of(&[1, 2]));
    run_case(&mut t, 8, "empty graph", edges_of(&[]), edges_of(&[]));
    run_case(&mut t, 9, "two components", edges_of(&[1, 2, 3, 4, 4, 5, 5, 3]), edges_of(&[1, 2]));
    run_case(
        &mut t,
        10,
        "square with a diagonal: none",
        edges_of(&[1, 2, 2, 3, 3, 4, 4, 1, 1, 3]),
        edges_of(&[]),
    );

    let mut path: Vec<Edge<i32>> = Vec::new();
    for i in 0..5000 {
        path.push(Edge { u: i, v: i + 1 });
    }
    t.check(11, find_bridges(&path) == path, "a 5000-edge path is handled without recursion");

    let mut rng = Rng::new(92);
    let mut bad: Vec<Vec<Edge<i32>>> = Vec::new();
    let mut with_bridges: u32 = 0;
    let mut without: u32 = 0;
    for _round in 0..500 {
        let n: usize = 1 + rng.next_int(8);
        let mut graph: Vec<Edge<i32>> = Vec::new();
        let count: usize = rng.next_int(13);
        for _i in 0..count {
            let a: i32 = rng.next_int(n) as i32;
            let b: i32 = rng.next_int(n) as i32;
            graph.push(Edge { u: a, v: b });
        }
        let result: Vec<Edge<i32>> = find_bridges(&graph);
        if result.is_empty() {
            without += 1;
        } else {
            with_bridges += 1;
        }
        if result != find_bridges_by_removal(&graph) {
            bad.push(graph);
        }
    }
    let ok: bool = bad.is_empty() && with_bridges > 50 && without > 50;
    let first_bad: String = if bad.is_empty() { "[]".to_string() } else { format!("{:?}", bad[0]) };
    t.check(
        12,
        ok,
        &format!(
            "500 seeded random multigraphs match 'remove each edge and count components' ({} with bridges, {} without) | Bad: {}",
            with_bridges, without, first_bad
        ),
    );

    let reversed: Vec<Edge<i32>> = edges_of(&[2, 1, 3, 2]);
    t.check(
        13,
        find_bridges(&reversed) == edges_of(&[1, 2, 2, 3]),
        "edges given as (larger, smaller) are reported as (smaller, larger)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
