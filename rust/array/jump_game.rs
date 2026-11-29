// This problem was asked by Pinterest.
//
// Given an integer list where each number represents the number of hops
// you can make, determine whether you can reach to the last index starting
// at index 0.
//
// For example, [2, 0, 1, 0] returns True while [1, 1, 0, 1] returns False
//
// This problem was asked by Google.
//
// You are given an array of nonnegative integers. Let's say you start at
// the beginning of the array and are trying to advance to the end. You can
// advance at most, the number of steps that you're currently on. Determine
// whether you can get to the end of the array.
//
// For example, given the array [1, 3, 1, 2, 0, 1], we can go from indices
// 0 -> 1 -> 3 -> 5, so return true.
//
// Given the array [1, 2, 1, 0, 0], we can't reach the end, so return false
// (Same problem; "at most" is covered because the greedy tracks the
// farthest reachable index, and any shorter hop lands on a smaller index
// already counted.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Greedy: track `farthest`, the furthest index reachable from any index visited so far. If the scan
/// ever arrives at an index beyond `farthest`, that index is unreachable (everything before it ran out
/// of hops), so the end is unreachable too. Reaching or passing the last index means success. Arrays of
/// length 0 or 1 are trivially "at the end" and return true.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn can_reach_end(nums: &[i32]) -> bool {
    if nums.len() <= 1 {
        return true;
    }

    let last: i64 = (nums.len() - 1) as i64;
    let mut farthest: i64 = 0;
    for i in 0..nums.len() {
        if (i as i64) > farthest {
            return false;
        }
        farthest = farthest.max(i as i64 + nums[i] as i64);
        if farthest >= last {
            return true;
        }
    }
    false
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
    let inputs: Vec<Vec<i32>> = vec![
        vec![2, 0, 1, 0],
        vec![1, 1, 0, 1],
        vec![0], // already at the last index
        vec![],
        vec![3, 2, 1, 0, 4], // every path stalls at the 0
        vec![2, 3, 1, 1, 4],
        vec![1, 0],
        vec![0, 1],             // stuck at index 0
        vec![1, 3, 1, 2, 0, 1], // 0 -> 1 -> 3 -> 5
        vec![1, 2, 1, 0, 0],
    ];
    let expected: Vec<bool> = vec![true, false, true, true, false, true, true, false, true, false];

    for i in 0..inputs.len() {
        let result: bool = can_reach_end(&inputs[i]);
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("nums={:?} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
