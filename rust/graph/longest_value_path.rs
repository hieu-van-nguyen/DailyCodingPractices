// This problem was asked by Google.
//
// In a directed graph, each node is assigned an uppercase letter. We define
// a path's value as the number of most frequently-occurring letter along
// that path. For example, if a path in the graph goes through "ABACA", the
// value of the path is 3, since there are 3 occurrences of 'A' on the
// path.
//
// Given a graph with n nodes and m directed edges, return the largest
// value path of the graph. If the largest value is infinite, then return
// None.
//
// The graph is represented with a string and an edge list. The i-th
// character represents the uppercase letter of the i-th node. Each tuple
// in the edge list (i, j) means there is a directed edge from the i-th
// node to the j-th node. Self-edges are possible, as well as multi-edges.
//
// For example, the following input graph:
//
// ABACA
// [(0, 1),
//  (0, 2),
//  (2, 3),
//  (3, 4)]
//
// Would have maximum value 3 using the path of vertices [0, 2, 3, 4],
// (A, A, C, A).
//
// The following input graph:
//
// A
// [(0, 0)]
//
// Should return None, since we have an infinite loop.
//
// (In Rust the edge list is a slice of (i, j) pairs and the result is an Option<i32>, None meaning infinite.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::VecDeque;

/// If the graph has any cycle reachable in a path, the path can loop around it forever, driving the value to
/// infinity -- detect that via Kahn's topological sort (in-degree counted per edge occurrence, since multi-edges
/// are allowed): if topological order can't include every node, a cycle exists, so return None.
///
/// Otherwise, process nodes in topological order with a DP table `dp[node][letter]` = the maximum count
/// of `letter` along any path ending at `node`. Every node starts with a floor of 1 for its own
/// letter (the trivial length-1 path). Each outgoing edge u -> v merges ALL 26 of u's letter counts
/// into v, not just the one matching v's own letter -- every other letter's running count must also carry
/// forward unchanged, since a later node further down the path could match any of them. Only the component
/// matching v's own letter gets the extra +1 for visiting v. The answer is the max single count over every
/// node/letter pair.
///
/// Letters must be 'A'..'Z'; edge endpoints must be valid node indexes.
///
/// Time Complexity: O((n + m) * 26)
/// Space Complexity: O(n * 26)
pub fn largest_value_path(letters: &str, edges: &[(usize, usize)]) -> Option<i32> {
    let bytes: Vec<u8> = letters.bytes().collect();
    let n = bytes.len();
    let mut adjacency: Vec<Vec<usize>> = vec![Vec::new(); n];
    let mut in_degree: Vec<i32> = vec![0; n];
    for &(from, to) in edges.iter() {
        adjacency[from].push(to);
        in_degree[to] += 1;
    }

    let mut dp: Vec<[i32; 26]> = vec![[0; 26]; n];
    for node in 0..n {
        dp[node][(bytes[node] - b'A') as usize] = 1;
    }

    let mut queue: VecDeque<usize> = VecDeque::new();
    for node in 0..n {
        if in_degree[node] == 0 {
            queue.push_back(node);
        }
    }
    let mut visited_count: usize = 0;
    let mut best: i32 = 0;

    while let Some(node) = queue.pop_front() {
        visited_count += 1;
        let source: [i32; 26] = dp[node];
        for &count in source.iter() {
            if count > best {
                best = count;
            }
        }

        for &neighbor in adjacency[node].iter() {
            let neighbor_letter_index = (bytes[neighbor] - b'A') as usize;
            for letter_index in 0..26 {
                let bonus = if letter_index == neighbor_letter_index { 1 } else { 0 };
                let candidate = source[letter_index] + bonus;
                if candidate > dp[neighbor][letter_index] {
                    dp[neighbor][letter_index] = candidate;
                }
            }
            in_degree[neighbor] -= 1;
            if in_degree[neighbor] == 0 {
                queue.push_back(neighbor);
            }
        }
    }

    if visited_count != n {
        return None; // a cycle exists -- value is unbounded
    }
    Some(best)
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

    let letters_list: Vec<&str> = vec![
        "ABACA",
        "A",
        "A",
        // Multi-edge between 0 and 1, then 1->2. The duplicate (0,1) edge contributes nothing extra to the
        // *answer* (path value is still 2, from "AAB"'s two A's) but it does need to decrement in_degree[1]
        // exactly as many times as it was counted when building in_degree -- an implementation that de-dupes
        // the adjacency list while still counting in-degree per raw edge occurrence (or vice versa) returns
        // None here instead of 2.
        "AAB",
        "AAB",
    ];
    let edge_lists: Vec<Vec<(usize, usize)>> = vec![
        vec![(0, 1), (0, 2), (2, 3), (3, 4)],
        vec![(0, 0)], // self-edge -> infinite loop
        vec![],       // single isolated node
        vec![(0, 1), (0, 1), (1, 2)],
        vec![(0, 1), (1, 2), (2, 0)], // 3-cycle -> infinite loop
    ];
    let expecteds: Vec<Option<i32>> = vec![Some(3), None, Some(1), Some(2), None];
    for i in 0..letters_list.len() {
        let result: Option<i32> = largest_value_path(letters_list[i], &edge_lists[i]);
        t.check(
            (i + 1) as u32,
            result == expecteds[i],
            &format!(
                "letters=\"{}\", edges={:?} | Expected: {:?}, Got: {:?}",
                letters_list[i], edge_lists[i], expecteds[i], result
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
