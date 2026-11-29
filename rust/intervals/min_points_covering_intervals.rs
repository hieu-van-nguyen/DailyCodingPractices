// This problem was asked by Google.
//
// Given a set of closed intervals, find the smallest set of numbers that
// covers all the intervals. If there are multiple smallest sets, return
// any of them.
//
// For example, given the intervals [0, 3], [2, 6], [3, 4], [6, 9], one set
// of numbers that covers all these intervals is {3, 6}
//
// This problem was asked by Microsoft.
//
// Let X be a set of n intervals on the real line. We say that a set of
// points P "stabs" X if every interval in X contains at least one point in
// P. Compute the smallest set of points that stabs X.
//
// For example, given the intervals [(1, 4), (4, 5), (7, 9), (9, 12)], you
// should return [4, 9]
//
// (Same problem as above, so the same function solves it. Here the answer
// is unique: (1, 4) and (4, 5) share only the point 4, and (7, 9) and
// (9, 12) share only the point 9.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Greedy by right endpoint. Sort intervals by end; walk through them, and whenever an interval isn't already
/// covered by the last chosen point, choose that interval's end. The end is the furthest-right point
/// that still covers the current interval, so it covers as many of the following intervals as any choice
/// could. Intervals are closed, so an interval starting exactly at the last chosen point is covered.
///
/// Each interval is a (start, end) pair. Returns a sorted vector of points. The input is not modified. Any
/// smallest set is acceptable, and this one may differ from the prompt's {3, 6} while having the same size.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn min_cover_points(intervals: &[(i64, i64)]) -> Vec<i64> {
    let mut sorted: Vec<(i64, i64)> = intervals.to_vec();
    sorted.sort_by(|a, b| a.1.cmp(&b.1));
    let mut points: Vec<i64> = Vec::new();
    for interval in sorted.iter() {
        let need = match points.last() {
            None => true,
            Some(&last) => interval.0 > last,
        };
        if need {
            points.push(interval.1);
        }
    }
    points
}

/// Independent validity check: does every interval contain some point?
pub fn covers(points: &[i64], intervals: &[(i64, i64)]) -> bool {
    for interval in intervals.iter() {
        let mut hit = false;
        for &p in points.iter() {
            if interval.0 <= p && p <= interval.1 {
                hit = true;
                break;
            }
        }
        if !hit {
            return false;
        }
    }
    true
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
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

fn main() {
    let mut t = Tester { failures: 0 };

    let names: Vec<&str> = vec![
        "prompt example",
        "disjoint intervals need one point each",
        "nested intervals",
        "single interval",
        "empty input",
        "all share a common point",
        "closed intervals touching at an endpoint",
    ];
    let inputs: Vec<Vec<(i64, i64)>> = vec![
        vec![(0, 3), (2, 6), (3, 4), (6, 9)],
        vec![(1, 2), (3, 4), (5, 6)],
        vec![(1, 10), (2, 3), (4, 5)],
        vec![(4, 8)],
        vec![],
        vec![(1, 5), (2, 6), (3, 7)],
        vec![(1, 2), (2, 3)],
    ];
    let expected_sizes: Vec<usize> = vec![2, 3, 2, 1, 0, 1, 1];
    for i in 0..names.len() {
        let snapshot: Vec<(i64, i64)> = inputs[i].clone();
        let points = min_cover_points(&inputs[i]);
        let ok = points.len() == expected_sizes[i] && covers(&points, &inputs[i]) && inputs[i] == snapshot;
        t.check(
            (i + 1) as u32,
            ok,
            &format!("{} | Expected size: {}, Got: {:?}", names[i], expected_sizes[i], points),
        );
    }

    let stabbing: Vec<(i64, i64)> = vec![(1, 4), (4, 5), (7, 9), (9, 12)];
    let points = min_cover_points(&stabbing);
    t.check(
        (names.len() + 1) as u32,
        points == vec![4i64, 9i64] && covers(&points, &stabbing),
        &format!("stabbing prompt example | Expected: [4, 9], Got: {:?}", points),
    );

    // Exhaustive oracle: try every subset of the candidate points 0..12 and keep the smallest that covers.
    let mut rng = Rng(30);
    let mut bad: Vec<Vec<(i64, i64)>> = Vec::new();
    for _round in 0..300 {
        let count = rng.next_int(7) as usize;
        let mut intervals: Vec<(i64, i64)> = Vec::new();
        for _i in 0..count {
            let start = rng.next_int(9) as i64;
            let len = rng.next_int(5) as i64;
            intervals.push((start, start + len));
        }
        let mut smallest: u32 = u32::MAX;
        for mask in 0u32..(1u32 << 13) {
            let size = mask.count_ones();
            if size >= smallest {
                continue;
            }
            let mut combo: Vec<i64> = Vec::new();
            for p in 0..13 {
                if (mask >> p) & 1 != 0 {
                    combo.push(p as i64);
                }
            }
            if covers(&combo, &intervals) {
                smallest = size;
            }
        }
        if min_cover_points(&intervals).len() as u32 != smallest {
            bad.push(intervals);
        }
    }
    let bad_text = if bad.is_empty() { "[]".to_string() } else { format!("{:?}", bad[0]) };
    t.check(
        (names.len() + 2) as u32,
        bad.is_empty(),
        &format!("300 seeded random sets: size equals the exhaustive minimum | Bad: {}", bad_text),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
