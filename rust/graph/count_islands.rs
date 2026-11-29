// This problem was asked by Amazon.
//
// Given a matrix of 1s and 0s, return the number of "islands" in the
// matrix. A 1 represents land and 0 represents water, so an island is a
// group of 1s that are neighboring whose perimeter is surrounded by water.
//
// For example, this matrix has 4 islands.
//
// 1 0 0 0 0
// 0 0 1 1 0
// 0 1 1 0 0
// 0 0 0 0 0
// 1 1 0 0 1
// 1 1 0 0 1

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Flood-fill: scan every cell, and whenever an unvisited land cell is found, DFS outward (with an explicit
/// stack, so huge islands cannot overflow the call stack) through its 4-directionally connected land
/// neighbors, marking all of them visited as one island, then bump the island count. Visited state is
/// tracked in a separate array rather than mutating the input grid, since the caller's matrix shouldn't be
/// silently destroyed as a side effect (and a second call on the same fixture must still return the correct
/// count). Only cells equal to 1 are land. An empty grid has no islands.
///
/// Time Complexity: O(rows * cols)
/// Space Complexity: O(rows * cols), for the visited array
pub fn count_islands(grid: &[Vec<i32>]) -> i32 {
    if grid.is_empty() || grid[0].is_empty() {
        return 0;
    }

    let rows: usize = grid.len();
    let cols: usize = grid[0].len();
    let mut visited: Vec<Vec<bool>> = vec![vec![false; cols]; rows];
    let directions: [(i32, i32); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];
    let mut islands: i32 = 0;

    for r in 0..rows {
        for c in 0..cols {
            if grid[r][c] == 1 && !visited[r][c] {
                let mut stack: Vec<(usize, usize)> = Vec::new();
                stack.push((r, c));
                visited[r][c] = true;
                while let Some(cell) = stack.pop() {
                    for d in directions.iter() {
                        let nr: i32 = cell.0 as i32 + d.0;
                        let nc: i32 = cell.1 as i32 + d.1;
                        if nr >= 0 && (nr as usize) < rows && nc >= 0 && (nc as usize) < cols {
                            let ur = nr as usize;
                            let uc = nc as usize;
                            if grid[ur][uc] == 1 && !visited[ur][uc] {
                                visited[ur][uc] = true;
                                stack.push((ur, uc));
                            }
                        }
                    }
                }
                islands += 1;
            }
        }
    }
    islands
}

/// The Java version also accepted a null grid; None plays that role here. A null grid has no islands.
pub fn count_islands_opt(grid: Option<&[Vec<i32>]>) -> i32 {
    match grid {
        None => 0,
        Some(g) => count_islands(g),
    }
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

    let grid: Vec<Vec<i32>> = vec![
        vec![1, 0, 0, 0, 0],
        vec![0, 0, 1, 1, 0],
        vec![0, 1, 1, 0, 0],
        vec![0, 0, 0, 0, 0],
        vec![1, 1, 0, 0, 1],
        vec![1, 1, 0, 0, 1],
    ];

    let result1 = count_islands(&grid);
    t.check(1, result1 == 4, &format!("Prompt example | Expected: 4, Got: {}", result1));

    let result1_again = count_islands(&grid);
    t.check(2, result1_again == 4, &format!("Re-run on same grid object | Expected: 4, Got: {}", result1_again));

    let empty: Vec<Vec<i32>> = Vec::new();
    t.check(3, count_islands(&empty) == 0, "Empty grid | Expected: 0");
    t.check(4, count_islands(&vec![vec![0, 0], vec![0, 0]]) == 0, "All water | Expected: 0");
    t.check(5, count_islands(&vec![vec![1, 1], vec![1, 1]]) == 1, "All land (one island) | Expected: 1");

    // Extra Rust-side checks (ported from the Java ones).
    let empty_rows: Vec<Vec<i32>> = vec![Vec::new()];
    t.check(
        6,
        count_islands_opt(None) == 0 && count_islands(&empty_rows) == 0,
        "null grid (None) and a grid of empty rows | Expected: 0",
    );
    t.check(
        7,
        count_islands(&vec![vec![1, 0], vec![0, 1]]) == 2,
        "diagonal neighbours are separate islands | Expected: 2",
    );
    let copy: Vec<Vec<i32>> = grid.clone();
    t.check(8, copy == grid, "the input grid is not modified by the search");
    let snake: Vec<Vec<i32>> = vec![vec![1; 1001]; 1001];
    t.check(
        9,
        count_islands(&snake) == 1,
        "a 1001 x 1001 block of land is one island (no recursion depth problems)",
    );
    let mut checker: Vec<Vec<i32>> = vec![vec![0; 200]; 200];
    for r in 0..200usize {
        for c in 0..200usize {
            checker[r][c] = if (r + c) % 2 == 0 { 1 } else { 0 };
        }
    }
    t.check(10, count_islands(&checker) == 20000, "a 200 x 200 checkerboard has 20000 one-cell islands");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
