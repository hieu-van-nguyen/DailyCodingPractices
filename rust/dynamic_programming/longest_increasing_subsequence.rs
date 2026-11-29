// This problem was asked by Microsoft.
//
// Given an array of numbers, find the length of the longest increasing
// subsequence in the array. The subsequence does not necessarily have to
// be contiguous.
//
// For example, given the array [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3,
// 11, 7, 15], the longest increasing subsequence has length 6: it is
// 0, 2, 6, 9, 11, 15.
//
// This problem was asked by Facebook.
//
// Describe an algorithm to compute the longest increasing subsequence of an array of numbers in O(n log n) time.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp;

/// First index in tails[0..size) whose value is >= num (Python's bisect_left), or size if there is none.
fn bisect_left(tails: &[i32], size: usize, num: i32) -> usize {
    let mut low: usize = 0;
    let mut high: usize = size;
    while low < high {
        let mid: usize = (low + high) / 2;
        if tails[mid] < num {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    low
}

/// Patience-sorting approach: maintain `tails`, where tails[k] is the smallest possible tail value of any
/// increasing subsequence of length k + 1 found so far. For each new number, binary search for the first tail
/// >= num and overwrite it (extending that subsequence length's best tail downward, which keeps future
/// extensions easier); if num is larger than every tail, it extends the longest subsequence found so far by
/// one. The final length of `tails` is the answer.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn longest_increasing_subsequence(nums: &[i32]) -> usize {
    let mut tails: Vec<i32> = vec![0; nums.len()];
    let mut size: usize = 0;
    for &num in nums.iter() {
        let index: usize = bisect_left(&tails, size, num);
        tails[index] = num;
        if index == size {
            size += 1;
        }
    }
    size
}

/// The O(n log n) algorithm above, extended to return an actual longest strictly increasing subsequence rather
/// than only its length. Besides `tails` (the smallest tail value for each length) it keeps
/// - tail_index[k]: the position in nums of the element currently ending the best subsequence of length k + 1;
/// - previous[i]: the position of the element just before nums[i] in the best subsequence ending at i
///   (-1 when there is none).
///
/// Each number is placed by binary search (bisect-left, which makes the subsequence strictly increasing); its
/// predecessor is the tail of the next shorter length. Following the previous links back from the last tail
/// yields the subsequence.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn longest_increasing_subsequence_items(nums: &[i32]) -> Vec<i32> {
    let n: usize = nums.len();
    let mut tails: Vec<i32> = vec![0; n];
    let mut tail_index: Vec<usize> = vec![0; n];
    let mut previous: Vec<i64> = vec![-1; n];
    let mut size: usize = 0;
    for i in 0..n {
        let k: usize = bisect_left(&tails, size, nums[i]);
        tails[k] = nums[i];
        tail_index[k] = i;
        if k == size {
            size += 1;
        }
        previous[i] = if k > 0 { tail_index[k - 1] as i64 } else { -1 };
    }
    let mut result: Vec<i32> = vec![0; size];
    let mut i: i64 = if size > 0 { tail_index[size - 1] as i64 } else { -1 };
    let mut pos: usize = size;
    while pos > 0 {
        pos -= 1;
        result[pos] = nums[i as usize];
        i = previous[i as usize];
    }
    result
}

