// This problem was asked by PagerDuty.
//
// Given a positive integer N, find the smallest number of steps it will take
// to reach 1.
//
// There are two kinds of permitted steps:
//
// You may decrement N to N - 1.
// If a * b = N, you may decrement N to the larger of a and b.
// For example, given 100, you can reach 1 in five steps with the following
// route: 100 -> 10 -> 9 -> 3 -> 2 -> 1

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::collections::VecDeque;

/// Dynamic programming over 1..n. steps[m] is the fewest steps to get from
/// m down to 1, with steps[1] = 0. From m the allowed moves are m - 1, and
/// for every factorisation m = a * b with 2 <= a <= b, the move to b.
/// Because every move goes to a SMALLER number, each steps[m] depends only
/// on values below m, so the table can be filled in increasing order. It
/// is done as a "push": when m is final, it improves every number
/// t = m * a (a from 2 to m) that can step down to it. Each m has at
/// most min(m, n / m) multiples to update, O(n log n) work overall.
///
/// A factor of 1 is not a real move (it would go from m to m) and is
/// ignored. Returns the list of values visited, from n down to 1, so its
/// size minus one is the number of steps. Where several routes are
/// equally short, one of them is returned: for 100 it is
/// [100, 10, 5, 4, 2, 1], which has the same five steps as the prompt's
/// route [100, 10, 9, 3, 2, 1] (10 -> 5 and 5 -> 4 instead of 10 -> 9 and
/// 9 -> 3). n must be a positive integer, otherwise Err is returned.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn shortest_route(n: i32) -> Result<Vec<i32>, String> {
    if n < 1 {
        return Err("n must be a positive integer".to_string());
    }
    let size: usize = n as usize;
    let mut steps: Vec<i32> = vec![i32::MAX; size + 1];
    let mut next_value: Vec<i32> = vec![0; size + 1];
    steps[1] = 0;
    for m in 1..=size {
        if m > 1 && steps[m - 1] + 1 < steps[m] {
            steps[m] = steps[m - 1] + 1;
            next_value[m] = (m - 1) as i32;
        }
        let mut a: usize = 2;
        while a <= m && m * a <= size {
            let target: usize = m * a;
            if steps[m] + 1 < steps[target] {
                steps[target] = steps[m] + 1;
                next_value[target] = m as i32;
            }
            a += 1;
        }
    }
    let mut route: Vec<i32> = Vec::new();
    route.push(n);
    while route[route.len() - 1] != 1 {
        let last: usize = route[route.len() - 1] as usize;
        route.push(next_value[last]);
    }
    Ok(route)
}

/// The number of steps the prompt asks for.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn min_steps_to_one(n: i32) -> Result<i32, String> {
    let route = shortest_route(n)?;
    Ok(route.len() as i32 - 1)
}

/// Independent oracle: breadth-first search from n over the moves, looking at every divisor pair.
pub fn min_steps_by_bfs(n: i32) -> i32 {
    let mut distance: HashMap<i32, i32> = HashMap::new();
    distance.insert(n, 0);
    let mut queue: VecDeque<i32> = VecDeque::new();
    queue.push_back(n);
    while let Some(current) = queue.pop_front() {
        let d: i32 = *distance.get(&current).unwrap();
        if current == 1 {
            return d;
        }
        let mut moves: Vec<i32> = Vec::new();
        if current > 1 {
            moves.push(current - 1);
        }
        let mut a: i64 = 2;
        while a * a <= current as i64 {
            if (current as i64) % a == 0 {
                let other: i64 = (current as i64) / a;
                moves.push(std::cmp::max(a, other) as i32);
            }
            a += 1;
        }
        for &next in moves.iter() {
            if !distance.contains_key(&next) {
                distance.insert(next, d + 1);
                queue.push_back(next);
            }
        }
    }
    *distance.get(&1).unwrap()
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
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

/// True if every consecutive pair of the route is a permitted step and the route ends at 1.
fn legal(route: &[i32]) -> bool {
    let mut i: usize = 0;
    while i + 1 < route.len() {
        let x: i32 = route[i];
        let y: i32 = route[i + 1];
        let mut by_factor = false;
        let mut a: i32 = 2;
        while a < x {
            if x % a == 0 && std::cmp::max(a, x / a) == y {
                by_factor = true;
                break;
            }
            a += 1;
        }
        if y != x - 1 && !by_factor {
            return false;
        }
        i += 1;
    }
    route[route.len() - 1] == 1
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut route: Vec<i32> = shortest_route(100).unwrap();
    t.check(
        1,
        route == vec![100, 10, 5, 4, 2, 1],
        &format!(
            "prompt example: 100 reaches 1 in five steps (a different route from the prompt's, equally short) | Got: {:?}",
            route
        ),
    );

    t.check(2, legal(&route) && route[0] == 100, "the route returned uses only permitted steps");
    t.check(
        3,
        legal(&[100, 10, 9, 3, 2, 1]) && !legal(&[100, 50, 1]),
        "sanity check of the legality test itself (the prompt's route is legal; 100 -> 50 -> 1 is not)",
    );

    let test_cases: Vec<(i32, i32)> = vec![(1, 0), (2, 1), (3, 2), (4, 2), (5, 3), (6, 3), (9, 3), (10, 4), (100, 5)];
    let mut test_number: u32 = 3;
    for tc in test_cases.iter() {
        test_number += 1;
        let result: i32 = min_steps_to_one(tc.0).unwrap();
        let bfs: i32 = min_steps_by_bfs(tc.0);
        t.check(
            test_number,
            result == tc.1 && tc.1 == bfs,
            &format!("N={} | Expected: {}, Got: {}, BFS: {}", tc.0, tc.1, result, bfs),
        );
    }

    test_number += 1;
    let mut bad: Vec<i32> = Vec::new();
    for n in 1..=800 {
        let r: Vec<i32> = shortest_route(n).unwrap();
        if min_steps_to_one(n).unwrap() != min_steps_by_bfs(n) || !legal(&r) {
            bad.push(n);
        }
    }
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "every N from 1 to 800 matches breadth-first search and gives a legal route | Bad: {:?}",
            &bad[..std::cmp::min(3, bad.len())]
        ),
    );

    test_number += 1;
    let mut rng = Rng(133);
    bad = Vec::new();
    for _i in 0..40 {
        let n: i32 = 801 + rng.next_int((20_000 - 801 + 1) as u64) as i32;
        if min_steps_to_one(n).unwrap() != min_steps_by_bfs(n) {
            bad.push(n);
        }
    }
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "40 seeded random N up to 20000 match breadth-first search | Bad: {:?}",
            &bad[..std::cmp::min(3, bad.len())]
        ),
    );

    test_number += 1;
    route = shortest_route(200_000).unwrap();
    let route_steps: i32 = route.len() as i32 - 1;
    t.check(
        test_number,
        legal(&route) && route_steps == min_steps_by_bfs(200_000),
        &format!("N = 200000: {} steps, legal, and equal to the BFS answer", route_steps),
    );

    test_number += 1;
    // Python also rejects 2.5 and "7"; those wrong types cannot be expressed in Rust, so extreme ints stand in.
    let mut accepted: Vec<i32> = Vec::new();
    let bad_inputs: Vec<i32> = vec![0, -4, i32::MIN];
    for &bad_input in bad_inputs.iter() {
        if shortest_route(bad_input).is_ok() {
            accepted.push(bad_input);
        }
    }
    t.check(
        test_number,
        accepted.is_empty(),
        &format!("zero and negative input return an error | Accepted: {:?}", accepted),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
