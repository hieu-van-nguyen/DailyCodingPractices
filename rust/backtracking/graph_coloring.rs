// This problem was asked by Google.
//
// Given an undirected graph represented as an adjacency matrix and an
// integer k, write a function to determine whether each vertex in the
// graph can be colored such that no two adjacent vertices share the same
// color using at most k colors.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// True when no neighbour of `vertex` already has `color`; color 0 means "not colored yet".
pub fn is_safe(matrix: &[Vec<i32>], colors: &[i32], vertex: usize, color: i32) -> bool {
    for neighbor in 0..matrix.len() {
        if matrix[vertex][neighbor] != 0 && colors[neighbor] == color {
            return false;
        }
    }
    true
}

/// Backtracking: assign colors 1..k to vertices one at a time, skipping any color that conflicts with an
/// already-colored neighbor. If every vertex gets colored, return true; if every color fails for some vertex no
/// matter what came before, backtrack and try the previous vertex's next color.
///
/// The matrix is expected to be square (a non-square matrix panics with an index out of bounds); any
/// non-zero entry means "adjacent".
///
/// Time Complexity: O(k^n) worst case, where n is the number of vertices (pruned by the adjacency check in
/// practice)
/// Space Complexity: O(n) for the color assignment and recursion depth
pub fn can_color(matrix: &[Vec<i32>], k: i32) -> bool {
    let mut colors: Vec<i32> = vec![0; matrix.len()];
    assign(matrix, k, &mut colors, 0)
}

fn assign(matrix: &[Vec<i32>], k: i32, colors: &mut Vec<i32>, vertex: usize) -> bool {
    if vertex == matrix.len() {
        return true;
    }
    let mut color: i32 = 1;
    while color <= k {
        if is_safe(matrix, &colors[..], vertex, color) {
            colors[vertex] = color;
            if assign(matrix, k, colors, vertex + 1) {
                return true;
            }
            colors[vertex] = 0;
        }
        color += 1;
    }
    false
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

    // Triangle (3-cycle): every vertex adjacent to both others -> needs 3 colors.
    let triangle: Vec<Vec<i32>> = vec![vec![0, 1, 1], vec![1, 0, 1], vec![1, 1, 0]];
    let result1 = can_color(&triangle, 3);
    t.check(1, result1, &format!("Triangle, k=3 | Expected: true, Got: {}", result1));

    let result2 = can_color(&triangle, 2);
    t.check(2, !result2, &format!("Triangle, k=2 | Expected: false, Got: {}", result2));

    // 4-cycle (bipartite) is 2-colorable.
    let square: Vec<Vec<i32>> = vec![
        vec![0, 1, 0, 1],
        vec![1, 0, 1, 0],
        vec![0, 1, 0, 1],
        vec![1, 0, 1, 0],
    ];
    let result3 = can_color(&square, 2);
    t.check(3, result3, &format!("4-cycle, k=2 | Expected: true, Got: {}", result3));

    let result4 = can_color(&square, 1);
    t.check(4, !result4, &format!("4-cycle, k=1 | Expected: false, Got: {}", result4));

    // Single edge, k=1 -> impossible (two adjacent vertices can't share a color).
    let single_edge: Vec<Vec<i32>> = vec![vec![0, 1], vec![1, 0]];
    let result5 = can_color(&single_edge, 1);
    t.check(5, !result5, &format!("Single edge, k=1 | Expected: false, Got: {}", result5));

    // Edgeless graph, k=1 -> trivially colorable.
    let edgeless: Vec<Vec<i32>> = vec![vec![0, 0, 0], vec![0, 0, 0], vec![0, 0, 0]];
    let result6 = can_color(&edgeless, 1);
    t.check(6, result6, &format!("Edgeless graph, k=1 | Expected: true, Got: {}", result6));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
