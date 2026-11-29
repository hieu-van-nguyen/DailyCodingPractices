// This problem was asked by Palantir.
//
// A typical American-style crossword puzzle grid is an N x N matrix with
// black and white squares, which obeys the following rules:
//
// Every white square must be part of an "across" word and a "down" word.
// No word can be fewer than three letters long.
// Every white square must be reachable from every other white square.
// The grid is rotationally symmetric (for example, the colors of the top left
// and bottom right squares must match).
// Write a program to determine whether a given matrix qualifies as a
// crossword grid.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;
use std::collections::VecDeque;

pub const BLACK: char = '#';

/// A cell of any type: only the string "#" or the character '#' is black, so letters or numbers are white.
#[derive(Debug, Clone, PartialEq)]
pub enum Cell {
    Str(String),
    Int(i32),
    Ch(char),
}

// --- adapters: BLACK ('#') is a black square and anything else is a white one ---

fn to_white_strings(grid: &[String]) -> Result<Vec<Vec<bool>>, String> {
    let n = grid.len();
    let mut white: Vec<Vec<bool>> = Vec::new();
    for row in grid.iter() {
        let chars: Vec<char> = row.chars().collect();
        if chars.len() != n {
            return Err("the grid must be square".to_string());
        }
        let mut line: Vec<bool> = Vec::new();
        for c in 0..n {
            line.push(chars[c] != BLACK);
        }
        white.push(line);
    }
    Ok(white)
}

fn to_white_chars(grid: &[Vec<char>]) -> Result<Vec<Vec<bool>>, String> {
    let n = grid.len();
    let mut white: Vec<Vec<bool>> = Vec::new();
    for row in grid.iter() {
        if row.len() != n {
            return Err("the grid must be square".to_string());
        }
        let mut line: Vec<bool> = Vec::new();
        for c in 0..n {
            line.push(row[c] != BLACK);
        }
        white.push(line);
    }
    Ok(white)
}

fn to_white_cells(grid: &[Vec<Cell>]) -> Result<Vec<Vec<bool>>, String> {
    let n = grid.len();
    let mut white: Vec<Vec<bool>> = Vec::new();
    for row in grid.iter() {
        if row.len() != n {
            return Err("the grid must be square".to_string());
        }
        let mut line: Vec<bool> = Vec::new();
        for c in 0..n {
            let black = match &row[c] {
                Cell::Str(s) => s == "#",
                Cell::Ch(ch) => *ch == BLACK,
                Cell::Int(_) => false,
            };
            line.push(!black);
        }
        white.push(line);
    }
    Ok(white)
}

pub fn is_valid_crossword(grid: &[String]) -> Result<bool, String> {
    let white = to_white_strings(grid)?;
    Ok(is_valid_crossword_white(&white))
}

pub fn is_valid_crossword_chars(grid: &[Vec<char>]) -> Result<bool, String> {
    let white = to_white_chars(grid)?;
    Ok(is_valid_crossword_white(&white))
}

/// Cells of any type: only the string "#" or the character '#' is black, so letters or numbers are white.
pub fn is_valid_crossword_cells(grid: &[Vec<Cell>]) -> Result<bool, String> {
    let white = to_white_cells(grid)?;
    Ok(is_valid_crossword_white(&white))
}

