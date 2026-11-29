// This problem was asked by Google.
//
// We can determine how "out of order" an array A is by counting the number
// of inversions it has. Two elements A[i] and A[j] form an inversion if
// A[i] > A[j] but i < j. That is, a smaller element appears after a larger
// element.
//
// Given an array, count the number of inversions it has. Do this faster
// than O(N^2) time.
//
// You may assume each element in the array is distinct.
//
// For example, a sorted list has zero inversions. The array
// [2, 4, 1, 3, 5] has three inversions: (2, 1), (4, 1), and (4, 3). The
// array [5, 4, 3, 2, 1] has ten inversions: every distinct pair forms an
// inversion.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Modified merge sort: sorting the array is unavoidable already takes O(n log n), and every inversion is a pair
/// that gets "fixed" by some merge step. Whenever the merge takes an element from the right half before the left
/// half is exhausted, that right-half element is smaller than every remaining left-half element, so it
/// contributes one inversion per remaining left-half element. The input array is not modified. The count is an
/// i64 (up to n(n-1)/2 pairs). Equal elements are not counted as inversions.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn count_inversions(arr: &[i32]) -> i64 {
    let mut work: Vec<i32> = arr.to_vec();
    let mut buffer: Vec<i32> = vec![0; arr.len()];
    let n: usize = work.len();
    sort_and_count(&mut work, &mut buffer, 0, n)
}

fn sort_and_count(a: &mut [i32], buffer: &mut [i32], lo: usize, hi: usize) -> i64 {
    if hi - lo <= 1 {
        return 0;
    }
    let mid: usize = (lo + hi) / 2;
    let mut total: i64 = sort_and_count(a, buffer, lo, mid);
    total += sort_and_count(a, buffer, mid, hi);
    let mut i: usize = lo;
    let mut j: usize = mid;
    let mut k: usize = lo;
    while i < mid && j < hi {
        if a[i] <= a[j] {
            buffer[k] = a[i];
            k += 1;
            i += 1;
        } else {
            buffer[k] = a[j];
            k += 1;
            j += 1;
            total += (mid - i) as i64;
        }
    }
    while i < mid {
        buffer[k] = a[i];
        k += 1;
        i += 1;
    }
    while j < hi {
        buffer[k] = a[j];
        k += 1;
        j += 1;
    }
    a[lo..hi].copy_from_slice(&buffer[lo..hi]);
    total
}

/// Independent O(n^2) oracle used only to cross-check small inputs.
pub fn count_inversions_by_brute_force(arr: &[i32]) -> i64 {
    let mut count: i64 = 0;
    for i in 0..arr.len() {
        for j in (i + 1)..arr.len() {
            if arr[i] > arr[j] {
                count += 1;
            }
        }
    }
    count
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    /// Uniform-ish integer in [0, bound).
    fn next_int(&mut self, bound: i32) -> i32 {
        (self.next_u64() % (bound as u64)) as i32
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
        vec![2, 4, 1, 3, 5],
        vec![5, 4, 3, 2, 1],
        vec![1, 2, 3, 4, 5],
        vec![],
        vec![1],
        vec![2, 1],
    ];
    let expecteds: Vec<i64> = vec![3, 10, 0, 0, 0, 1];
    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: i64 = count_inversions(&inputs[i]);
        t.check(
            number,
            result == expecteds[i],
            &format!("Input: {:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    number += 1;
    let original: Vec<i32> = vec![9, 3, 7, 1];
    let snapshot: Vec<i32> = original.clone();
    count_inversions(&original);
    t.check(number, original == snapshot, "the input array is not reordered");

    number += 1;
    let mut rng = Rng(77);
    let mut bad: i32 = 0;
    for _round in 0..500 {
        let len: usize = rng.next_int(30) as usize;
        let mut arr: Vec<i32> = vec![0; len];
        for i in 0..len {
            arr[i] = rng.next_int(41) - 20;
        }
        if count_inversions(&arr) != count_inversions_by_brute_force(&arr) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("500 seeded random arrays match the O(n^2) oracle | Mismatches: {}", bad),
    );

    number += 1;
    let n: usize = 200_000;
    let mut reversed: Vec<i32> = vec![0; n];
    for i in 0..n {
        reversed[i] = (n - i) as i32;
    }
    let pairs: i64 = (n as i64) * (n as i64 - 1) / 2;
    t.check(
        number,
        count_inversions(&reversed) == pairs,
        &format!("200000 reversed elements have n(n-1)/2 = {} inversions (needs an i64)", pairs),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