/// Independent oracle: the O(n^2) dynamic programme (length of the best subsequence ending at each position).
pub fn longest_increasing_subsequence_quadratic(nums: &[i32]) -> usize {
    let mut best: Vec<usize> = vec![1; nums.len()];
    let mut answer: usize = 0;
    for i in 0..nums.len() {
        for j in 0..i {
            if nums[j] < nums[i] {
                best[i] = cmp::max(best[i], best[j] + 1);
            }
        }
        answer = cmp::max(answer, best[i]);
    }
    answer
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

/// Small deterministic generator (splitmix64) standing in for java.util.Random.
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

fn strictly_increasing(items: &[i32]) -> bool {
    for i in 1..items.len() {
        if items[i - 1] >= items[i] {
            return false;
        }
    }
    true
}

fn is_subsequence(items: &[i32], nums: &[i32]) -> bool {
    let mut pos: usize = 0;
    for &num in nums.iter() {
        if pos < items.len() && items[pos] == num {
            pos += 1;
        }
    }
    pos == items.len()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i32>> = vec![
        vec![0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15],
        vec![],
        vec![5],
        vec![5, 4, 3, 2, 1],            // strictly decreasing
        vec![1, 2, 3, 4, 5],            // strictly increasing
        vec![10, 9, 2, 5, 3, 7, 101, 18], // classic example -> [2,3,7,101] or [2,3,7,18]
    ];
    let expecteds: Vec<usize> = vec![6, 0, 1, 1, 5, 4];
    for i in 0..inputs.len() {
        let result: usize = longest_increasing_subsequence(&inputs[i]);
        t.check(
            (i + 1) as u32,
            result == expecteds[i],
            &format!("nums={:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    // --- second prompt: the O(n log n) algorithm, with the subsequence itself ---
    let sequence: Vec<i32> = vec![0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];
    let mut items: Vec<i32> = longest_increasing_subsequence_items(&sequence);
    let mut ok: bool = items.len() == 6 && strictly_increasing(&items) && is_subsequence(&items, &sequence);
    t.check(
        7,
        ok,
        &format!(
            "second prompt: an actual longest increasing subsequence (length 6) is returned in O(n log n) | Got: {:?}",
            items
        ),
    );

    let decreasing: Vec<i32> = longest_increasing_subsequence_items(&[3, 2, 1]);
    let empty: Vec<i32> = Vec::new();
    ok = longest_increasing_subsequence_items(&empty).len() == 0
        && longest_increasing_subsequence_items(&[7]) == vec![7]
        && (decreasing == vec![3] || decreasing == vec![2] || decreasing == vec![1])
        && longest_increasing_subsequence_items(&[2, 2, 2]) == vec![2]
        && longest_increasing_subsequence_items(&[1, 2, 3]) == vec![1, 2, 3];
    t.check(
        8,
        ok,
        "empty, single, decreasing, equal and increasing inputs (strictly increasing, so equal values do not chain)",
    );

    let mut rng = Rng(364);
    let mut bad: u32 = 0;
    let mut first_bad: String = String::from("[]");
    for _round in 0..2000 {
        let len: usize = rng.next_int(15);
        let mut nums: Vec<i32> = Vec::new();
        for _i in 0..len {
            nums.push(rng.next_int(17) as i32 - 8);
        }
        let found: Vec<i32> = longest_increasing_subsequence_items(&nums);
        let expected: usize = longest_increasing_subsequence_quadratic(&nums);
        if found.len() != expected
            || found.len() != longest_increasing_subsequence(&nums)
            || !strictly_increasing(&found)
            || !is_subsequence(&found, &nums)
        {
            if bad == 0 {
                first_bad = format!("{:?}", nums);
            }
            bad += 1;
        }
    }
    t.check(
        9,
        bad == 0,
        &format!(
            "2000 seeded random arrays: the subsequence is strictly increasing, really occurs in the array, and has the optimal length from the O(n^2) oracle | Bad: {}",
            first_bad
        ),
    );

    let mut big: Vec<i32> = vec![0; 200_000];
    for i in 0..big.len() {
        big[i] = ((i as i64 * 7919) % 100_003) as i32;
    }
    items = longest_increasing_subsequence_items(&big);
    t.check(
        10,
        items.len() == longest_increasing_subsequence(&big)
            && strictly_increasing(&items)
            && is_subsequence(&items, &big),
        &format!("200000 elements in O(n log n) | Length {}", items.len()),
    );

    // Extreme values must order correctly (no subtraction-based comparison that could overflow).
    let extremes: Vec<i32> = vec![i32::MAX, i32::MIN, 0, i32::MAX, i32::MIN];
    let extreme_items: Vec<i32> = longest_increasing_subsequence_items(&extremes);
    t.check(
        11,
        longest_increasing_subsequence(&extremes) == 3 && extreme_items == vec![i32::MIN, 0, i32::MAX],
        &format!("extreme int values compare correctly | Got: {:?}", extreme_items),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
