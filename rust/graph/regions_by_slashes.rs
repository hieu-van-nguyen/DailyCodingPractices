// This problem was asked by Uber.
//
// You are given a 2-d matrix where each cell consists of either /, \, or an
// empty space. Write an algorithm that determines into how many regions the
// slashes divide the space.
//
// For example, suppose the input for a three-by-six grid is the following:
//
// \    /
//  \  /
//   \/
//
// Considering the edges of the matrix as boundaries, this divides the grid
// into three triangles, so you should return 3
//
// (Rust: the grid is a &[String], one string per row.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;

const TOP: usize = 0;
const RIGHT: usize = 1;
const BOTTOM: usize = 2;
const LEFT: usize = 3;

fn to_rows(grid: &[String]) -> Vec<Vec<char>> {
    let mut rows: Vec<Vec<char>> = Vec::new();
    for row in grid.iter() {
        rows.push(row.chars().collect());
    }
    rows
}

fn max_width(rows: &[Vec<char>]) -> usize {
    let mut cols: usize = 0;
    for row in rows.iter() {
        if row.len() > cols {
            cols = row.len();
        }
    }
    cols
}

fn char_at(row: &[char], c: usize) -> char {
    if c < row.len() {
        row[c]
    } else {
        ' '
    }
}

fn find(parent: &mut Vec<usize>, x: usize) -> usize {
    let mut node: usize = x;
    while parent[node] != node {
        let grand: usize = parent[parent[node]];
        parent[node] = grand;
        node = parent[node];
    }
    node
}

fn union(parent: &mut Vec<usize>, a: usize, b: usize) {
    let ra: usize = find(parent, a);
    let rb: usize = find(parent, b);
    parent[ra] = rb;
}

/// Cut every cell into four triangles by its two diagonals: top (0), right (1), bottom (2) and left (3).
/// Inside a cell the characters decide which triangles are connected:
/// - ' ' : no wall, all four are one piece;
/// - '/' : the wall runs from bottom-left to top-right, so top joins left and bottom joins right;
/// - '\' : the wall runs from top-left to bottom-right, so top joins right and bottom joins left.
///
/// Between cells there is never a wall: a cell's bottom triangle joins the top triangle of the cell below,
/// and its right triangle joins the left triangle of the cell to the right. The edges of the grid are the
/// outer boundary, so nothing outside is counted. The regions are then the connected components of the
/// triangles, counted with union-find.
///
/// Rows shorter than the longest are padded on the right with spaces (editors strip trailing blanks, as in
/// the prompt's picture). Any character other than '/', '\' and ' ' gives Err.
/// An empty grid has 0 regions.
///
/// Time Complexity: O(R * C * alpha(R * C))
/// Space Complexity: O(R * C)
pub fn count_regions(grid: &[String]) -> Result<i32, String> {
    let grid_rows: Vec<Vec<char>> = to_rows(grid);
    let rows: usize = grid_rows.len();
    let cols: usize = max_width(&grid_rows);
    for row in grid_rows.iter() {
        for &ch in row.iter() {
            if ch != ' ' && ch != '/' && ch != '\\' {
                return Err("cells must be '/', '\\' or ' '".to_string());
            }
        }
    }
    if rows == 0 || cols == 0 {
        return Ok(0);
    }

    let mut parent: Vec<usize> = Vec::new();
    for i in 0..(4 * rows * cols) {
        parent.push(i);
    }

    for r in 0..rows {
        for c in 0..cols {
            let base: usize = 4 * (r * cols + c);
            let ch: char = char_at(&grid_rows[r], c);
            if ch == ' ' {
                union(&mut parent, base + TOP, base + RIGHT);
                union(&mut parent, base + TOP, base + BOTTOM);
                union(&mut parent, base + TOP, base + LEFT);
            } else if ch == '/' {
                union(&mut parent, base + TOP, base + LEFT);
                union(&mut parent, base + BOTTOM, base + RIGHT);
            } else {
                union(&mut parent, base + TOP, base + RIGHT);
                union(&mut parent, base + BOTTOM, base + LEFT);
            }
            if r + 1 < rows {
                union(&mut parent, base + BOTTOM, 4 * ((r + 1) * cols + c) + TOP);
            }
            if c + 1 < cols {
                union(&mut parent, base + RIGHT, 4 * (r * cols + c + 1) + LEFT);
            }
        }
    }
    let mut regions: i32 = 0;
    for x in 0..parent.len() {
        if find(&mut parent, x) == x {
            regions += 1;
        }
    }
    Ok(regions)
}

