// This problem was asked by Uber.
//
// Suppose an array sorted in ascending order is rotated at some pivot
// unknown to you beforehand. Find the minimum element in O(log N) time. You
// may assume the array does not contain duplicates.
//
// For example, given [5, 7, 10, 3, 4], return 3

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Binary search for the rotation point. Compare the middle element with the right end: if nums[mid] >
/// nums[hi], the drop (and so the minimum) lies strictly to the right of mid; otherwise the minimum is at mid
/// or to its left, so hi = mid. The range shrinks until lo == hi. Without duplicates the comparison is always
/// decisive. (With duplicates it would not be, and the worst case degrades to O(n).)
///
/// An array that was not rotated (or rotated by a full turn) returns its first element. An empty array
/// returns `Err` (the Java threw IllegalArgumentException).
///
/// Time Complexity: O(log n)
/// Space Complexity: O(1)
pub fn find_minimum(nums: &[i32]) -> Result<i32, String> {
    find_minimum_with(nums.len(), |i| nums[i])
}

/// Same search over any random-access source: `read(i)` returns the i-th element of an
/// array of the given size. It lets the tests count how many elements are read.
pub fn find_minimum_with<F: FnMut(usize) -> i32>(size: usize, mut read: F) -> Result<i32, String> {
    if size == 0 {
        return Err("array is empty".to_string());
    }
    let mut lo: usize = 0;
    let mut hi: usize = size - 1;
    while lo < hi {
        let mid: usize = lo + (hi - lo) / 2;
        let a: i32 = read(mid);
        let b: i32 = read(hi);
        if a > b {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    Ok(read(lo))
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
        vec![5, 7, 10, 3, 4],
        vec![1, 2, 3, 4, 5], // not rotated
        vec![2, 1],
        vec![9],
        vec![3, 4, 5, 1, 2],
        vec![4, 5, 6, 7, 0, 1, 2],
        vec![2, 3, 4, 5, 1], // pivot at the very end
        vec![5, 1, 2, 3, 4], // pivot right after the first element
        vec![-3, -2, -9, -8, -5],
    ];
    let expecteds: Vec<i32> = vec![3, 1, 1, 9, 1, 0, 1, 1, -9];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: i32 = find_minimum(&inputs[i]).unwrap();
        t.check(
            number,
            result == expecteds[i],
            &format!("nums={:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    number += 1;
    let mut bad: Vec<String> = Vec::new();
    for n in 1..40usize {
        let mut base: Vec<i32> = Vec::new();
        for i in 0..n {
            base.push(10 + 3 * i as i32);
        }
        for r in 0..n {
            let mut rotated: Vec<i32> = Vec::new();
            for i in 0..n {
                rotated.push(base[(i + r) % n]);
            }
            if find_minimum(&rotated).unwrap() != base[0] {
                bad.push(format!("{:?}", rotated));
            }
        }
    }
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "every rotation of sorted arrays of length 1..39 | Bad: {}",
            if bad.is_empty() { "[]".to_string() } else { bad[0].clone() }
        ),
    );

    number += 1;
    // Count element reads through a wrapper to confirm logarithmic behaviour.
    let mut big: Vec<i32> = vec![0; 1_000_000];
    for i in 0..500_000usize {
        big[i] = 500_000 + i as i32;
        big[500_000 + i] = i as i32;
    }
    let mut reads: u32 = 0;
    let result: i32 = find_minimum_with(big.len(), |i| {
        reads += 1;
        big[i]
    })
    .unwrap();
    t.check(
        number,
        result == 0 && reads < 100,
        &format!("1,000,000 elements read in O(log n) | Reads: {}", reads),
    );

    number += 1;
    let threw: bool = find_minimum(&[]).is_err();
    t.check(number, threw, "empty array returns an error (Java: IllegalArgumentException)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