/// The grid is N strings of N cells; BLACK ('#') is a black square and anything else is a white one. The four
/// rules become:
/// 1. Across and down words: a white square's across word is the run of white squares around it in its row, its
///    down word the run in its column, and each must be 3 or more squares long. A run of 1 is not a word (the
///    square would lack an across or a down word entirely) and a run of 2 is a word that is too short. So every
///    white square must sit in a horizontal run AND a vertical run of length at least 3, which covers the first
///    two rules together.
/// 2. Connectivity: a flood fill from any white square must reach all the white squares (moving up, down,
///    left, right).
/// 3. Rotational symmetry: cell (r, c) and cell (N-1-r, N-1-c) have the same colour, a 180 degree turn.
///
/// A grid that is not square returns Err. An empty grid has no squares to violate any rule and is valid; an
/// all-black grid has no white squares and is valid too (there is nothing to connect or fill).
///
/// Time Complexity: O(N^2)
/// Space Complexity: O(N^2)
fn is_valid_crossword_white(white: &[Vec<bool>]) -> bool {
    let n = white.len();

    for r in 0..n {
        // rule 4: 180 degree symmetry
        for c in 0..n {
            if white[r][c] != white[n - 1 - r][n - 1 - c] {
                return false;
            }
        }
    }

    // length of the run each cell belongs to
    let mut across: Vec<Vec<usize>> = vec![vec![0; n]; n];
    let mut down: Vec<Vec<usize>> = vec![vec![0; n]; n];
    for r in 0..n {
        let mut c = 0;
        while c < n {
            if !white[r][c] {
                c += 1;
                continue;
            }
            let mut end = c;
            while end < n && white[r][end] {
                end += 1;
            }
            for k in c..end {
                across[r][k] = end - c;
            }
            c = end;
        }
    }
    for c in 0..n {
        let mut r = 0;
        while r < n {
            if !white[r][c] {
                r += 1;
                continue;
            }
            let mut end = r;
            while end < n && white[end][c] {
                end += 1;
            }
            for k in r..end {
                down[k][c] = end - r;
            }
            r = end;
        }
    }
    let mut white_count: usize = 0;
    let mut first: Option<(usize, usize)> = None;
    for r in 0..n {
        for c in 0..n {
            if white[r][c] {
                if across[r][c] < 3 || down[r][c] < 3 {
                    // rules 1 and 2
                    return false;
                }
                if first.is_none() {
                    first = Some((r, c));
                }
                white_count += 1;
            }
        }
    }

    if white_count > 0 {
        // rule 3: connected
        let (fr, fc) = first.unwrap();
        let mut seen: Vec<Vec<bool>> = vec![vec![false; n]; n];
        let mut queue: VecDeque<(usize, usize)> = VecDeque::new();
        seen[fr][fc] = true;
        queue.push_back((fr, fc));
        let mut reached: usize = 1;
        let steps: [(i32, i32); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];
        while let Some((cr, cc)) = queue.pop_front() {
            for &(dr, dc) in steps.iter() {
                let nr = cr as i32 + dr;
                let nc = cc as i32 + dc;
                if nr >= 0 && (nr as usize) < n && nc >= 0 && (nc as usize) < n {
                    let ur = nr as usize;
                    let uc = nc as usize;
                    if white[ur][uc] && !seen[ur][uc] {
                        seen[ur][uc] = true;
                        reached += 1;
                        queue.push_back((ur, uc));
                    }
                }
            }
        }
        if reached != white_count {
            return false;
        }
    }
    true
}

pub fn is_valid_crossword_by_words(grid: &[String]) -> Result<bool, String> {
    let white = to_white_strings(grid)?;
    Ok(is_valid_crossword_by_words_white(&white))
}

pub fn is_valid_crossword_by_words_chars(grid: &[Vec<char>]) -> Result<bool, String> {
    let white = to_white_chars(grid)?;
    Ok(is_valid_crossword_by_words_white(&white))
}

