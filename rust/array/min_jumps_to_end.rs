// This problem was asked by Yelp.
//
// You are given an array of integers, where each element represents the
// maximum number of steps that can be jumped going forward from that
// element. Write a function to return the minimum number of jumps you must
// take in order to get from the start to the end of the array.
//
// For example, given [6, 2, 4, 0, 5, 1, 1, 4, 2, 9], you should return 2,
// as the optimal solution involves jumping from 6 to 5, and then from 5 to 9

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp;

/// Greedy, a breadth-first search in disguise. The indices reachable in exactly j jumps form a contiguous
/// range. Scan once while tracking `current_end`, the last index reachable with the jumps used so far, and
/// `farthest`, the furthest index reachable with one more jump from anything seen. On arriving at
/// current_end (and not yet at the last index) one more jump is unavoidable, and the new range ends at
/// `farthest`. If the scan reaches an index beyond what any earlier index could reach, the end is
/// unreachable.
///
/// Returns `None` (the Python None) when the last index cannot be reached. Slices of length 0 or 1
/// need 0 jumps.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn min_jumps(nums: &[i32]) -> Option<i32> {
    let last: i64 = (nums.len() as i64) - 1;
    if last <= 0 {
        return Some(0);
    }

    let mut jumps: i32 = 0;
    let mut current_end: i64 = 0;
    let mut farthest: i64 = 0;
    for i in 0..nums.len() {
        let idx: i64 = i as i64;
        if idx > farthest {
            return None;
        }
        farthest = cmp::max(farthest, idx + (nums[i] as i64));
        if idx == current_end && idx < last {
            jumps += 1;
            current_end = farthest;
            if current_end >= last {
                return Some(jumps);
            }
        }
    }
    if current_end >= last {
        Some(jumps)
    } else {
        None
    }
}

/// Independent oracle: dp[i] = fewest jumps to reach index i, relaxing every earlier index. Returns
/// `None` when the last index is unreachable.
pub fn min_jumps_dp(nums: &[i32]) -> Option<i32> {
    let n: usize = nums.len();
    if n <= 1 {
        return Some(0);
    }
    let unreachable: i32 = i32::MAX;
    let mut best: Vec<i32> = vec![unreachable; n];
    best[0] = 0;
    for i in 0..n {
        if best[i] == unreachable {
            continue;
        }
        let limit: usize = cmp::min(n as i64, (i as i64) + (nums[i] as i64) + 1) as usize;
        for j in (i + 1)..limit {
            best[j] = cmp::min(best[j], best[i] + 1);
        }
    }
    if best[n - 1] == unreachable {
        None
    } else {
        Some(best[n - 1])
    }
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

/// Re-implementation of java.util.Random's 48-bit LCG so the Java seeds give the same streams.
struct JavaRandom {
    seed: u64,
}

impl JavaRandom {
    fn new(seed: u64) -> JavaRandom {
        JavaRandom { seed: (seed ^ 0x5DEECE66D_u64) & ((1u64 << 48) - 1) }
    }

    fn next(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D_u64).wrapping_add(0xB_u64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        let m: i32 = bound - 1;
        let mut u: i32 = self.next(31);
        if (bound & m) == 0 {
            return (((bound as i64) * (u as i64)) >> 31) as i32;
        }
        let mut r: i32 = u % bound;
        while u.wrapping_sub(r).wrapping_add(m) < 0 {
            u = self.next(31);
            r = u % bound;
        }
        r
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i32>> = vec![
        vec![6, 2, 4, 0, 5, 1, 1, 4, 2, 9],
        vec![],
        vec![0],
        vec![5],
        vec![1, 1, 1, 1],
        vec![2, 3, 1, 1, 4],
        vec![0, 1],    // stuck at the start
        vec![1, 0, 1], // blocked by a zero
        vec![3, 2, 1, 0, 4],
        vec![10, 0, 0, 0, 0], // one big jump
        vec![1, 2, 3, 4, 5],
    ];
    let expected: Vec<Option<i32>> = vec![
        Some(2),
        Some(0),
        Some(0),
        Some(0),
        Some(3),
        Some(2),
        None,
        None,
        None,
        Some(1),
        Some(3),
    ];

    let mut test_number: u32 = 0;
    for i in 0..inputs.len() {
        test_number += 1;
        let result: Option<i32> = min_jumps(&inputs[i]);
        t.check(
            test_number,
            result == expected[i],
            &format!("nums={:?} | Expected: {:?}, Got: {:?}", inputs[i], expected[i], result),
        );
    }

    test_number += 1;
    let mut rng = JavaRandom::new(64);
    let mut bad: Vec<String> = Vec::new();
    let mut saw_unreachable = false;
    let mut saw_reachable = false;
    for round in 0..600 {
        let len: usize = rng.next_int(13) as usize;
        let mut nums: Vec<i32> = vec![0; len];
        for i in 0..len {
            nums[i] = rng.next_int(5);
        }
        let result: Option<i32> = min_jumps(&nums);
        if result.is_none() {
            saw_unreachable = true;
        } else {
            saw_reachable = true;
        }
        if result != min_jumps_dp(&nums) {
            bad.push(format!("{:?}", nums));
        }
    }
    let ok: bool = bad.is_empty() && saw_unreachable && saw_reachable;
    let shown: Vec<String> = bad.iter().take(2).cloned().collect();
    t.check(
        test_number,
        ok,
        &format!(
            "600 seeded random arrays match the O(n^2) DP (reachable and unreachable both occur) | Bad: {:?}",
            shown
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
