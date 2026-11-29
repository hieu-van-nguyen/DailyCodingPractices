// This problem was asked by Twitter.
//
// A network consists of nodes labeled 0 to N. You are given a list of edges
// (a, b, t), describing the time t it takes for a message to be sent from
// node a to node b. Whenever a node receives a message, it immediately
// passes the message on to a neighboring node, if possible.
//
// Assuming all nodes are connected, determine how long it will take for
// every node to receive a message that begins at node 0.
//
// For example, given N = 5, and the following edges:
//
// edges = [
//     (0, 1, 5),
//     (0, 2, 3),
//     (0, 5, 4),
//     (1, 3, 8),
//     (2, 3, 1),
//     (3, 5, 10),
//     (3, 4, 5)
// ]
//
// You should return 9, because propagating the message from 0 -> 2 -> 3 -> 4
// will take that much time.
//
// (Rust: each edge is a Vec<i32> holding [a, b, t]; the list of edges is a &[Vec<i32>].)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Reverse;
use std::collections::BinaryHeap;

const INF: i64 = i64::MAX;

/// A node hears the message at the length of the shortest path from node 0, because every node forwards it
/// immediately along all of its edges (the message travels all routes at once). So run Dijkstra from node 0
/// and the answer is the largest shortest-path distance: the moment the last node is reached.
///
/// Nodes are labelled 0..n inclusive (n + 1 nodes, as in the prompt, where N = 5 gives nodes 0 to 5).
/// Edges are directed ([a, b, t], time t >= 0); parallel edges are fine. Returns Err for a bad node label,
/// a negative time, an edge that is not a triple, or if some node can never receive the message (the prompt
/// promises this does not happen). Distances are i64 (a sum of i32 times cannot overflow an i64 for fewer
/// than 2^32 edges on a path).
///
/// Time Complexity: O(E log V)
/// Space Complexity: O(V + E)
pub fn network_delay_time(n: i32, edges: &[Vec<i32>]) -> Result<i64, String> {
    if n < 0 {
        return Err("n must not be negative".to_string());
    }
    let size: usize = (n as usize) + 1;
    let mut adjacency: Vec<Vec<(usize, i64)>> = vec![Vec::new(); size];
    for edge in edges.iter() {
        if edge.len() != 3 {
            return Err("each edge must be [a, b, t]".to_string());
        }
        let a: i32 = edge[0];
        let b: i32 = edge[1];
        let t: i32 = edge[2];
        if !(0 <= a && a <= n && 0 <= b && b <= n) {
            return Err(format!("edge {:?} uses a node outside 0..{}", edge, n));
        }
        if t < 0 {
            return Err("times must not be negative".to_string());
        }
        adjacency[a as usize].push((b as usize, t as i64));
    }

    let mut distance: Vec<i64> = vec![INF; size];
    distance[0] = 0;
    let mut heap: BinaryHeap<Reverse<(i64, usize)>> = BinaryHeap::new();
    heap.push(Reverse((0i64, 0usize)));
    while let Some(Reverse((d, node))) = heap.pop() {
        if d > distance[node] {
            continue;
        }
        for i in 0..adjacency[node].len() {
            let (to, w) = adjacency[node][i];
            let candidate: i64 = d + w;
            if candidate < distance[to] {
                distance[to] = candidate;
                heap.push(Reverse((candidate, to)));
            }
        }
    }

    let mut slowest: i64 = 0;
    for &d in distance.iter() {
        slowest = slowest.max(d);
    }
    if slowest == INF {
        return Err("some node never receives the message".to_string());
    }
    Ok(slowest)
}

