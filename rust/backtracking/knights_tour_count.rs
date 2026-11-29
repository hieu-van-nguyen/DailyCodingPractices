// This problem was asked by Google.
//
// A knight's tour is a sequence of moves by a knight on a chessboard such
// that all squares are visited once.
//
// Given N, write a function to return the number of knight's tours on an N
// by N chessboard.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

const KNIGHT_MOVES: [(i32, i32); 8] = [
    (2, 1),
    (2, -1),
    (-2, 1),
    (-2, -1),
    (1, 2),
    (1, -2),
    (-1, 2),
    (-1, -2),
];

/// Backtracking: from every possible starting square, do a DFS trying each of the 8 knight moves, marking
/// squares visited, and counting a complete tour whenever all n*n squares have been visited exactly once. A
/// single square (n=1) is defined as having exactly one trivial tour (the starting square itself, with zero
/// moves needed). Boards with n <= 0 have no squares and no tours (0).
///
/// This is exponential in n*n and only tractable for small boards -- the original tests are kept to n <= 4,
/// where the true answer is a fast-to-compute 0 (classical result: no open knight's tour exists on boards
/// smaller than 5x5, other than the trivial 1x1 case).
///
/// Time Complexity: O(8^(n*n)) worst case (heavily pruned by the visited-square and on-board checks in
/// practice)
/// Space Complexity: O(n^2) for the visited grid and recursion depth
pub fn count_knights_tours(n: i32) -> i64 {
    if n == 1 {
        return 1;
    }
    if n <= 0 {
        return 0;
    }
    let size: usize = n as usize;
    let mut visited: Vec<Vec<bool>> = vec![vec![false; size]; size];
    let mut tours: i64 = 0;
    for start_r in 0..size {
        for start_c in 0..size {
            visited[start_r][start_c] = true;
            tours += dfs(n, &mut visited, start_r as i32, start_c as i32, 1);
            visited[start_r][start_c] = false;
        }
    }
    tours
}

fn dfs(n: i32, visited: &mut Vec<Vec<bool>>, r: i32, c: i32, visited_count: i32) -> i64 {
    if visited_count == n * n {
        return 1;
    }
    let mut tours: i64 = 0;
    for k in 0..KNIGHT_MOVES.len() {
        let nr: i32 = r + KNIGHT_MOVES[k].0;
        let nc: i32 = c + KNIGHT_MOVES[k].1;
        if nr >= 0 && nr < n && nc >= 0 && nc < n && !visited[nr as usize][nc as usize] {
            visited[nr as usize][nc as usize] = true;
            tours += dfs(n, visited, nr, nc, visited_count + 1);
            visited[nr as usize][nc as usize] = false;
        }
    }
    tours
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
    let test_cases: [(i32, i64); 5] = [
        (1, 1),    // single square: one trivial tour by convention
        (2, 0),    // knight can't move at all on a 2x2 board
        (3, 0),    // no open knight's tour exists on 3x3
        (4, 0),    // no open knight's tour exists on 4x4
        (5, 1728), // extra (not in the Python suite): the first board that has tours, 1728 directed open tours
    ];

    let mut number: u32 = 0;
    for i in 0..test_cases.len() {
        number += 1;
        let result: i64 = count_knights_tours(test_cases[i].0);
        t.check(
            number,
            result == test_cases[i].1,
            &format!(
                "count_knights_tours({}) | Expected: {}, Got: {}",
                test_cases[i].0, test_cases[i].1, result
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
