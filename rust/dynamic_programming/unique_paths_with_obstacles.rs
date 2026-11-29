// This problem was asked by Slack.
//
// You are given an N by M matrix of 0s and 1s. Starting from the top left
// corner, how many ways are there to reach the bottom right corner?
//
// You can only move right and down. 0 represents an empty space while 1
// represents a wall you cannot walk through.
//
// For example, given the following matrix:
//
// [[0, 0, 1],
//  [0, 0, 1],
//  [1, 0, 0]]
//
// Return two, as there are only two ways to get to the bottom right:
//
// - Right, down, down, right
// - Down, right, down, right
//
// The top left corner and bottom right corner will always be 0
//
// (See unique_paths.rs for the version with no walls.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// ways[r][c] = ways to reach (r, c): a wall has 0 ways, otherwise it is the sum of the ways to reach the cell
/// above and the cell to the left. A single rolling row suffices since each row depends only on the previous
/// one. The start and end are guaranteed open by the prompt, but a wall on the start is handled anyway (0
/// paths). Only the value 1 is a wall (as in the Python); the grid is not modified. Counts use
/// `checked_add`, so a result beyond the i64 range returns `Err` (Java threw ArithmeticException).
///
/// Time Complexity: O(rows * cols)
/// Space Complexity: O(cols)
pub fn count_paths(grid: &[Vec<i32>]) -> Result<i64, String> {
    if grid.is_empty() || grid[0].is_empty() {
        return Ok(0);
    }

    let cols: usize = grid[0].len();
    let mut ways: Vec<i64> = vec![0; cols];
    ways[0] = if grid[0][0] == 0 { 1 } else { 0 };

    for row in grid.iter() {
        for c in 0..cols {
            if row[c] == 1 {
                ways[c] = 0;
            } else if c > 0 {
                let sum: Option<i64> = ways[c].checked_add(ways[c - 1]);
                match sum {
                    Some(v) => {
                        ways[c] = v;
                    }
                    None => {
                        return Err("long overflow".to_string());
                    }
                }
            }
        }
    }
    Ok(ways[cols - 1])
}

/// Independent oracle (not in the Python): the full 2-D table instead of one rolling row.
pub fn count_paths_table(grid: &[Vec<i32>]) -> i64 {
    if grid.is_empty() || grid[0].is_empty() {
        return 0;
    }
    let rows: usize = grid.len();
    let cols: usize = grid[0].len();
    let mut ways: Vec<Vec<i64>> = vec![vec![0; cols]; rows];
    for r in 0..rows {
        for c in 0..cols {
            if grid[r][c] == 1 {
                continue;
            }
            if r == 0 && c == 0 {
                ways[r][c] = 1;
            } else {
                let up: i64 = if r > 0 { ways[r - 1][c] } else { 0 };
                let left: i64 = if c > 0 { ways[r][c - 1] } else { 0 };
                ways[r][c] = up + left;
            }
        }
    }
    ways[rows - 1][cols - 1]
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

    fn next_int(&mut self, bound: i32) -> i32 {
        (self.next_u64() % (bound as u64)) as i32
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

fn main() {
    let mut t = Tester { failures: 0 };

    let grids: Vec<Vec<Vec<i32>>> = vec![
        vec![vec![0, 0, 1], vec![0, 0, 1], vec![1, 0, 0]],
        vec![vec![0]],
        vec![vec![0, 0], vec![0, 0]],
        vec![vec![0, 1], vec![1, 0]], // walled off
        vec![vec![0, 0, 0], vec![0, 1, 0], vec![0, 0, 0]], // wall in the middle
        vec![vec![0, 0, 0, 0]], // single row
        vec![vec![0], vec![0], vec![0]], // single column
        vec![vec![0, 0, 0], vec![0, 0, 0], vec![0, 0, 0]], // no walls: C(4, 2)
        // Hand count: (1,1) is reachable 1 way, (1,2) 1 way, (2,1) 1 way,
        // so (2,2) = (2,1) + (1,2) = 2.
        vec![vec![0, 1, 0], vec![0, 0, 0], vec![1, 0, 0]],
        Vec::new(),
    ];
    let expecteds: Vec<i64> = vec![2, 1, 2, 0, 2, 1, 1, 6, 2, 0];
    let mut number: u32 = 0;
    for i in 0..grids.len() {
        number += 1;
        let snapshot: Vec<Vec<i32>> = grids[i].clone();
        let result: i64 = count_paths(&grids[i]).unwrap_or(-1);
        let ok: bool = result == expecteds[i] && grids[i] == snapshot;
        t.check(
            number,
            ok,
            &format!("grid={:?} | Expected: {}, Got: {}", grids[i], expecteds[i], result),
        );
    }

    // Extra: random grids against the full-table oracle.
    number += 1;
    let mut rng = Rng(808);
    let mut bad: Vec<String> = Vec::new();
    let mut reachable: i32 = 0;
    for _round in 0..1000 {
        let n_rows: usize = (1 + rng.next_int(7)) as usize;
        let n_cols: usize = (1 + rng.next_int(7)) as usize;
        let mut grid: Vec<Vec<i32>> = vec![vec![0; n_cols]; n_rows];
        for r in 0..n_rows {
            for c in 0..n_cols {
                grid[r][c] = if rng.next_int(5) == 0 { 1 } else { 0 };
            }
        }
        grid[0][0] = 0;
        grid[n_rows - 1][n_cols - 1] = 0;
        let result: i64 = count_paths(&grid).unwrap_or(-1);
        if result > 0 {
            reachable += 1;
        }
        if result != count_paths_table(&grid) {
            bad.push(format!("{:?}", grid));
        }
    }
    let first_bad: Vec<String> = bad.iter().take(1).cloned().collect();
    t.check(
        number,
        bad.is_empty() && reachable > 300,
        &format!(
            "1000 seeded random grids match the full-table oracle ({} reachable) | Bad: {:?}",
            reachable, first_bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
