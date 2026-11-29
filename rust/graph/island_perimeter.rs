// This problem was asked by Google.
//
// You are given a 2D matrix of 1s and 0s where 1 represents land and 0 represents water.
//
// Grid cells are connected horizontally orvertically (not diagonally). The grid is completely surrounded by water, and there is exactly one island (i.e., one or more connected land cells).
//
// An island is a group is cells connected horizontally or vertically, but not diagonally. There is guaranteed to be exactly one island in this grid, and the island doesn't have water inside that isn't connected to the water around the island. Each cell has a side length of 1.
//
// Determine the perimeter of this island.
//
// For example, given the following matrix:
//
// {{0, 1, 1, 0},
//  {1, 1, 1, 0},
//  {0, 1, 1, 0},
//  {0, 0, 1, 0}}
//
// Return 14

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Every land cell contributes 4 sides, and every pair of land cells that share a side hides 2 of them (one from
/// each cell). So `perimeter = 4 * land_cells - 2 * adjacent_land_pairs`. Only the right and the lower
/// neighbour of each cell are checked, so each pair is counted once. No search is needed because the prompt
/// promises a single island with no enclosed lakes (water inside an island would be counted as perimeter too,
/// since it also borders land).
///
/// The grid must be a rectangle of 0s and 1s, otherwise an `Err` is returned.
///
/// Time Complexity: O(rows * cols)
/// Space Complexity: O(1)
pub fn island_perimeter(grid: &[Vec<i32>]) -> Result<i64, String> {
    validate(grid)?;
    let mut land: i64 = 0;
    let mut pairs: i64 = 0;
    for r in 0..grid.len() {
        let row = &grid[r];
        for c in 0..row.len() {
            if row[c] != 0 {
                land += 1;
                if c + 1 < row.len() && row[c + 1] != 0 {
                    pairs += 1;
                }
                if r + 1 < grid.len() && grid[r + 1][c] != 0 {
                    pairs += 1;
                }
            }
        }
    }
    Ok(4 * land - 2 * pairs)
}

/// Java also rejects a null grid; `None` plays that role here.
pub fn island_perimeter_nullable(grid: Option<&Vec<Vec<i32>>>) -> Result<i64, String> {
    match grid {
        None => Err("grid must be a rectangular array of rows".to_string()),
        Some(g) => island_perimeter(&g[..]),
    }
}

fn validate(grid: &[Vec<i32>]) -> Result<(), String> {
    for row in grid.iter() {
        if row.len() != grid[0].len() {
            return Err("grid must be a rectangular array of rows".to_string());
        }
    }
    for row in grid.iter() {
        for &cell in row.iter() {
            if cell != 0 && cell != 1 {
                return Err("grid cells must be 0 or 1".to_string());
            }
        }
    }
    Ok(())
}

/// Independent oracle: draw every land cell's four unit edges and cancel the ones drawn twice (shared by two
/// cells); what remains is the boundary.
pub fn island_perimeter_by_edges(grid: &[Vec<i32>]) -> i64 {
    let mut edges: HashSet<i64> = HashSet::new();
    for r in 0..grid.len() {
        for c in 0..grid[r].len() {
            if grid[r][c] != 0 {
                let ri = r as i64;
                let ci = c as i64;
                let drawn: [i64; 4] = [
                    edge(0, ri, ci),
                    edge(0, ri + 1, ci),
                    edge(1, ri, ci),
                    edge(1, ri, ci + 1),
                ];
                for &e in drawn.iter() {
                    if !edges.insert(e) {
                        edges.remove(&e); // symmetric difference: drawn twice cancels out
                    }
                }
            }
        }
    }
    edges.len() as i64
}

fn edge(kind: i64, r: i64, c: i64) -> i64 {
    ((kind * 1_000_003 + r) * 1_000_003) + c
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

    let grid: Vec<Vec<i32>> = vec![
        vec![0, 1, 1, 0],
        vec![1, 1, 1, 0],
        vec![0, 1, 1, 0],
        vec![0, 0, 1, 0],
    ];
    let result: i64 = island_perimeter(&grid).unwrap_or(-1);
    t.check(1, result == 14, &format!("prompt example | Expected: 14, Got: {}", result));

    let grids: Vec<Vec<Vec<i32>>> = vec![
        vec![vec![1]],
        vec![vec![1, 1]],
        vec![vec![1], vec![1]],
        vec![vec![1, 1], vec![1, 1]],
        vec![vec![0, 1, 0], vec![1, 1, 1], vec![0, 1, 0]],
        vec![vec![1, 1, 1]],
        vec![vec![1, 0, 1]],
        vec![vec![0]],
        vec![],
        vec![vec![1, 1, 1], vec![1, 0, 1], vec![1, 1, 1]],
    ];
    let expecteds: Vec<i64> = vec![4, 6, 6, 8, 12, 8, 8, 0, 0, 16];
    let mut test_number: u32 = 1;
    for i in 0..grids.len() {
        test_number += 1;
        let got: i64 = island_perimeter(&grids[i]).unwrap_or(-1);
        t.check(
            test_number,
            got == expecteds[i] && expecteds[i] == island_perimeter_by_edges(&grids[i]),
            &format!("{:?} | Expected: {}, Got: {}", grids[i], expecteds[i], got),
        );
    }

    test_number += 1;
    // Python also feeds booleans, strings and non-lists; in Rust the nearest bad inputs are ragged rows,
    // out-of-range cell values, an empty row among non-empty rows (stands in for Java's null row) and a
    // missing grid (None, standing in for Java's null grid).
    let mut accepted: Vec<String> = Vec::new();
    let bad_grids: Vec<Option<Vec<Vec<i32>>>> = vec![
        Some(vec![vec![1, 0], vec![1]]),
        Some(vec![vec![2]]),
        Some(vec![vec![-1]]),
        Some(vec![vec![1, 0], vec![]]),
        None,
        Some(vec![vec![0, 1], vec![1, 0, 1]]),
    ];
    let bad_names: Vec<&str> = vec!["ragged", "cell 2", "cell -1", "null row", "null grid", "ragged wider row"];
    for i in 0..bad_grids.len() {
        if island_perimeter_nullable(bad_grids[i].as_ref()).is_ok() {
            accepted.push(bad_names[i].to_string());
        }
    }
    t.check(
        test_number,
        accepted.is_empty(),
        &format!(
            "ragged grids, other cell values and null grids/rows are rejected | Accepted: {:?}",
            accepted
        ),
    );

    test_number += 1;
    let mut rng = Rng(192);
    let mut bad: u32 = 0;
    for _round in 0..1000 {
        let rows = 1 + rng.next_int(8);
        let cols = 1 + rng.next_int(8);
        let mut g: Vec<Vec<i32>> = Vec::new();
        for _r in 0..rows {
            let mut row: Vec<i32> = Vec::new();
            for _c in 0..cols {
                row.push(rng.next_int(2) as i32);
            }
            g.push(row);
        }
        let fast: i64 = island_perimeter(&g).unwrap_or(-1);
        if fast != island_perimeter_by_edges(&g) {
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!(
            "1000 seeded random grids equal the edge-cancelling method (also for several islands, where it is the total boundary) | Bad: {}",
            bad
        ),
    );

    test_number += 1;
    let n: usize = 1000;
    let block: Vec<Vec<i32>> = vec![vec![1; n]; n];
    let block_result: i64 = island_perimeter(&block).unwrap_or(-1);
    t.check(
        test_number,
        block_result == 4 * (n as i64),
        &format!("a {} x {} block of land in a single pass: perimeter {}", n, n, 4 * n),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
