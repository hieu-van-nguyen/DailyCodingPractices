// This problem was asked by Dropbox.
//
// Conway's Game of Life takes place on an infinite two-dimensional board of
// square cells. Each cell is either dead or alive, and at each tick, the
// following rules apply:
//
// Any live cell with less than two live neighbours dies.
// Any live cell with two or three live neighbours remains living.
// Any live cell with more than three live neighbours dies.
// Any dead cell with exactly three live neighbours becomes a live cell.
// A cell neighbours another cell if it is horizontally, vertically, or
// diagonally adjacent.
//
// Implement Conway's Game of Life. It should be able to be initialized with
// a starting list of live cell coordinates and the number of steps it
// should run for. Once initialized, it should print out the board state at
// each step. Since it's an infinite board, print out only the relevant
// coordinates, i.e. from the top-leftmost live cell to bottom-rightmost
// live cell.
//
// You can represent a live cell with an asterisk (*) and a dead cell with a
// dot (.).

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::collections::HashSet;

/// A cell coordinate (row, column). Coordinates must stay well inside the i32 range (no overflow handling).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct Cell {
    pub row: i32,
    pub col: i32,
}

pub fn cell(row: i32, col: i32) -> Cell {
    Cell { row, col }
}

const NEIGHBOR_OFFSETS: [(i32, i32); 8] = [
    (-1, -1),
    (-1, 0),
    (-1, 1),
    (0, -1),
    (0, 1),
    (1, -1),
    (1, 0),
    (1, 1),
];

/// Sparse representation: only live cells are tracked, so the "infinite" board costs nothing when mostly dead.
/// Neighbor counts are tallied by incrementing a counter for every neighbor of every live cell -- a dead cell
/// that ends up alive next tick will show up here even though it was never itself alive this tick.
///
/// Time Complexity: O(L), where L is the number of live cells (each has a constant 8 neighbors)
/// Space Complexity: O(L)
pub fn step(live_cells: &HashSet<Cell>) -> HashSet<Cell> {
    let mut neighbor_counts: HashMap<Cell, i32> = HashMap::new();
    for c in live_cells.iter() {
        for &(dr, dc) in NEIGHBOR_OFFSETS.iter() {
            let key = Cell {
                row: c.row + dr,
                col: c.col + dc,
            };
            let counter = neighbor_counts.entry(key).or_insert(0);
            *counter += 1;
        }
    }

    let mut next_live: HashSet<Cell> = HashSet::new();
    for (key, &count) in neighbor_counts.iter() {
        if count == 3 || (count == 2 && live_cells.contains(key)) {
            next_live.insert(*key);
        }
    }
    next_live
}

/// Renders only the bounding box from the top-leftmost to the bottom-rightmost live cell. An empty board
/// renders as an empty list of lines.
pub fn render(live_cells: &HashSet<Cell>) -> Vec<String> {
    if live_cells.is_empty() {
        return Vec::new();
    }

    let mut min_r = i32::MAX;
    let mut max_r = i32::MIN;
    let mut min_c = i32::MAX;
    let mut max_c = i32::MIN;
    for c in live_cells.iter() {
        min_r = min_r.min(c.row);
        max_r = max_r.max(c.row);
        min_c = min_c.min(c.col);
        max_c = max_c.max(c.col);
    }

    let mut lines: Vec<String> = Vec::new();
    for r in min_r..=max_r {
        let mut line = String::new();
        for c in min_c..=max_c {
            line.push(if live_cells.contains(&Cell { row: r, col: c }) {
                '*'
            } else {
                '.'
            });
        }
        lines.push(line);
    }
    lines
}

/// Returns a list of board renders, one per tick, starting with the initial state (tick 0) through
/// `steps` ticks later. A non-positive `steps` yields just the initial render.
pub fn simulate(initial_live_cells: &[Cell], steps: i32) -> Vec<Vec<String>> {
    let mut live_cells: HashSet<Cell> = initial_live_cells.iter().cloned().collect();
    let mut boards: Vec<Vec<String>> = Vec::new();
    boards.push(render(&live_cells));

    for _i in 0..steps {
        live_cells = step(&live_cells);
        boards.push(render(&live_cells));
    }
    boards
}