/// Independent oracle: extract the actual words (maximal runs of white squares, found by splitting each row and
/// column string on black squares), and check the rules on those words and on the cells.
fn is_valid_crossword_by_words_white(white_cells: &[Vec<bool>]) -> bool {
    let n = white_cells.len();
    let mut rows: Vec<Vec<char>> = Vec::new();
    for r in 0..n {
        let mut sb: Vec<char> = Vec::new();
        for c in 0..n {
            sb.push(if white_cells[r][c] { '.' } else { BLACK });
        }
        rows.push(sb);
    }
    let mut cols: Vec<Vec<char>> = Vec::new();
    for c in 0..n {
        let mut sb: Vec<char> = Vec::new();
        for r in 0..n {
            sb.push(rows[r][c]);
        }
        cols.push(sb);
    }

    let across = slots(&rows);
    let down = slots(&cols);
    for slot in across.iter() {
        if slot.2 < 3 {
            return false;
        }
    }
    for slot in down.iter() {
        if slot.2 < 3 {
            return false;
        }
    }
    let mut covered_across: HashSet<usize> = HashSet::new();
    for slot in across.iter() {
        for c in slot.1..(slot.1 + slot.2) {
            covered_across.insert(slot.0 * n + c);
        }
    }
    let mut covered_down: HashSet<usize> = HashSet::new();
    for slot in down.iter() {
        for r in slot.1..(slot.1 + slot.2) {
            covered_down.insert(r * n + slot.0);
        }
    }
    let mut white: HashSet<usize> = HashSet::new();
    for r in 0..n {
        for c in 0..n {
            if rows[r][c] == '.' {
                white.insert(r * n + c);
            }
        }
    }
    if white != covered_across || white != covered_down {
        return false;
    }
    for r in 0..n {
        for c in 0..n {
            if (rows[r][c] == '.') != (rows[n - 1 - r][n - 1 - c] == '.') {
                return false;
            }
        }
    }
    if !white.is_empty() {
        // connectivity by repeatedly growing a region
        let mut region: HashSet<usize> = HashSet::new();
        let start: usize = *white.iter().next().unwrap();
        region.insert(start);
        let mut grew = true;
        while grew {
            grew = false;
            let snapshot: Vec<usize> = region.iter().cloned().collect();
            for cell in snapshot {
                let r = (cell / n) as i32;
                let c = (cell % n) as i32;
                let neighbours: [(i32, i32); 4] = [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)];
                for &(nbr, nbc) in neighbours.iter() {
                    if nbr < 0 || nbr >= n as i32 || nbc < 0 || nbc >= n as i32 {
                        continue;
                    }
                    let code = (nbr as usize) * n + (nbc as usize);
                    if white.contains(&code) && !region.contains(&code) {
                        region.insert(code);
                        grew = true;
                    }
                }
            }
        }
        if region != white {
            return false;
        }
    }
    true
}

