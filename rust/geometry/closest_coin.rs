// This problem was asked by Google.
//
// You are writing an AI for a 2D map game. You are somewhere in a 2D grid, and there are coins strewn about over the map.
//
// Given the position of all the coins and your current position, find the closest coin to you in terms of Manhattan distance. That is, you can move around up, down, left, and right, but not diagonally. If there are multiple possible closest coins, return any of them.
//
// For example, given the following map, where you are x, coins are o, and empty spaces are . (top left is 0, 0):
//
// ---------------------
// | . | . | x | . | o |
// ---------------------
// | o | . | . | . | . |
// ---------------------
// | o | . | . | . | o |
// ---------------------
// | . | . | o | . | . |
// ---------------------
// return (0, 4), since that coin is closest. This map would be represented in our question as:
//
// Our position: (0, 2)
// Coins: [(0, 4), (1, 0), (2, 0), (3, 2)]
//
// (In Rust a position or coin is a [i32; 2] {row, column}.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::VecDeque;

/// One pass computing |row difference| + |column difference| to every coin and keeping the smallest. With no
/// obstacles on the map the walking distance up, down, left and right equals the Manhattan distance, so
/// nothing more is needed. Ties go to the coin that appears first in the slice (the prompt allows any).
/// Returns None when there are no coins. Distances are computed in i64 arithmetic, so extreme i32
/// coordinates cannot overflow.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn closest_coin(position: [i32; 2], coins: &[[i32; 2]]) -> Option<[i32; 2]> {
    let mut best: Option<[i32; 2]> = None;
    let mut best_distance: i64 = 0;
    for coin in coins.iter() {
        let distance: i64 = ((coin[0] as i64) - (position[0] as i64)).abs()
            + ((coin[1] as i64) - (position[1] as i64)).abs();
        if best.is_none() || distance < best_distance {
            best = Some(*coin);
            best_distance = distance;
        }
    }
    best
}

/// Independent oracle: breadth-first search over a size x size open grid using only up/down/left/right steps.
/// Returns the number of steps, or -1 (Python's None) when the target is not reachable.
pub fn walking_distance(start: [i32; 2], target: [i32; 2], size: i32) -> i32 {
    let n: usize = size as usize;
    let mut dist: Vec<Vec<i32>> = vec![vec![-1; n]; n];
    dist[start[0] as usize][start[1] as usize] = 0;
    let mut queue: VecDeque<[i32; 2]> = VecDeque::new();
    queue.push_back(start);
    let steps: [[i32; 2]; 4] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while let Some(cell) = queue.pop_front() {
        if cell[0] == target[0] && cell[1] == target[1] {
            return dist[cell[0] as usize][cell[1] as usize];
        }
        for step in steps.iter() {
            let row: i32 = cell[0] + step[0];
            let col: i32 = cell[1] + step[1];
            if row >= 0 && row < size && col >= 0 && col < size && dist[row as usize][col as usize] < 0 {
                dist[row as usize][col as usize] = dist[cell[0] as usize][cell[1] as usize] + 1;
                queue.push_back([row, col]);
            }
        }
    }
    -1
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

fn show(point: Option<[i32; 2]>) -> String {
    match point {
        None => "null".to_string(),
        Some(p) => format!("({}, {})", p[0], p[1]),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: Option<[i32; 2]> = closest_coin([0, 2], &[[0, 4], [1, 0], [2, 0], [3, 2]]);
    t.check(1, result == Some([0, 4]), &format!("prompt example | Expected: (0, 4), Got: {}", show(result)));

    let positions: Vec<[i32; 2]> = vec![[0, 0], [0, 0], [2, 2], [0, 0], [0, 0], [5, 5], [0, 0]];
    let coin_sets: Vec<Vec<[i32; 2]>> = vec![
        vec![],
        vec![[5, 5]],
        vec![[2, 2], [0, 0]], // standing on a coin
        vec![[3, 0], [0, 2], [1, 0]],
        vec![[0, 3], [3, 0]], // tie: the first one listed
        vec![[0, 5], [5, 0], [9, 9], [6, 6]],
        vec![[-1, -1], [4, 4]], // negative coordinates are fine
    ];
    let expecteds: Vec<Option<[i32; 2]>> = vec![
        None,
        Some([5, 5]),
        Some([2, 2]),
        Some([1, 0]),
        Some([0, 3]),
        Some([6, 6]),
        Some([-1, -1]),
    ];
    let mut number: u32 = 1;
    for i in 0..positions.len() {
        number += 1;
        result = closest_coin(positions[i], &coin_sets[i]);
        t.check(
            number,
            result == expecteds[i],
            &format!(
                "from {}, {} coins | Expected: {}, Got: {}",
                show(Some(positions[i])),
                coin_sets[i].len(),
                show(expecteds[i]),
                show(result)
            ),
        );
    }

    number += 1;
    let mut rng = Rng(182);
    let mut bad: i32 = 0;
    for _round in 0..500 {
        let size: i32 = rng.next_int(8) + 2;
        let mut cells: Vec<i32> = Vec::new(); // insertion-ordered set
        let count: i32 = rng.next_int(8) + 1;
        for _i in 0..count {
            let row: i32 = rng.next_int(size);
            let col: i32 = rng.next_int(size);
            let cell: i32 = row * size + col;
            if !cells.contains(&cell) {
                cells.push(cell);
            }
        }
        let mut coins: Vec<[i32; 2]> = Vec::new();
        for cell in cells.iter() {
            coins.push([*cell / size, *cell % size]);
        }
        let pos_row: i32 = rng.next_int(size);
        let pos_col: i32 = rng.next_int(size);
        let position: [i32; 2] = [pos_row, pos_col];
        let found: Option<[i32; 2]> = closest_coin(position, &coins);
        let mut best: i32 = i32::MAX;
        for coin in coins.iter() {
            let d: i32 = walking_distance(position, *coin, size);
            if d < best {
                best = d;
            }
        }
        let mut is_coin: bool = false;
        let mut found_distance: i32 = -2;
        if let Some(f) = found {
            is_coin = coins.contains(&f);
            found_distance = walking_distance(position, f, size);
        }
        if !is_coin || found_distance != best {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "500 seeded random maps: the coin returned is a coin at the true walking distance minimum (checked by breadth-first search) | Bad: {}",
            bad
        ),
    );

    number += 1;
    let mut many: Vec<[i32; 2]> = Vec::new();
    for i in 1..=200_000i32 {
        many.push([i, -i]);
    }
    t.check(
        number,
        closest_coin([0, 0], &many) == Some([1, -1]),
        "200000 coins in a single pass",
    );

    number += 1;
    result = closest_coin([i32::MIN, i32::MIN], &[[i32::MAX, i32::MAX], [0, 0]]);
    t.check(
        number,
        result == Some([0, 0]),
        &format!(
            "extreme int coordinates: distances are computed as i64 without overflow | Got: {}",
            show(result)
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
