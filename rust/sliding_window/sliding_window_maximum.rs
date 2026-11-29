// This problem was asked by Google.
//
// Given an array of integers and a number k, where 1 <= k <= length of the
// array, compute the maximum values of each subarray of length k.
//
// For example, given array = [10, 5, 2, 7, 8, 7] and k = 3, we should get:
// [10, 7, 8, 8], since:
//
// 10 = max(10, 5, 2)
// 7 = max(5, 2, 7)
// 8 = max(2, 7, 8)
// 8 = max(7, 8, 7)
//
// Do this in O(n) time and O(k) space. You can modify the input array
// in-place and you do not need to store the results. You can simply print
// them out as you compute them.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Monotonic decreasing deque of indices: before adding the current index, pop from the back any indices
/// whose values are <= the current value (they can never be the max again while the current value is in
/// the window). Pop from the front any index that has fallen out of the window (done before the push, so at
/// most k indices are ever held). The front of the deque is always the max for the current window. The deque
/// is a small circular buffer of capacity k, so the working space really is O(k).
///
/// Returns an empty vector for an empty input, k <= 0, or k larger than the array.
///
/// Time Complexity: O(n) - each index is pushed and popped at most once
/// Space Complexity: O(k) working space (the deque holds at most k indices); the returned vector is
/// O(n-k+1) and not counted toward the problem's O(k) bound
pub fn sliding_window_maximum(nums: &[i32], k: i32) -> Vec<i32> {
    if nums.is_empty() || k <= 0 || (k as usize) > nums.len() {
        return Vec::new();
    }
    let kk: usize = k as usize;
    let n: usize = nums.len();

    let mut window: Vec<usize> = vec![0; kk]; // circular buffer of indices, values in decreasing order
    let mut head: usize = 0;
    let mut size: usize = 0;
    let mut result: Vec<i32> = vec![0; n - kk + 1];

    for i in 0..n {
        // front index has fallen out of the window
        if size > 0 && (window[head] as i64) <= (i as i64) - (kk as i64) {
            head = (head + 1) % kk;
            size -= 1;
        }
        while size > 0 && nums[window[(head + size - 1) % kk]] <= nums[i] {
            size -= 1;
        }
        window[(head + size) % kk] = i;
        size += 1;

        if i + 1 >= kk {
            result[i + 1 - kk] = nums[window[head]];
        }
    }

    result
}

/// Independent oracle: scan every window.
pub fn sliding_window_maximum_brute_force(nums: &[i32], k: i32) -> Vec<i32> {
    if nums.is_empty() || k <= 0 || (k as usize) > nums.len() {
        return Vec::new();
    }
    let kk: usize = k as usize;
    let count: usize = nums.len() - kk + 1;
    let mut result: Vec<i32> = vec![0; count];
    for start in 0..count {
        let mut max: i32 = nums[start];
        for i in (start + 1)..(start + kk) {
            if nums[i] > max {
                max = nums[i];
            }
        }
        result[start] = max;
    }
    result
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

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

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i32>> = vec![
        vec![10, 5, 2, 7, 8, 7],
        vec![1, 2, 3, 4, 5],
        vec![5, 4, 3, 2, 1],
        vec![9],
        vec![4, 4, 4, 4],
        vec![1, 3, -1, -3, 5, 3, 6, 7],
    ];
    let ks: Vec<i32> = vec![3, 1, 5, 1, 2, 3];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![10, 7, 8, 8],
        vec![1, 2, 3, 4, 5],
        vec![5],
        vec![9],
        vec![4, 4, 4],
        vec![3, 3, 5, 5, 6, 7],
    ];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: Vec<i32> = sliding_window_maximum(&inputs[i], ks[i]);
        t.check(
            number,
            result == expecteds[i],
            &format!(
                "Input: {:?}, k={} | Expected: {:?}, Got: {:?}",
                inputs[i], ks[i], expecteds[i], result
            ),
        );
    }

    // Extra (Java): degenerate arguments return an empty vector.
    number += 1;
    let empty_ok: bool = sliding_window_maximum(&[], 3).is_empty()
        && sliding_window_maximum(&[1, 2], 0).is_empty()
        && sliding_window_maximum(&[1, 2], 3).is_empty();
    t.check(number, empty_ok, "empty input, k <= 0 and k > n give an empty result");

    // Extra (Java): seeded random arrays match the brute-force oracle (including negatives and extremes).
    number += 1;
    let mut rng = Rng::new(71);
    let mut bad: u32 = 0;
    for round in 0..1000 {
        let len: usize = 1 + rng.next_int(20) as usize;
        let mut nums: Vec<i32> = vec![0; len];
        for i in 0..len {
            nums[i] = rng.next_int(9) as i32 - 4;
        }
        if round % 50 == 0 {
            nums[0] = i32::MIN;
            nums[len - 1] = i32::MAX;
        }
        let k: i32 = 1 + rng.next_int(len as u64) as i32;
        if sliding_window_maximum(&nums, k) != sliding_window_maximum_brute_force(&nums, k) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("1000 seeded random arrays match the brute-force oracle | Bad: {}", bad),
    );

    // Extra (Java): large input runs in linear time.
    number += 1;
    let n: usize = 1_000_000;
    let mut big: Vec<i32> = vec![0; n];
    for i in 0..n {
        big[i] = (((i as i64) * 7919) % 10007) as i32;
    }
    let maxima: Vec<i32> = sliding_window_maximum(&big, 1000);
    let first_window: Vec<i32> = sliding_window_maximum_brute_force(&big[0..1000], 1000);
    let last_window: Vec<i32> = sliding_window_maximum_brute_force(&big[(n - 1000)..n], 1000);
    t.check(
        number,
        maxima.len() == n - 999
            && maxima[0] == first_window[0]
            && maxima[maxima.len() - 1] == last_window[0],
        &format!("{} elements with a window of 1000 (first and last windows checked)", n),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
