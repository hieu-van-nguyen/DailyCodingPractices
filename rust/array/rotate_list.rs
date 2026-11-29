// This problem was asked by Facebook.
//
// Write a function that rotates a list by k elements. For example,
// [1, 2, 3, 4, 5, 6] rotated by two becomes [3, 4, 5, 6, 1, 2].
//
// Try solving this without creating a copy of the list. How many swap or
// move operations do you need?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Three-reversal rotation, entirely in place. To rotate left by k: reverse the first k elements, reverse
/// the remaining n - k, then reverse the whole array. Each reversal is done with pairwise swaps.
///
/// Answer to "how many swaps": floor(k/2) + floor((n-k)/2) + floor(n/2), which never exceeds n. (The
/// juggling/cycle-leader method needs exactly n element moves, the theoretical minimum since every element
/// must move, but is trickier to get right.)
///
/// k is reduced modulo n (floor modulo), so k > n wraps around and a negative k rotates right.
/// Returns the number of swaps performed.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn rotate_left_count_swaps(nums: &mut [i32], k: i32) -> usize {
    let n = nums.len();
    if n == 0 {
        return 0;
    }
    let shift = (k as i64).rem_euclid(n as i64) as i64;
    if shift == 0 {
        return 0;
    }

    let mut swaps: usize = 0;
    let n_i = n as i64;
    let ranges: Vec<(i64, i64)> = vec![(0, shift - 1), (shift, n_i - 1), (0, n_i - 1)];
    for &(start, end) in ranges.iter() {
        let mut lo = start;
        let mut hi = end;
        while lo < hi {
            nums.swap(lo as usize, hi as usize);
            lo += 1;
            hi -= 1;
            swaps += 1;
        }
    }
    swaps
}

/// Rotates `nums` left by k in place.
pub fn rotate_left(nums: &mut [i32], k: i32) {
    rotate_left_count_swaps(nums, k);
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
        vec![1, 2, 3, 4, 5, 6],
        vec![1, 2, 3, 4, 5, 6],
        vec![1, 2, 3, 4, 5, 6], // full turn
        vec![1, 2, 3, 4, 5, 6], // k > n wraps
        vec![],
        vec![7],
        vec![1, 2, 3], // negative k rotates right
    ];
    let ks: Vec<i32> = vec![2, 0, 6, 8, 3, 5, -1];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![3, 4, 5, 6, 1, 2],
        vec![1, 2, 3, 4, 5, 6],
        vec![1, 2, 3, 4, 5, 6],
        vec![3, 4, 5, 6, 1, 2],
        vec![],
        vec![7],
        vec![3, 1, 2],
    ];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let mut nums: Vec<i32> = inputs[i].clone();
        rotate_left(&mut nums, ks[i]);
        // Rotation is in place on the same buffer (guaranteed by the &mut borrow).
        let ok = nums == expecteds[i];
        t.check(
            number,
            ok,
            &format!(
                "rotate_left(k={}) | Expected: {:?}, Got: {:?}, same array object: {}",
                ks[i], expecteds[i], nums, true
            ),
        );
    }

    // Swap counts: n=6,k=2 -> 1 + 2 + 3 = 6;  n=7,k=3 -> 1 + 2 + 3 = 6.
    let swap_inputs: Vec<Vec<i32>> = vec![vec![1, 2, 3, 4, 5, 6], vec![1, 2, 3, 4, 5, 6, 7]];
    let swap_ks: Vec<i32> = vec![2, 3];
    let expected_swaps: Vec<usize> = vec![6, 6];
    for i in 0..swap_inputs.len() {
        number += 1;
        let mut working: Vec<i32> = swap_inputs[i].clone();
        let n = working.len();
        let swaps = rotate_left_count_swaps(&mut working, swap_ks[i]);
        t.check(
            number,
            swaps == expected_swaps[i],
            &format!(
                "swaps for n={}, k={} | Expected: {}, Got: {}",
                n, swap_ks[i], expected_swaps[i], swaps
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
