// This problem was asked by Microsoft.
//
// The transitive closure of a graph is a measure of which vertices are
// reachable from other vertices. It can be represented as a matrix M, where
// M[i][j] == 1 if there is a path between vertices i and j, and otherwise 0.
//
// For example, suppose we are given the following graph in adjacency list
// form:
//
// graph: Vec<Vec<i32>> = vec![
//     vec![0, 1, 3],
//     vec![1, 2],
//     vec![2],
//     vec![3],
// ];
//
// The transitive closure of this graph would be:
//
// [1, 1, 1, 1]
// [0, 1, 1, 0]
// [0, 0, 1, 0]
// [0, 0, 0, 1]
//
// Given a graph, find its transitive closure.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::VecDeque;

/// Search from every vertex. graph[i] lists the vertices that vertex i has a (directed) edge to; a
/// breadth-first search from i marks everything reachable from it, and that set is row i of the matrix. Every
/// vertex reaches itself (the prompt's matrix has 1s on the diagonal, whether or not the adjacency list
/// mentions a self-loop), so the closure is the reflexive-transitive one. Neighbour indices outside 0..n-1
/// give an Err.
///
/// Time Complexity: O(V * (V + E))
/// Space Complexity: O(V^2) for the matrix
pub fn transitive_closure(graph: &[Vec<i32>]) -> Result<Vec<Vec<i32>>, String> {
    let n = graph.len();
    for neighbours in graph.iter() {
        for v in neighbours.iter() {
            if *v < 0 || (*v as i64) >= (n as i64) {
                return Err(format!("vertex {} is outside 0..{}", v, n as i64 - 1));
            }
        }
    }

    let mut closure: Vec<Vec<i32>> = Vec::new();
    for start in 0..n {
        let mut seen: Vec<i32> = vec![0; n];
        seen[start] = 1;
        let mut queue: VecDeque<usize> = VecDeque::new();
        queue.push_back(start);
        while let Some(u) = queue.pop_front() {
            for v in graph[u].iter() {
                let vi = *v as usize;
                if seen[vi] == 0 {
                    seen[vi] = 1;
                    queue.push_back(vi);
                }
            }
        }
        closure.push(seen);
    }
    Ok(closure)
}

/// Independent method (Warshall's algorithm): allow one more vertex k at a time as an intermediate stop, so
/// reach[i][j] becomes true if i reaches k and k reaches j.
///
/// Time Complexity: O(V^3)
/// Space Complexity: O(V^2)
pub fn transitive_closure_warshall(graph: &[Vec<i32>]) -> Vec<Vec<i32>> {
    let n = graph.len();
    let mut reach: Vec<Vec<i32>> = vec![vec![0; n]; n];
    for i in 0..n {
        reach[i][i] = 1;
    }
    for u in 0..n {
        for v in graph[u].iter() {
            reach[u][*v as usize] = 1;
        }
    }
    for k in 0..n {
        for i in 0..n {
            if reach[i][k] != 0 {
                for j in 0..n {
                    if reach[k][j] != 0 {
                        reach[i][j] = 1;
                    }
                }
            }
        }
    }
    reach
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z = self.0;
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

fn closure_of(graph: &[Vec<i32>]) -> Vec<Vec<i32>> {
    transitive_closure(graph).unwrap_or_else(|_| vec![vec![-1]])
}

fn main() {
    let mut t = Tester { failures: 0 };

    let graph: Vec<Vec<i32>> = vec![vec![0, 1, 3], vec![1, 2], vec![2], vec![3]];
    let mut expected: Vec<Vec<i32>> = vec![
        vec![1, 1, 1, 1],
        vec![0, 1, 1, 0],
        vec![0, 0, 1, 0],
        vec![0, 0, 0, 1],
    ];
    let mut result = closure_of(&graph);
    t.check(1, result == expected, &format!("prompt example | Got: {:?}", result));

    let empty_graph: Vec<Vec<i32>> = Vec::new();
    let empty_expected: Vec<Vec<i32>> = Vec::new();
    t.check(2, closure_of(&empty_graph) == empty_expected, "empty graph");
    let one_vertex: Vec<Vec<i32>> = vec![Vec::new()];
    t.check(
        3,
        closure_of(&one_vertex) == vec![vec![1]],
        "one vertex reaches itself",
    );

    result = closure_of(&[vec![1], vec![2], vec![3], vec![]]);
    expected = vec![
        vec![1, 1, 1, 1],
        vec![0, 1, 1, 1],
        vec![0, 0, 1, 1],
        vec![0, 0, 0, 1],
    ];
    t.check(
        4,
        result == expected,
        &format!("a path 0 -> 1 -> 2 -> 3 reaches forward only | Got: {:?}", result),
    );

    result = closure_of(&[vec![1], vec![2], vec![0]]);
    t.check(
        5,
        result == vec![vec![1, 1, 1], vec![1, 1, 1], vec![1, 1, 1]],
        &format!("a cycle makes everything reach everything | Got: {:?}", result),
    );

    result = closure_of(&[vec![1], vec![0], vec![3], vec![2]]);
    expected = vec![
        vec![1, 1, 0, 0],
        vec![1, 1, 0, 0],
        vec![0, 0, 1, 1],
        vec![0, 0, 1, 1],
    ];
    t.check(
        6,
        result == expected,
        &format!("two separate components | Got: {:?}", result),
    );

    let raised = transitive_closure(&[vec![1], vec![5]]).is_err();
    t.check(7, raised, "neighbour out of range is rejected with Err");

    let mut rng = Rng::new(74);
    let mut bad = 0;
    let mut first_bad = String::new();
    for _round in 0..400 {
        let n = rng.next_int(9);
        let mut random: Vec<Vec<i32>> = Vec::new();
        for _i in 0..n {
            let len = rng.next_int(3);
            let mut row: Vec<i32> = Vec::new();
            for _j in 0..len {
                row.push(rng.next_int(n) as i32);
            }
            random.push(row);
        }
        if closure_of(&random) != transitive_closure_warshall(&random) {
            if bad == 0 {
                first_bad = format!("{:?}", random);
            }
            bad += 1;
        }
    }
    t.check(
        8,
        bad == 0,
        &format!(
            "400 seeded random graphs: the search per vertex equals Warshall's algorithm | Bad: {} {}",
            bad, first_bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
