// This problem was asked by LinkedIn.
//
// A wall consists of several rows of bricks of various integer lengths and
// uniform height. Your goal is to find a vertical line going from the top to
// the bottom of the wall that cuts through the fewest number of bricks. If
// the line goes through the edge between two bricks, this does not count as a
// cut.
//
// For example, suppose the input is as follows, where values in each row
// represent the lengths of bricks in that row:
//
// [[3, 5, 1, 1],
//  [2, 3, 3, 2],
//  [5, 5],
//  [4, 4, 2],
//  [1, 3, 3, 3],
//  [1, 1, 6, 1, 1]]
//
// The best we can we do here is to draw a line after the eighth brick, which
// will only require cutting through the bricks in the third and fifth row.
//
// Given an input consisting of brick lengths for each row such as the one
// above, return the fewest number of bricks that must be cut to create a
// vertical line.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// A line at position x avoids cutting a row exactly when x is a brick boundary in that row. So count, for
/// every position, how many rows have a boundary there (the running sum of the brick lengths) and pick the
/// position with the most; every other row is cut once: answer = number of rows - max boundary count.
/// The wall's two outer edges are not allowed: the line must run inside the wall, so the last boundary of
/// each row (the wall's right edge) is left out. With no interior boundary at all, every row is cut.
///
/// (The prompt's "after the eighth brick" means the line at position 8, eight length units from the left,
/// not after the eighth brick.)
///
/// Every row must have the same total length and positive brick lengths, otherwise `Err` is returned
/// (Java threw IllegalArgumentException). An empty wall needs no cuts. Positions are summed as i64.
///
/// Time Complexity: O(total number of bricks)
/// Space Complexity: O(number of distinct boundary positions)
pub fn fewest_bricks_cut(wall: &[Vec<i32>]) -> Result<i32, String> {
    if wall.is_empty() {
        return Ok(0);
    }
    let mut width: Option<i64> = None;
    for row in wall.iter() {
        if row.is_empty() {
            return Err(String::from("rows must be non-empty, equal in total length, with positive bricks"));
        }
        let mut total: i64 = 0;
        for &brick in row.iter() {
            if brick <= 0 {
                return Err(String::from("rows must be non-empty, equal in total length, with positive bricks"));
            }
            total += brick as i64;
        }
        match width {
            None => {
                width = Some(total);
            }
            Some(w) => {
                if w != total {
                    return Err(String::from("rows must be non-empty, equal in total length, with positive bricks"));
                }
            }
        }
    }

    let mut boundaries: HashMap<i64, i32> = HashMap::new();
    let mut most_shared: i32 = 0;
    for row in wall.iter() {
        let mut position: i64 = 0;
        for i in 0..(row.len() - 1) {
            position += row[i] as i64;
            let entry = boundaries.entry(position).or_insert(0);
            *entry += 1;
            let count = *entry;
            if count > most_shared {
                most_shared = count;
            }
        }
    }
    Ok(wall.len() as i32 - most_shared)
}

/// Independent oracle: try every integer position and count the rows in which it falls strictly inside a brick.
pub fn fewest_bricks_cut_brute_force(wall: &[Vec<i32>]) -> i32 {
    if wall.is_empty() {
        return 0;
    }
    let mut width: i64 = 0;
    for &brick in wall[0].iter() {
        width += brick as i64;
    }
    let mut best: i32 = wall.len() as i32;
    let mut x: i64 = 1;
    while x < width {
        let mut cuts: i32 = 0;
        for row in wall.iter() {
            let mut start: i64 = 0;
            for &brick in row.iter() {
                if start < x && x < start + brick as i64 {
                    cuts += 1;
                }
                start += brick as i64;
            }
        }
        if cuts < best {
            best = cuts;
        }
        x += 1;
    }
    best
}

// --- Test Suite ---

/// Java's java.util.Random (48-bit LCG) so the seeded streams match the Java tests.
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: i64) -> Rng {
        Rng { seed: ((seed as u64) ^ 0x5DEECE66Du64) & ((1u64 << 48) - 1) }
    }

    fn next_bits(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66Du64).wrapping_add(0xBu64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if (bound & bound.wrapping_neg()) == bound {
            return (((bound as i64) * (self.next_bits(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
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

fn wall(rows: &[&[i32]]) -> Vec<Vec<i32>> {
    let mut result: Vec<Vec<i32>> = Vec::new();
    for row in rows.iter() {
        result.push(row.to_vec());
    }
    result
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_wall = wall(&[&[3, 5, 1, 1], &[2, 3, 3, 2], &[5, 5], &[4, 4, 2], &[1, 3, 3, 3], &[1, 1, 6, 1, 1]]);
    let result = fewest_bricks_cut(&prompt_wall).unwrap_or(-1);
    t.check(
        1,
        result == 2,
        &format!("prompt example: the line at position 8 cuts only rows 3 and 5 | Expected: 2, Got: {}", result),
    );

    let names: Vec<&str> = vec![
        "empty wall",
        "one row of bricks: cut at any joint",
        "one brick per row: every row is cut",
        "single unit-wide column",
        "all rows share a boundary",
        "no shared boundary",
        "two rows, one joint in common",
        "whole-wall edges do not count as a free line",
    ];
    let walls: Vec<Vec<Vec<i32>>> = vec![
        wall(&[]),
        wall(&[&[1, 2, 3]]),
        wall(&[&[6], &[6], &[6]]),
        wall(&[&[1], &[1]]),
        wall(&[&[2, 2], &[2, 2], &[2, 2]]),
        wall(&[&[1, 3], &[3, 1], &[2, 2]]),
        wall(&[&[1, 2, 1], &[2, 2]]),
        wall(&[&[4], &[1, 3]]),
    ];
    let expecteds: Vec<i32> = vec![0, 0, 3, 2, 0, 2, 1, 1];
    let mut number: u32 = 1;
    for i in 0..names.len() {
        number += 1;
        let result = fewest_bricks_cut(&walls[i]).unwrap_or(-1);
        t.check(
            number,
            result == expecteds[i],
            &format!("{} | Expected: {}, Got: {}", names[i], expecteds[i], result),
        );
    }

    number += 1;
    let invalid: Vec<Vec<Vec<i32>>> = vec![
        wall(&[&[1, 2], &[4]]),
        wall(&[&[0, 3], &[3]]),
        wall(&[&[]]),
        wall(&[&[-1, 4], &[3]]),
    ];
    let mut accepted: i32 = 0;
    for bad in invalid.iter() {
        if fewest_bricks_cut(bad).is_ok() {
            accepted += 1;
        }
    }
    t.check(
        number,
        accepted == 0,
        &format!("uneven rows, non-positive bricks and empty rows raise IllegalArgumentException (Err here) | Accepted: {}", accepted),
    );

    number += 1;
    let mut rng = Rng::new(104);
    let mut bad: i32 = 0;
    for _round in 0..600 {
        let width = rng.next_int(12) + 1;
        let row_count = rng.next_int(6) + 1;
        let mut random: Vec<Vec<i32>> = Vec::new();
        for _r in 0..row_count {
            let mut row: Vec<i32> = Vec::new();
            let mut remaining = width;
            while remaining > 0 {
                let brick = rng.next_int(remaining) + 1;
                row.push(brick);
                remaining -= brick;
            }
            random.push(row);
        }
        let fast = fewest_bricks_cut(&random).unwrap_or(-1);
        if fast != fewest_bricks_cut_brute_force(&random) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("600 seeded random walls match trying every position | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
