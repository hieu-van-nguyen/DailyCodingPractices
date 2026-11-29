// This problem was asked by LinkedIn.
//
// Given a list of points, a central point, and an integer k, find the
// nearest k points from the central point.
//
// For example, given the list of points [(0, 0), (5, 4), (3, 1)], the
// central point (1, 2), and k = 2, return [(0, 0), (3, 1)].

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BinaryHeap;

/// Small splitmix64 generator (no `rand` crate available).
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
        (self.next_u64() % (bound as u64)) as usize
    }
}

/// Squared Euclidean distance orders points identically to true distance, so no square roots are needed. A
/// bounded max-heap of size k (the k best seen so far, worst on top) is kept while scanning, which is faster
/// than a full sort when k is much smaller than n.
///
/// Tie rule: points at equal distance are ordered by their position in the input (the index is part of the
/// key), so the result is deterministic. Results come back nearest first. If k >= points.len() all points are
/// returned; k <= 0 returns an empty vector. Points and the center are [x, y] pairs; the input is not modified.
///
/// Coordinates are i32; distances are exact i64 values (`checked_*` returns Err, like Java's ArithmeticException,
/// if a squared distance would exceed the i64 range, which needs coordinates differing by more than about 2^31).
///
/// Time Complexity: O(n log k)
/// Space Complexity: O(k)
pub fn k_nearest(points: &[[i32; 2]], center: [i32; 2], k: i32) -> Result<Vec<[i32; 2]>, String> {
    if k <= 0 {
        return Ok(Vec::new());
    }
    let k = k as usize;

    let cx: i64 = center[0] as i64;
    let cy: i64 = center[1] as i64;
    // Max-heap on (distance, index): the worst kept entry (largest distance, then latest index) is on top.
    let mut heap: BinaryHeap<(i64, usize)> = BinaryHeap::new();
    for index in 0..points.len() {
        let dx: i64 = points[index][0] as i64 - cx;
        let dy: i64 = points[index][1] as i64 - cy;
        let dx2 = match dx.checked_mul(dx) {
            Some(v) => v,
            None => return Err("long overflow".to_string()),
        };
        let dy2 = match dy.checked_mul(dy) {
            Some(v) => v,
            None => return Err("long overflow".to_string()),
        };
        let distance = match dx2.checked_add(dy2) {
            Some(v) => v,
            None => return Err("long overflow".to_string()),
        };
        heap.push((distance, index));
        if heap.len() > k {
            heap.pop();
        }
    }

    let mut kept: Vec<(i64, usize)> = heap.into_vec();
    kept.sort();
    let mut result: Vec<[i32; 2]> = Vec::new();
    for &(_, index) in kept.iter() {
        result.push(points[index]);
    }
    Ok(result)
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

    let test_cases: Vec<(Vec<[i32; 2]>, [i32; 2], i32, Vec<[i32; 2]>)> = vec![
        (vec![[0, 0], [5, 4], [3, 1]], [1, 2], 2, vec![[0, 0], [3, 1]]),
        (vec![[0, 0], [5, 4], [3, 1]], [1, 2], 1, vec![[0, 0]]),
        (vec![[0, 0], [5, 4], [3, 1]], [1, 2], 3, vec![[0, 0], [3, 1], [5, 4]]),
        (vec![[0, 0], [5, 4], [3, 1]], [1, 2], 10, vec![[0, 0], [3, 1], [5, 4]]), // k larger than n
        (vec![[0, 0], [5, 4], [3, 1]], [1, 2], 0, vec![]),
        (vec![], [0, 0], 3, vec![]),
        (vec![[1, 0], [0, 1], [-1, 0], [5, 5]], [0, 0], 2, vec![[1, 0], [0, 1]]),
        (vec![[0, 0], [0, 0], [9, 9]], [0, 0], 2, vec![[0, 0], [0, 0]]), // duplicate points
        (vec![[-3, -4], [3, 4], [1, 1]], [0, 0], 1, vec![[1, 1]]),       // negative coordinates
    ];

    let mut number: u32 = 0;
    for (points, center, k, expected) in test_cases.iter() {
        number += 1;
        let snapshot: Vec<[i32; 2]> = points.clone();
        let result = k_nearest(points, *center, *k).unwrap();
        let ok = result == *expected && *points == snapshot;
        t.check(
            number,
            ok,
            &format!(
                "center={:?}, k={}, points={:?} | Expected: {:?}, Got: {:?}",
                center, k, points, expected, result
            ),
        );
    }

    number += 1;
    let extreme: Vec<[i32; 2]> = vec![[i32::MAX, i32::MAX], [i32::MIN, 0], [1, 1]];
    let nearest = k_nearest(&extreme, [0, 0], 2).unwrap();
    t.check(
        number,
        nearest == vec![[1, 1], [i32::MIN, 0]],
        &format!("extreme int coordinates are handled with exact i64 distances | Got: {:?}", nearest),
    );

    number += 1;
    let mut rng = Rng(77);
    let mut bad: i32 = 0;
    for _round in 0..500 {
        let n = rng.next_int(30);
        let mut points: Vec<[i32; 2]> = Vec::new();
        for _i in 0..n {
            let x = rng.next_int(11) as i32 - 5;
            let y = rng.next_int(11) as i32 - 5;
            points.push([x, y]);
        }
        let cxr = rng.next_int(11) as i32 - 5;
        let cyr = rng.next_int(11) as i32 - 5;
        let center: [i32; 2] = [cxr, cyr];
        let k = rng.next_int(35) as i32 - 2;
        // Oracle: stable full sort by squared distance.
        let mut order: Vec<usize> = (0..points.len()).collect();
        order.sort_by_key(|&i| {
            let dx = (points[i][0] - center[0]) as i64;
            let dy = (points[i][1] - center[1]) as i64;
            dx * dx + dy * dy
        });
        let mut expected_size: i32 = k.min(points.len() as i32);
        if expected_size < 0 {
            expected_size = 0;
        }
        let mut expected: Vec<[i32; 2]> = Vec::new();
        for i in 0..(expected_size as usize) {
            expected.push(points[order[i]]);
        }
        if k_nearest(&points, center, k).unwrap() != expected {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("500 seeded random point sets match a stable full sort | Mismatches: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
