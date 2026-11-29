// This problem was asked by Dropbox.
//
// Given an undirected graph G, check whether it is bipartite. Recall that a
// graph is bipartite if its vertices can be divided into two independent
// sets, U and V, such that no edge connects vertices of the same set
//
// (In Rust the graph is an ordered list of (vertex, neighbours) rows.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, VecDeque};
use std::hash::Hash;

/// Returns the dense id of `v`, registering it (with an empty adjacency list) on first sight.
fn vertex_id<V: Clone + Eq + Hash>(
    index: &mut HashMap<V, usize>,
    adjacency: &mut Vec<Vec<usize>>,
    v: &V,
) -> usize {
    if let Some(&i) = index.get(v) {
        return i;
    }
    let i = adjacency.len();
    index.insert(v.clone(), i);
    adjacency.push(Vec::new());
    i
}

/// Two-colour the graph with BFS. Colour a start vertex 0, give every neighbour the opposite colour, and fail
/// on an edge whose ends already share a colour, which exposes an odd cycle. Run from every uncoloured vertex
/// so that disconnected graphs are handled; each component is checked on its own. A self-loop joins a vertex
/// to itself and so is never bipartite.
///
/// `graph` is an adjacency list (vertex, neighbours). An edge may be listed from one end only;
/// vertices that appear only as neighbours are included. The empty graph is bipartite.
///
/// Time Complexity: O(V + E)
/// Space Complexity: O(V + E)
pub fn is_bipartite<V: Clone + Eq + Hash>(graph: &[(V, Vec<V>)]) -> bool {
    let mut index: HashMap<V, usize> = HashMap::new();
    let mut adjacency: Vec<Vec<usize>> = Vec::new();
    for (u, neighbours) in graph.iter() {
        let ui = vertex_id(&mut index, &mut adjacency, u);
        for v in neighbours.iter() {
            let vi = vertex_id(&mut index, &mut adjacency, v);
            adjacency[ui].push(vi);
            adjacency[vi].push(ui);
        }
    }

    let n = adjacency.len();
    let mut colour: Vec<i32> = vec![-1; n];
    for start in 0..n {
        if colour[start] != -1 {
            continue;
        }
        colour[start] = 0;
        let mut queue: VecDeque<usize> = VecDeque::new();
        queue.push_back(start);
        while let Some(u) = queue.pop_front() {
            for &v in adjacency[u].iter() {
                if colour[v] == -1 {
                    colour[v] = 1 - colour[u];
                    queue.push_back(v);
                } else if colour[v] == colour[u] {
                    return false;
                }
            }
        }
    }
    true
}

/// Independent oracle: try every assignment of the vertices to two sets (a bitmask over the vertices, so at
/// most 62 vertices). Returns Err when there are more than 62 vertices.
pub fn is_bipartite_brute_force<V: Clone + Eq + Hash>(graph: &[(V, Vec<V>)]) -> Result<bool, String> {
    let mut index: HashMap<V, usize> = HashMap::new();
    let mut count: usize = 0;
    for (u, neighbours) in graph.iter() {
        if !index.contains_key(u) {
            index.insert(u.clone(), count);
            count += 1;
        }
        for v in neighbours.iter() {
            if !index.contains_key(v) {
                index.insert(v.clone(), count);
                count += 1;
            }
        }
    }
    if count > 62 {
        return Err("the brute force supports at most 62 vertices".to_string());
    }
    let mut edges: Vec<(usize, usize)> = Vec::new();
    for (u, neighbours) in graph.iter() {
        let ui: usize = index[u];
        for v in neighbours.iter() {
            let vi: usize = index[v];
            edges.push((ui, vi));
        }
    }
    let limit: u64 = 1u64 << count;
    let mut assignment: u64 = 0;
    while assignment < limit {
        let mut ok = true;
        for &(a, b) in edges.iter() {
            if ((assignment >> a) & 1) == ((assignment >> b) & 1) {
                ok = false;
                break;
            }
        }
        if ok {
            return Ok(true);
        }
        assignment += 1;
    }
    Ok(false)
}

// --- Test Suite ---

/// Small seeded generator (splitmix64) standing in for java.util.Random.
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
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

/// A row {vertex, neighbour, neighbour, ...}; a row holding only a vertex has no neighbours.
fn row(values: &[&str]) -> Vec<String> {
    let mut result: Vec<String> = Vec::new();
    for v in values.iter() {
        result.push(v.to_string());
    }
    result
}

