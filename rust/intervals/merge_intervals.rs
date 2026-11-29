// This problem was asked by Snapchat.
//
// Given a list of possibly overlapping intervals, return a new list of
// intervals where all overlapping intervals have been merged.
//
// The input list is not necessarily ordered in any way.
//
// For example, given [(1, 3), (5, 8), (4, 10), (20, 25)], you should
// return [(1, 3), (4, 10), (20, 25)].

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Sort by start so any intervals that overlap become adjacent in the list. Walk through once, extending the
/// current merged interval's end whenever the next interval starts at or before it; otherwise the current
/// merged interval is final and a new one begins. Each interval is a (start, end) pair; the input is not
/// modified.
///
/// Time Complexity: O(n log n), dominated by the sort
/// Space Complexity: O(n) for the output
pub fn merge_intervals(intervals: &[(i64, i64)]) -> Vec<(i64, i64)> {
    if intervals.is_empty() {
        return Vec::new();
    }

    let mut sorted: Vec<(i64, i64)> = intervals.to_vec();
    sorted.sort_by_key(|interval| interval.0);
    let mut merged: Vec<(i64, i64)> = Vec::new();
    merged.push((sorted[0].0, sorted[0].1));

    for i in 1..sorted.len() {
        let start: i64 = sorted[i].0;
        let end: i64 = sorted[i].1;
        let last_index: usize = merged.len() - 1;
        if start <= merged[last_index].1 {
            if end > merged[last_index].1 {
                merged[last_index].1 = end;
            }
        } else {
            merged.push((start, end));
        }
    }

    merged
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

    let inputs: Vec<Vec<(i64, i64)>> = vec![
        vec![(1, 3), (5, 8), (4, 10), (20, 25)],
        vec![],
        vec![(1, 5)],
        vec![(1, 4), (4, 5)], // touching endpoints merge
        vec![(1, 10), (2, 3), (4, 5)], // fully nested intervals
        vec![(5, 6), (1, 2)], // unordered input, no overlap
    ];
    let expecteds: Vec<Vec<(i64, i64)>> = vec![
        vec![(1, 3), (4, 10), (20, 25)],
        vec![],
        vec![(1, 5)],
        vec![(1, 5)],
        vec![(1, 10)],
        vec![(1, 2), (5, 6)],
    ];
    for i in 0..inputs.len() {
        let result: Vec<(i64, i64)> = merge_intervals(&inputs[i]);
        t.check(
            i as u32 + 1,
            result == expecteds[i],
            &format!(
                "intervals={:?} | Expected: {:?}, Got: {:?}",
                inputs[i], expecteds[i], result
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
