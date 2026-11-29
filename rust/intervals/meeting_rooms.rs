// This problem was asked by Snapchat.
//
// Given an array of time intervals (start, end) for classroom lectures
// (possibly overlapping), find the minimum number of rooms required.
//
// For example, given [(30, 75), (0, 50), (60, 150)], you should return 2.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Split starts and ends into two sorted arrays and sweep them together. Every start we encounter needs a
/// room; every end we encounter before the next start frees one up. The running count's peak is the answer.
/// Each interval is a (start, end) pair; the input is not modified.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn min_meeting_rooms(intervals: &[(i64, i64)]) -> i32 {
    if intervals.is_empty() {
        return 0;
    }

    let mut starts: Vec<i64> = Vec::new();
    let mut ends: Vec<i64> = Vec::new();
    for iv in intervals.iter() {
        starts.push(iv.0);
        ends.push(iv.1);
    }
    starts.sort();
    ends.sort();

    let mut rooms: i32 = 0;
    let mut max_rooms: i32 = 0;
    let mut s: usize = 0;
    let mut e: usize = 0;

    while s < starts.len() {
        if starts[s] < ends[e] {
            rooms += 1;
            if rooms > max_rooms {
                max_rooms = rooms;
            }
            s += 1;
        } else {
            rooms -= 1;
            e += 1;
        }
    }

    max_rooms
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
        vec![(30, 75), (0, 50), (60, 150)],
        vec![],
        vec![(0, 10)],
        vec![(0, 10), (10, 20)], // back-to-back, not overlapping
        vec![(0, 10), (5, 15), (10, 20)],
        vec![(0, 30), (5, 10), (15, 20)],
        vec![(0, 5), (0, 5), (0, 5)], // all identical, fully overlapping
    ];
    let expecteds: Vec<i32> = vec![2, 0, 1, 1, 2, 2, 3];
    for i in 0..inputs.len() {
        let result: i32 = min_meeting_rooms(&inputs[i]);
        t.check(
            i as u32 + 1,
            result == expecteds[i],
            &format!("Input: {:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