/// Builds a graph from rows (the Java vertices 1, 2, ... and "a", "b" are all strings here).
fn graph_of(rows: Vec<Vec<String>>) -> Vec<(String, Vec<String>)> {
    let mut graph: Vec<(String, Vec<String>)> = Vec::new();
    for r in rows.iter() {
        let neighbours: Vec<String> = r[1..].to_vec();
        graph.push((r[0].clone(), neighbours));
    }
    graph
}

fn main() {
    let mut t = Tester { failures: 0 };

    let names: [&str; 14] = [
        "empty graph",
        "single vertex",
        "one edge",
        "path",
        "even cycle (square)",
        "odd cycle (triangle)",
        "pentagon",
        "tree",
        "complete bipartite K2,3",
        "disconnected: square plus triangle",
        "disconnected, both bipartite",
        "self-loop",
        "edge listed from both ends",
        "odd cycle only found from the far end",
    ];
    let graphs: Vec<Vec<(String, Vec<String>)>> = vec![
        graph_of(Vec::new()),
        graph_of(vec![row(&["1"])]),
        graph_of(vec![row(&["1", "2"])]),
        graph_of(vec![row(&["1", "2"]), row(&["2", "3"]), row(&["3", "4"])]),
        graph_of(vec![row(&["1", "2"]), row(&["2", "3"]), row(&["3", "4"]), row(&["4", "1"])]),
        graph_of(vec![row(&["1", "2"]), row(&["2", "3"]), row(&["3", "1"])]),
        graph_of(vec![
            row(&["1", "2"]),
            row(&["2", "3"]),
            row(&["3", "4"]),
            row(&["4", "5"]),
            row(&["5", "1"]),
        ]),
        graph_of(vec![row(&["1", "2", "3"]), row(&["2", "4", "5"]), row(&["3", "6"])]),
        graph_of(vec![row(&["a", "1", "2", "3"]), row(&["b", "1", "2", "3"])]),
        graph_of(vec![
            row(&["1", "2"]),
            row(&["2", "3"]),
            row(&["3", "4"]),
            row(&["4", "1"]),
            row(&["5", "6"]),
            row(&["6", "7"]),
            row(&["7", "5"]),
        ]),
        graph_of(vec![row(&["1", "2"]), row(&["3", "4"])]),
        graph_of(vec![row(&["1", "1"])]),
        graph_of(vec![row(&["1", "2"]), row(&["2", "1"])]),
        graph_of(vec![row(&["1"]), row(&["2", "3"]), row(&["3", "4"]), row(&["4", "2"])]),
    ];
    let expected: [bool; 14] = [
        true, true, true, true, true, false, false, true, true, false, true, false, true, false,
    ];

    let mut number: u32 = 0;
    for i in 0..names.len() {
        number += 1;
        let result = is_bipartite(&graphs[i]);
        t.check(
            number,
            result == expected[i],
            &format!("{} | Expected: {}, Got: {}", names[i], expected[i], result),
        );
    }

    number += 1;
    let mut rng = Rng(33);
    let mut bad: u32 = 0;
    let mut saw_true = false;
    let mut saw_false = false;
    for _round in 0..400 {
        let n = rng.next_int(8) as usize;
        let mut graph: Vec<(i32, Vec<i32>)> = Vec::new();
        for v in 0..n {
            graph.push((v as i32, Vec::new()));
        }
        for u in 0..n {
            for v in u..n {
                if rng.next_f64() < 0.25 {
                    graph[u].1.push(v as i32);
                }
            }
        }
        let result = is_bipartite(&graph);
        saw_true |= result;
        saw_false |= !result;
        let oracle = is_bipartite_brute_force(&graph).unwrap();
        if result != oracle {
            bad += 1;
        }
    }
    let ok = bad == 0 && saw_true && saw_false;
    t.check(
        number,
        ok,
        &format!(
            "400 seeded random graphs match the two-set brute force (both outcomes occur) | Bad: {}",
            bad
        ),
    );

    // Extra: a long path (BFS is iterative, so no deep recursion) and the same path closed into an odd cycle.
    number += 1;
    let mut path: Vec<(i32, Vec<i32>)> = Vec::new();
    for v in 0..200_000i32 {
        path.push((v, vec![v + 1]));
    }
    let path_ok = is_bipartite(&path);
    path[199_999].1[0] = 0; // close 0 - 1 - ... - 199999 - 0: 200000 vertices, an even cycle
    let even_cycle = is_bipartite(&path);
    path[199_999].1[0] = 1; // 1 - ... - 199999 - 1: 199999 vertices, an odd cycle
    let odd_cycle = is_bipartite(&path);
    t.check(
        number,
        path_ok && even_cycle && !odd_cycle,
        "200000-vertex path / even cycle are bipartite, odd cycle is not",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
