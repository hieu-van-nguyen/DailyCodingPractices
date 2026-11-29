// This problem was asked by Google.
//
// You are given an M by N matrix consisting of booleans that represents a
// board. Each True boolean represents a wall. Each False boolean represents
// a tile you can walk on.
//
// Given this matrix, a start coordinate, and an end coordinate, return the
// minimum number of steps required to reach the end coordinate from the
// start. If there is no possible path, then return null. You can move up,
// left, down, and right. You cannot move through walls. You cannot wrap
// around the edges of the board.
//
// For example, given the following board:
//
// [[f, f, f, f],
//  [t, t, f, t],
//  [f, f, f, f],
//  [f, f, f, f]]
//
// and start = (3, 0) (bottom left) and end = (0, 0) (top left), the minimum
// number of steps required to reach the end is 7, since we would need to go
// through (1, 2) because there is a wall everywhere else on the second row.
//
// (Rust: the board is a &[Vec<bool>] where true is a wall; coordinates are &[i32] holding [row, col];
// "null" is None.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::VecDeque;

const MOVES: [(i32, i32); 4] = [(-1, 0), (1, 0), (0, -1), (0, 1)];

/// Plain BFS over the grid graph: every edge (move to an adjacent, in-bounds, non-wall tile) has weight 1, so
/// the first time BFS reaches `end` it has done so in the fewest possible steps.
///
/// Coordinates are [row, col], matching the board's own indexing. Returns Ok(None) when there is no path, the
/// board is empty, a coordinate is out of bounds, or the start or end is a wall. A coordinate that is not a
/// pair gives Err.
///
/// Time Complexity: O(M * N)
/// Space Complexity: O(M * N)
pub fn shortest_path(board: &[Vec<bool>], start: &[i32], end: &[i32]) -> Result<Option<i32>, String> {
    if start.len() != 2 || end.len() != 2 {
        return Err("coordinates must be [row, col]".to_string());
    }
    if board.is_empty() || board[0].is_empty() {
        return Ok(None);
    }

    let rows: i32 = board.len() as i32;
    let cols: i32 = board[0].len() as i32;
    let sr: i32 = start[0];
    let sc: i32 = start[1];
    let er: i32 = end[0];
    let ec: i32 = end[1];

    if !in_bounds(rows, cols, sr, sc) || !in_bounds(rows, cols, er, ec) {
        return Ok(None);
    }
    if board[sr as usize][sc as usize] || board[er as usize][ec as usize] {
        return Ok(None);
    }
    if sr == er && sc == ec {
        return Ok(Some(0));
    }

    let mut visited: Vec<Vec<bool>> = vec![vec![false; cols as usize]; rows as usize];
    visited[sr as usize][sc as usize] = true;
    let mut queue: VecDeque<(i32, i32, i32)> = VecDeque::new();
    queue.push_back((sr, sc, 0));

    while let Some(current) = queue.pop_front() {
        for mv in MOVES.iter() {
            let nr: i32 = current.0 + mv.0;
            let nc: i32 = current.1 + mv.1;
            if in_bounds(rows, cols, nr, nc)
                && !visited[nr as usize][nc as usize]
                && !board[nr as usize][nc as usize]
            {
                if nr == er && nc == ec {
                    return Ok(Some(current.2 + 1));
                }
                visited[nr as usize][nc as usize] = true;
                queue.push_back((nr, nc, current.2 + 1));
            }
        }
    }
    Ok(None)
}

fn in_bounds(rows: i32, cols: i32, r: i32, c: i32) -> bool {
    0 <= r && r < rows && 0 <= c && c < cols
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

    let f = false;
    let w = true;

    let board: Vec<Vec<bool>> = vec![
        vec![f, f, f, f],
        vec![w, w, f, w],
        vec![f, f, f, f],
        vec![f, f, f, f],
    ];

    let boards: Vec<Vec<Vec<bool>>> = vec![
        board.clone(),
        board.clone(),
        vec![vec![f]],
        vec![vec![f, w], vec![w, f]],
        board.clone(),
    ];
    let starts: [[i32; 2]; 5] = [[3, 0], [0, 0], [0, 0], [0, 0], [3, 0]];
    let ends: [[i32; 2]; 5] = [[0, 0], [0, 0], [0, 0], [1, 1], [0, 3]];
    let expecteds: [Option<i32>; 5] = [Some(7), Some(0), Some(0), None, Some(6)];
    let notes: [&str; 5] = [
        "",
        "  start == end",
        "  single tile",
        "  fully blocked, no path exists",
        "  detour around the row-1 wall, then along row 0",
    ];

    let mut number: u32 = 0;
    for i in 0..boards.len() {
        number += 1;
        let result: Option<i32> = shortest_path(&boards[i], &starts[i], &ends[i]).unwrap();
        let ok: bool = result == expecteds[i];
        t.check(
            number,
            ok,
            &format!(
                "start={:?}, end={:?} | Expected: {:?}, Got: {:?}{}",
                starts[i], ends[i], expecteds[i], result, notes[i]
            ),
        );
    }

    // Extras for the validation paths the Python code also has.
    number += 1;
    let empty_board: Vec<Vec<bool>> = Vec::new();
    let c1: bool = shortest_path(&empty_board, &[0, 0], &[0, 0]).unwrap().is_none();
    let c2: bool = shortest_path(&board, &[-1, 0], &[0, 0]).unwrap().is_none();
    let c3: bool = shortest_path(&board, &[0, 0], &[4, 0]).unwrap().is_none();
    let c4: bool = shortest_path(&board, &[1, 0], &[0, 0]).unwrap().is_none();
    let c5: bool = shortest_path(&board, &[0, 0], &[1, 1]).unwrap().is_none();
    t.check(
        number,
        c1 && c2 && c3 && c4 && c5,
        "empty board, out-of-bounds coordinates and wall start/end all give null",
    );

    number += 1;
    let open: Vec<Vec<bool>> = vec![vec![false; 500]; 500];
    let far: Option<i32> = shortest_path(&open, &[0, 0], &[499, 499]).unwrap();
    t.check(
        number,
        far == Some(998),
        &format!("a 500 x 500 open board needs 998 steps corner to corner | Got: {:?}", far),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