/// Independent oracle: relax every edge n times (no heap, no adjacency lists).
pub fn network_delay_time_bellman_ford(n: i32, edges: &[Vec<i32>]) -> Result<i64, String> {
    let size: usize = (n as usize) + 1;
    let mut distance: Vec<i64> = vec![INF; size];
    distance[0] = 0;
    for _round in 0..n {
        for edge in edges.iter() {
            let from: usize = edge[0] as usize;
            let to: usize = edge[1] as usize;
            let w: i64 = edge[2] as i64;
            if distance[from] != INF && distance[from] + w < distance[to] {
                distance[to] = distance[from] + w;
            }
        }
    }
    let mut slowest: i64 = 0;
    for &d in distance.iter() {
        slowest = slowest.max(d);
    }
    if slowest == INF {
        return Err("unreachable".to_string());
    }
    Ok(slowest)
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

fn edges_of(list: &[[i32; 3]]) -> Vec<Vec<i32>> {
    let mut out: Vec<Vec<i32>> = Vec::new();
    for e in list.iter() {
        out.push(vec![e[0], e[1], e[2]]);
    }
    out
}

fn raises(n: i32, edges: &[Vec<i32>]) -> bool {
    network_delay_time(n, edges).is_err()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt: Vec<Vec<i32>> = edges_of(&[
        [0, 1, 5],
        [0, 2, 3],
        [0, 5, 4],
        [1, 3, 8],
        [2, 3, 1],
        [3, 5, 10],
        [3, 4, 5],
    ]);
    let mut result: i64 = network_delay_time(5, &prompt).unwrap();
    t.check(1, result == 9, &format!("prompt example: 0 -> 2 -> 3 -> 4 | Expected: 9, Got: {}", result));

    let empty: Vec<Vec<i32>> = Vec::new();
    result = network_delay_time(0, &empty).unwrap();
    t.check(2, result == 0, &format!("a single node already has the message | Got: {}", result));

    result = network_delay_time(3, &edges_of(&[[0, 1, 2], [1, 2, 2], [2, 3, 2]])).unwrap();
    t.check(3, result == 6, &format!("a chain adds up | Got: {}", result));

    result = network_delay_time(2, &edges_of(&[[0, 1, 10], [0, 1, 3], [1, 2, 1]])).unwrap();
    t.check(4, result == 4, &format!("parallel edges use the faster one | Got: {}", result));

    result = network_delay_time(2, &edges_of(&[[0, 1, 10], [0, 2, 1], [2, 1, 2]])).unwrap();
    t.check(
        5,
        result == 3,
        &format!("a longer route can be faster (0 -> 2 -> 1 = 3 beats 10) | Got: {}", result),
    );

    result = network_delay_time(2, &edges_of(&[[0, 1, 0], [1, 2, 0]])).unwrap();
    t.check(6, result == 0, &format!("zero-time edges | Got: {}", result));

    result = network_delay_time(1, &edges_of(&[[0, 1, 4], [1, 0, 100]])).unwrap();
    t.check(
        7,
        result == 4,
        &format!("edges are directed; the return edge is irrelevant | Got: {}", result),
    );

    let names: [&str; 4] = [
        "node 2 unreachable",
        "edges only point towards node 0",
        "label outside 0..N",
        "negative time",
    ];
    let ns: [i32; 4] = [2, 1, 1, 1];
    let bad_edges: Vec<Vec<Vec<i32>>> = vec![
        edges_of(&[[0, 1, 1]]),
        edges_of(&[[1, 0, 1]]),
        edges_of(&[[0, 5, 1]]),
        edges_of(&[[0, 1, -1]]),
    ];
    for i in 0..names.len() {
        t.check(
            8 + i as u32,
            raises(ns[i], &bad_edges[i]),
            &format!("{} raises IllegalArgumentException (Err)", names[i]),
        );
    }

    let mut rng = Rng(97);
    let mut bad: u32 = 0;
    let mut reachable: u32 = 0;
    let mut unreachable: u32 = 0;
    for _round in 0..600 {
        let n: usize = rng.next_int(8);
        let m: usize = rng.next_int(15);
        let mut edges: Vec<Vec<i32>> = Vec::new();
        for _i in 0..m {
            let a: i32 = rng.next_int(n + 1) as i32;
            let b: i32 = rng.next_int(n + 1) as i32;
            let w: i32 = rng.next_int(10) as i32;
            edges.push(vec![a, b, w]);
        }
        let mut outcomes: [i64; 2] = [0, 0];
        for f in 0..2 {
            let r: Result<i64, String> = if f == 0 {
                network_delay_time(n as i32, &edges)
            } else {
                network_delay_time_bellman_ford(n as i32, &edges)
            };
            outcomes[f] = match r {
                Ok(v) => v,
                Err(_) => -1,
            };
        }
        if outcomes[0] != -1 {
            reachable += 1;
        } else {
            unreachable += 1;
        }
        if outcomes[0] != outcomes[1] {
            bad += 1;
        }
    }
    t.check(
        12,
        bad == 0 && reachable > 50 && unreachable > 50,
        &format!(
            "600 seeded random directed graphs match Bellman-Ford, including which are unreachable ({} reachable, {} not) | Bad: {}",
            reachable, unreachable, bad
        ),
    );

    // Extra: times near the int limit must not overflow when summed along a path.
    let big: i64 = network_delay_time(
        2,
        &edges_of(&[[0, 1, i32::MAX], [1, 2, i32::MAX]]),
    )
    .unwrap();
    t.check(
        13,
        big == 2i64 * (i32::MAX as i64),
        &format!("path sums beyond int range are exact (i64 distances) | Got: {}", big),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