/// Prints every board of `simulate`, separated by a blank line, as the prompt asks.
pub fn print_simulation(initial_live_cells: &[Cell], steps: i32) {
    for board in simulate(initial_live_cells, steps).iter() {
        for line in board.iter() {
            println!("{}", line);
        }
        println!();
    }
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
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

fn strs(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

fn set_of(cells: &[Cell]) -> HashSet<Cell> {
    cells.iter().cloned().collect()
}

/// Independent oracle: a dense padded grid (the pattern cannot grow beyond the padding in the steps tested).
fn dense_steps(start: &HashSet<Cell>, steps: i32, pad: i32, size: i32) -> HashSet<Cell> {
    let n: usize = (size + 2 * pad) as usize;
    let mut grid: Vec<Vec<bool>> = vec![vec![false; n]; n];
    for c in start.iter() {
        grid[(c.row + pad) as usize][(c.col + pad) as usize] = true;
    }
    for _s in 0..steps {
        let mut next: Vec<Vec<bool>> = vec![vec![false; n]; n];
        for r in 0..n {
            for c in 0..n {
                let mut count = 0;
                for dr in -1i32..=1 {
                    for dc in -1i32..=1 {
                        let rr = r as i32 + dr;
                        let cc = c as i32 + dc;
                        if (dr != 0 || dc != 0)
                            && rr >= 0
                            && (rr as usize) < n
                            && cc >= 0
                            && (cc as usize) < n
                            && grid[rr as usize][cc as usize]
                        {
                            count += 1;
                        }
                    }
                }
                next[r][c] = count == 3 || (count == 2 && grid[r][c]);
            }
        }
        grid = next;
    }
    let mut result: HashSet<Cell> = HashSet::new();
    for r in 0..n {
        for c in 0..n {
            if grid[r][c] {
                result.insert(Cell {
                    row: r as i32 - pad,
                    col: c as i32 - pad,
                });
            }
        }
    }
    result
}

fn main() {
    let mut t = Tester { failures: 0 };

    // Blinker: a 3-cell horizontal line oscillates with a 3-cell vertical line every other tick.
    let blinker: Vec<Cell> = vec![cell(0, 0), cell(0, 1), cell(0, 2)];
    let boards = simulate(&blinker, 2);

    let expected_tick0 = strs(&["***"]);
    // Vertical blinker after one tick is the column through (0,1): live cells become {(-1, 1), (0, 1), (1, 1)},
    // which renders as a single-column 3-row board.
    let expected_tick1 = strs(&["*", "*", "*"]);
    let expected_tick2 = strs(&["***"]); // back to horizontal (period-2 oscillator)

    t.check(1, boards[0] == expected_tick0, &format!("Tick 0: {:?}", boards[0]));
    t.check(2, boards[1] == expected_tick1, &format!("Tick 1: {:?}", boards[1]));
    t.check(3, boards[2] == expected_tick2, &format!("Tick 2: {:?}", boards[2]));

    // Single live cell dies out completely within one tick.
    let dead_boards = simulate(&[cell(5, 5)], 1);
    t.check(4, dead_boards[0] == strs(&["*"]), &format!("Tick 0: {:?}", dead_boards[0]));
    t.check(5, dead_boards[1].is_empty(), &format!("Tick 1 (died out): {:?}", dead_boards[1]));

    // Empty starting board stays empty.
    let empty_boards = simulate(&[], 1);
    t.check(
        6,
        empty_boards[0].is_empty() && empty_boards[1].is_empty(),
        "Empty board stays empty",
    );

    // Extra (Java): a 2x2 block is a still life.
    let block = set_of(&[cell(0, 0), cell(0, 1), cell(1, 0), cell(1, 1)]);
    t.check(7, step(&block) == block, "a 2x2 block is a still life");

    // Extra (Java): a glider moves one cell down and right every 4 ticks, including through negative coordinates.
    let glider = set_of(&[cell(-3, -2), cell(-2, -1), cell(-1, -3), cell(-1, -2), cell(-1, -1)]);
    let mut moved: HashSet<Cell> = glider.clone();
    for _i in 0..4 {
        moved = step(&moved);
    }
    let mut expected_glider: HashSet<Cell> = HashSet::new();
    for c in glider.iter() {
        expected_glider.insert(Cell {
            row: c.row + 1,
            col: c.col + 1,
        });
    }
    t.check(
        8,
        moved == expected_glider,
        "a glider translates by (1, 1) after 4 ticks (negative coordinates work)",
    );

    // Extra (Java): 200 seeded random 8x8 patterns match a dense-grid simulation for 5 ticks.
    let mut rng = Rng::new(77);
    let mut bad: u32 = 0;
    for _round in 0..200 {
        let mut start: HashSet<Cell> = HashSet::new();
        for r in 0..8 {
            for c in 0..8 {
                if rng.next_f64() < 0.4 {
                    start.insert(Cell { row: r, col: c });
                }
            }
        }
        let mut sparse: HashSet<Cell> = start.clone();
        for _i in 0..5 {
            sparse = step(&sparse);
        }
        if sparse != dense_steps(&start, 5, 8, 8) {
            bad += 1;
        }
    }
    t.check(
        9,
        bad == 0,
        &format!("200 seeded random patterns match a dense-grid oracle over 5 ticks | Bad: {}", bad),
    );

    // Extra (Java): the render covers exactly the bounding box of the live cells.
    let l_shape = render(&set_of(&[cell(2, 3), cell(4, 3), cell(4, 5)]));
    t.check(
        10,
        l_shape == strs(&["*..", "...", "*.*"]),
        &format!("render shows only the bounding box | Got: {:?}", l_shape),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
