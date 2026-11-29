// This problem was asked by Flipkart.
//
// Starting from 0 on a number line, you would like to make a series of jumps that lead to the integer N.
//
// On the ith jump, you may move exactly i places to the left or right.
//
// Find a path with the fewest number of jumps required to get from 0 to N.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Returns the signed jumps, e.g. [+1, +2, -3, +4] (jump i has size i and a direction), of a shortest path
/// from 0 to n.
///
/// 1. Reaching the distance |n| in k jumps, all to the right, covers 1 + 2 + ... + k = k(k+1)/2. Flipping
///    the direction of jump j changes the total by 2j, so with k jumps the reachable totals are exactly the
///    values k(k+1)/2 - 2 * (a subset sum of 1..k), which means: at least |n|, and with the same parity as |n|.
/// 2. So take the smallest k with k(k+1)/2 >= |n| and (k(k+1)/2 - |n|) even. This needs at most two more
///    jumps than the first k that reaches |n|, and no smaller k can work (fewer jumps cannot reach |n| at all,
///    and a k with the wrong parity cannot hit it exactly).
/// 3. The excess d = (k(k+1)/2 - |n|) / 2 must be formed as a subset of 1..k to flip: go from k down, taking
///    j whenever j <= what is still needed. For consecutive integers this greedy always lands exactly on d
///    (every value from 0 to the full sum is a subset sum).
///
/// A negative n is the mirror image (all directions reversed); n = 0 needs no jumps. i64::MIN is
/// rejected with `Err` (its absolute value does not fit in an i64). The returned path has about sqrt(2|n|)
/// entries, so |n| must be small enough for that vector to fit in memory.
///
/// Time Complexity: O(sqrt(|n|))
/// Space Complexity: O(sqrt(|n|)) for the path
pub fn min_jump_path(n: i64) -> Result<Vec<i64>, String> {
    if n == i64::MIN {
        return Err("n must be an integer with a representable absolute value".to_string());
    }
    let target: i64 = n.abs();
    let mut k: i64 = 0;
    let mut total: i64 = 0;
    while total < target || (total - target) % 2 != 0 {
        k += 1;
        total += k;
    }
    let mut flip: i64 = (total - target) / 2;
    let mut jumps: Vec<i64> = vec![0; k as usize]; // jumps[i] is jump number i + 1
    let mut size: i64 = k;
    while size >= 1 {
        if size <= flip {
            flip -= size;
            jumps[(size - 1) as usize] = -size;
        } else {
            jumps[(size - 1) as usize] = size;
        }
        size -= 1;
    }
    if n < 0 {
        for i in 0..jumps.len() {
            jumps[i] = -jumps[i];
        }
    }
    Ok(jumps)
}

/// Independent oracle: breadth-first over the set of reachable positions after 1, 2, 3, ... jumps.
pub fn min_jump_count_by_bfs(n: i64) -> i32 {
    let mut positions: HashSet<i64> = HashSet::new();
    positions.insert(0);
    let mut jumps: i64 = 0;
    while !positions.contains(&n) {
        jumps += 1;
        let mut next: HashSet<i64> = HashSet::new();
        for &p in positions.iter() {
            next.insert(p + jumps);
            next.insert(p - jumps);
        }
        positions = next;
    }
    jumps as i32
}

fn is_valid_path(path: &[i64], n: i64) -> bool {
    let mut sum: i64 = 0;
    for i in 0..path.len() {
        if path[i].abs() != (i as i64) + 1 {
            return false;
        }
        sum += path[i];
    }
    sum == n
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

    let test_cases: Vec<(i64, usize)> = vec![
        (0, 0),
        (1, 1),
        (2, 3),
        (3, 2),
        (4, 3),
        (5, 5),
        (6, 3),
        (7, 5),
        (8, 4),
        (9, 5),
        (10, 4),
        (-3, 2),
        (-7, 5),
    ];
    let mut number: u32 = 0;
    for &(n, expected_jumps) in test_cases.iter() {
        number += 1;
        let path: Vec<i64> = min_jump_path(n).unwrap();
        let valid: bool = is_valid_path(&path, n);
        t.check(
            number,
            path.len() == expected_jumps && path.len() as i32 == min_jump_count_by_bfs(n.abs()) && valid,
            &format!("N={} | Expected {} jumps, Got: {:?}", n, expected_jumps, path),
        );
    }

    number += 1;
    let mut bad: Vec<i64> = Vec::new();
    for n in -120i64..=120i64 {
        let path: Vec<i64> = min_jump_path(n).unwrap();
        if !is_valid_path(&path, n) || path.len() as i32 != min_jump_count_by_bfs(n.abs()) {
            bad.push(n);
        }
    }
    let bad_head: usize = std::cmp::min(5, bad.len());
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "every N from -120 to 120: a valid path (jump i has size i, total is N) with the fewest jumps found by breadth-first search | Bad: {:?}",
            &bad[..bad_head]
        ),
    );

    number += 1;
    let big: i64 = 1_000_000_000_000i64 + 7;
    let big_path: Vec<i64> = min_jump_path(big).unwrap();
    t.check(
        number,
        is_valid_path(&big_path, big) && big_path.len() < 1_500_000,
        &format!("N = 10^12 + 7 in O(sqrt N) steps: {} jumps, valid", big_path.len()),
    );

    // Python checks that non-integers (2.5, "3", None, True) raise ValueError; Rust's type system rules those
    // out, so the nearest meaningful check is the one unrepresentable i64 value.
    number += 1;
    let raised: bool = min_jump_path(i64::MIN).is_err();
    t.check(
        number,
        raised,
        "i64::MIN (absolute value not representable) returns an error",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