/// Each slot is (line_index, start_position, length): a maximal run of non-black characters in a line.
fn slots(lines: &[Vec<char>]) -> Vec<(usize, usize, usize)> {
    let mut found: Vec<(usize, usize, usize)> = Vec::new();
    for index in 0..lines.len() {
        let line: String = lines[index].iter().collect();
        let mut position: usize = 0;
        for piece in line.split(BLACK) {
            let len = piece.chars().count();
            if len > 0 {
                found.push((index, position, len));
            }
            position += len + 1;
        }
    }
    found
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

    fn next_int(&mut self, bound: u64) -> u64 {
        self.next_u64() % bound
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

fn grid_of(rows: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for r in rows.iter() {
        out.push(r.to_string());
    }
    out
}

fn repeat(row: &str, times: usize) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for _ in 0..times {
        out.push(row.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let test_cases: Vec<(&str, Vec<String>, bool)> = vec![
        ("empty grid", Vec::new(), true),
        ("a single black square", grid_of(&["#"]), true),
        ("a single white square (a word of length 1)", grid_of(&["."]), false),
        ("3 x 3 all white", grid_of(&["...", "...", "..."]), true),
        ("5 x 5 all white", repeat(".....", 5), true),
        ("2 x 2 all white (words of length 2)", grid_of(&["..", ".."]), false),
        (
            "5 x 5 with a black centre: runs of length 2",
            grid_of(&[".....", ".....", "..#..", ".....", "....."]),
            false,
        ),
        (
            "5 x 5 with all four corners black: symmetric, every run has 3 squares",
            grid_of(&["#...#", ".....", ".....", ".....", "#...#"]),
            true,
        ),
        (
            "a symmetric 7 x 7 pattern with black squares",
            grid_of(&["...#...", ".......", ".......", "##...##", ".......", ".......", "...#..."]),
            true,
        ),
        (
            "a white square isolated in a black wall has runs of length 1",
            grid_of(&["...#...", "...#...", "...#...", "###.###", "...#...", "...#...", "...#..."]),
            false,
        ),
        ("not symmetric", grid_of(&["#....", ".....", ".....", ".....", "....."]), false),
        (
            "four 3 x 3 blocks cut apart by a black cross: symmetric, all runs are 3 long, but not connected",
            grid_of(&["...#...", "...#...", "...#...", "#######", "...#...", "...#...", "...#..."]),
            false,
        ),
        ("all black 3 x 3", grid_of(&["###", "###", "###"]), true),
        (
            "a column of black squares making two 3-wide blocks, 7 x 7 split",
            repeat(".#.#.#.", 7),
            false,
        ),
    ];
    let mut number: u32 = 0;
    for test_case in test_cases.iter() {
        number += 1;
        let grid: &Vec<String> = &test_case.1;
        let expected: bool = test_case.2;
        let result: bool = is_valid_crossword(grid).unwrap();
        let oracle: bool = is_valid_crossword_by_words(grid).unwrap();
        t.check(
            number,
            result == expected && oracle == expected,
            &format!(
                "{} | Expected: {}, Got: {}, word-extraction oracle: {}",
                test_case.0, expected, result, oracle
            ),
        );
    }

    number += 1;
    let mut errors: Vec<String> = Vec::new();
    let bads: Vec<Vec<String>> = vec![grid_of(&["...", ".."]), grid_of(&["....", "....", "...."])];
    for bad in bads.iter() {
        if is_valid_crossword(bad).is_ok() {
            errors.push(format!("{:?}", bad));
        }
    }
    t.check(number, errors.is_empty(), "non-square grids are rejected with an error");

    number += 1;
    let mut letters: Vec<Vec<Cell>> = Vec::new();
    for row in ["abc", "def", "ghi"].iter() {
        let mut line: Vec<Cell> = Vec::new();
        for ch in row.chars() {
            line.push(Cell::Str(ch.to_string()));
        }
        letters.push(line);
    }
    let mut numbers: Vec<Vec<Cell>> = Vec::new();
    for _ in 0..3 {
        numbers.push(vec![Cell::Int(0), Cell::Int(0), Cell::Int(0)]);
    }
    t.check(
        number,
        is_valid_crossword_cells(&letters).unwrap() && is_valid_crossword_cells(&numbers).unwrap(),
        "any non-'#' cell is white, so letters or numbers work too",
    );

    number += 1;
    let mut rng = Rng::new(157);
    let mut bad: Vec<String> = Vec::new();
    let mut valid_count: u32 = 0;
    let mut invalid_count: u32 = 0;
    for _round in 0..4000 {
        let n: usize = 1 + rng.next_int(8) as usize;
        let mut grid: Vec<Vec<char>> = vec![vec!['.'; n]; n];
        for r in 0..n {
            for c in 0..n {
                grid[r][c] = if rng.next_f64() < 0.15 { BLACK } else { '.' };
            }
        }
        if rng.next_f64() < 0.8 {
            // make it symmetric most of the time
            for r in 0..n {
                for c in 0..n {
                    let v = grid[r][c];
                    grid[n - 1 - r][n - 1 - c] = v;
                }
            }
        }
        let result: bool = is_valid_crossword_chars(&grid).unwrap();
        if result {
            valid_count += 1;
        } else {
            invalid_count += 1;
        }
        if result != is_valid_crossword_by_words_chars(&grid).unwrap() {
            let mut rows: Vec<String> = Vec::new();
            for row in grid.iter() {
                let s: String = row.iter().collect();
                rows.push(s);
            }
            bad.push(format!("{:?}", rows));
        }
    }
    let ok = bad.is_empty() && valid_count > 100 && invalid_count > 100;
    let bad_text: String = if bad.is_empty() { "[]".to_string() } else { format!("[{}]", bad[0]) };
    t.check(
        number,
        ok,
        &format!(
            "4000 seeded random grids match the word-extraction oracle ({} valid, {} invalid) | Bad: {}",
            valid_count, invalid_count, bad_text
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