/// Independent oracle: draw each cell as a 3 x 3 block of pixels with the slash drawn as three blocked
/// pixels along a diagonal, then count the 4-connected groups of open pixels with an ordinary flood fill.
pub fn count_regions_by_flood_fill(grid: &[String]) -> i32 {
    let grid_rows: Vec<Vec<char>> = to_rows(grid);
    let rows: usize = grid_rows.len();
    let cols: usize = max_width(&grid_rows);
    if rows == 0 || cols == 0 {
        return 0;
    }
    let height: usize = 3 * rows;
    let width: usize = 3 * cols;
    let mut blocked: Vec<Vec<bool>> = vec![vec![false; width]; height];
    for r in 0..rows {
        for c in 0..cols {
            let ch: char = char_at(&grid_rows[r], c);
            for i in 0..3usize {
                if ch == '/' {
                    blocked[3 * r + i][3 * c + 2 - i] = true;
                } else if ch == '\\' {
                    blocked[3 * r + i][3 * c + i] = true;
                }
            }
        }
    }
    let mut seen: Vec<Vec<bool>> = vec![vec![false; width]; height];
    let mut regions: i32 = 0;
    let steps: [(i32, i32); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];
    for r in 0..height {
        for c in 0..width {
            if blocked[r][c] || seen[r][c] {
                continue;
            }
            regions += 1;
            seen[r][c] = true;
            let mut stack: Vec<(usize, usize)> = Vec::new();
            stack.push((r, c));
            while let Some(cell) = stack.pop() {
                for step in steps.iter() {
                    let ny: i32 = cell.0 as i32 + step.0;
                    let nx: i32 = cell.1 as i32 + step.1;
                    if 0 <= ny && (ny as usize) < height && 0 <= nx && (nx as usize) < width {
                        let uy: usize = ny as usize;
                        let ux: usize = nx as usize;
                        if !blocked[uy][ux] && !seen[uy][ux] {
                            seen[uy][ux] = true;
                            stack.push((uy, ux));
                        }
                    }
                }
            }
        }
    }
    regions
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

fn g(rows: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for r in rows.iter() {
        out.push(r.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_grid: Vec<String> = g(&["\\    /", " \\  / ", "  \\/  "]);
    let mut result: i32 = count_regions(&prompt_grid).unwrap();
    t.check(
        1,
        result == 3,
        &format!("prompt example (a V of slashes) | Expected: 3, Got: {}", result),
    );

    let trimmed: Vec<String> = g(&["\\    /", " \\  /", "  \\/"]);
    t.check(
        2,
        count_regions(&trimmed).unwrap() == 3,
        "the same picture with trailing blanks stripped is padded back to width 6",
    );

    let names: [&str; 9] = [
        "empty grid",
        "one blank cell",
        "one slash splits its cell",
        "one backslash splits its cell",
        "all blank 3 x 3",
        "a diamond of four slashes",
        "four parallel slashes",
        "an X: four triangles meeting in the middle",
        "a lone row of slashes",
    ];
    let grids: Vec<Vec<String>> = vec![
        g(&[]),
        g(&[" "]),
        g(&["/"]),
        g(&["\\"]),
        g(&["   ", "   ", "   "]),
        g(&["/\\", "\\/"]),
        g(&["//", "//"]),
        g(&["\\/", "/\\"]),
        g(&["/ /"]),
    ];
    let expecteds: [i32; 9] = [0, 1, 2, 2, 1, 5, 4, 4, 3];
    let mut number: u32 = 2;
    for i in 0..names.len() {
        number += 1;
        result = count_regions(&grids[i]).unwrap();
        let oracle: i32 = count_regions_by_flood_fill(&grids[i]);
        t.check(
            number,
            result == expecteds[i] && expecteds[i] == oracle,
            &format!(
                "{} | Expected: {}, Got: {}, flood fill: {}",
                names[i], expecteds[i], result, oracle
            ),
        );
    }

    number += 1;
    let mut accepted: u32 = 0;
    let bad_grids: Vec<Vec<String>> = vec![g(&["a"]), g(&["/ x"])];
    for bad_grid in bad_grids.iter() {
        if count_regions(bad_grid).is_ok() {
            accepted += 1;
        }
    }
    t.check(
        number,
        accepted == 0,
        &format!("other characters raise IllegalArgumentException (Err) | Accepted: {}", accepted),
    );

    number += 1;
    let mut rng = Rng(119);
    let alphabet: [char; 3] = [' ', '/', '\\'];
    let mut bad: u32 = 0;
    let mut seen: BTreeSet<i32> = BTreeSet::new();
    for _round in 0..1500 {
        let rows: usize = 1 + rng.next_int(5);
        let cols: usize = 1 + rng.next_int(6);
        let mut grid: Vec<String> = Vec::new();
        for _r in 0..rows {
            let mut row: String = String::new();
            for _c in 0..cols {
                row.push(alphabet[rng.next_int(3)]);
            }
            grid.push(row);
        }
        let regions: i32 = count_regions(&grid).unwrap();
        seen.insert(regions);
        if regions != count_regions_by_flood_fill(&grid) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0 && seen.len() >= 6,
        &format!(
            "1500 seeded random grids match the 3x-upscaled flood fill (region counts seen: {:?}) | Bad: {}",
            seen, bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
