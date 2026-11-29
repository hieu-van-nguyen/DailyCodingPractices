// This problem was asked by Microsoft.
//
// Given an array of numbers and a number k, determine if there are three
// entries in the array which add up to the specified number k.
//
// For example, given [20, 303, 3, 4, 25] and k = 49, return true as 20 + 4 +
// 25 = 49

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

/// Java's java.util.Random linear congruential generator (same stream for the same seed).
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { seed: (seed ^ 0x5DEECE66D) & ((1u64 << 48) - 1) }
    }

    fn next_bits31(&mut self) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D).wrapping_add(0xB) & ((1u64 << 48) - 1);
        (self.seed >> 17) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if bound & (bound - 1) == 0 {
            return (((bound as i64) * (self.next_bits31() as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits31();
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
    }
}

/// Sort a copy, fix the first entry, and look for the other two with the classic two-pointer sweep over the
/// rest: if the pair is too small move the left pointer up, if too large move the right pointer down. That is
/// O(n) per first entry, O(n^2) overall, rather than the O(n^3) of trying every triple. The three entries must
/// be at three different POSITIONS (a value that occurs once cannot be used twice). Sums are computed in
/// i64, so i32 inputs never overflow.
///
/// Returns a triple [a, b, c] of values with a <= b <= c adding to k, or None. The input is not modified.
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(n) for the sorted copy
pub fn find_three_sum(numbers: &[i32], k: i64) -> Option<Vec<i32>> {
    let mut ordered: Vec<i32> = numbers.to_vec();
    ordered.sort();
    let n: usize = ordered.len();
    for first in 0..n.saturating_sub(2) {
        if first > 0 && ordered[first] == ordered[first - 1] {
            continue;
        }
        let mut low: usize = first + 1;
        let mut high: usize = n - 1;
        while low < high {
            let total: i64 = (ordered[first] as i64) + (ordered[low] as i64) + (ordered[high] as i64);
            if total == k {
                return Some(vec![ordered[first], ordered[low], ordered[high]]);
            }
            if total < k {
                low += 1;
            } else {
                high -= 1;
            }
        }
    }
    None
}

/// Same algorithm for floating-point numbers (the Python version also accepts floats). Doubles compare
/// exactly, so use integers where exactness matters (sums such as 0.1 + 0.2 are not exact).
pub fn find_three_sum_f64(numbers: &[f64], k: f64) -> Option<Vec<f64>> {
    let mut ordered: Vec<f64> = numbers.to_vec();
    ordered.sort_by(|a, b| a.partial_cmp(b).unwrap_or(Ordering::Equal));
    let n: usize = ordered.len();
    for first in 0..n.saturating_sub(2) {
        if first > 0 && ordered[first] == ordered[first - 1] {
            continue;
        }
        let mut low: usize = first + 1;
        let mut high: usize = n - 1;
        while low < high {
            let total: f64 = ordered[first] + ordered[low] + ordered[high];
            if total == k {
                return Some(vec![ordered[first], ordered[low], ordered[high]]);
            }
            if total < k {
                low += 1;
            } else {
                high -= 1;
            }
        }
    }
    None
}

/// The yes/no answer the prompt asks for.
pub fn has_three_sum(numbers: &[i32], k: i64) -> bool {
    find_three_sum(numbers, k).is_some()
}

pub fn has_three_sum_f64(numbers: &[f64], k: f64) -> bool {
    find_three_sum_f64(numbers, k).is_some()
}

/// Independent oracle: every choice of three positions.
pub fn has_three_sum_brute_force(numbers: &[i32], k: i64) -> bool {
    let n = numbers.len();
    for i in 0..n {
        for j in (i + 1)..n {
            for l in (j + 1)..n {
                if (numbers[i] as i64) + (numbers[j] as i64) + (numbers[l] as i64) == k {
                    return true;
                }
            }
        }
    }
    false
}

pub fn has_three_sum_brute_force_f64(numbers: &[f64], k: f64) -> bool {
    let n = numbers.len();
    for i in 0..n {
        for j in (i + 1)..n {
            for l in (j + 1)..n {
                if numbers[i] + numbers[j] + numbers[l] == k {
                    return true;
                }
            }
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

fn show_list(items: &[String]) -> String {
    format!("[{}]", items.join(", "))
}

fn count(array: &[i32], value: i32) -> i32 {
    let mut c: i32 = 0;
    for &v in array.iter() {
        if v == value {
            c += 1;
        }
    }
    c
}

fn main() {
    let mut t = Tester { failures: 0 };

    let result: Option<Vec<i32>> = find_three_sum(&[20, 303, 3, 4, 25], 49);
    let result_text: String = match &result {
        None => "None".to_string(),
        Some(v) => format!("{:?}", v),
    };
    t.check(
        1,
        result == Some(vec![4, 20, 25]),
        &format!("prompt example: 20 + 4 + 25 | Got: {}", result_text),
    );

    let number_lists: Vec<Vec<i32>> = vec![
        vec![20, 303, 3, 4, 25],
        vec![],
        vec![1, 2],
        vec![1, 2, 3],
        vec![5],
        vec![5, 5],
        vec![5, 5, 5],
        vec![-5, 1, 4, 10],
        vec![-1, -2, -3],
        vec![0, 0, 0],
        vec![1, 1, 2],
    ];
    let ks: Vec<i64> = vec![50, 0, 3, 6, 15, 15, 15, 0, -6, 0, 5];
    let expecteds: Vec<bool> = vec![false, false, false, true, false, false, true, true, true, true, false];
    // notes: one entry cannot be used three times, nor can two entries be used three times
    let mut test_number: u32 = 1;
    for i in 0..number_lists.len() {
        test_number += 1;
        let got: bool = has_three_sum(&number_lists[i], ks[i]);
        t.check(
            test_number,
            got == expecteds[i] && got == has_three_sum_brute_force(&number_lists[i], ks[i]),
            &format!(
                "numbers={:?}, k={} | Expected: {}, Got: {}",
                number_lists[i], ks[i], expecteds[i], got
            ),
        );
    }

    test_number += 1;
    let floats: Vec<f64> = vec![1.5, 2.5, 3.0];
    let float_got: bool = has_three_sum_f64(&floats, 7.0);
    t.check(
        test_number,
        float_got && float_got == has_three_sum_brute_force_f64(&floats, 7.0),
        &format!("numbers={:?}, k=7.0 | Expected: true, Got: {}", floats, float_got),
    );

    test_number += 1;
    let original: Vec<i32> = vec![20, 303, 3, 4, 25];
    let _ = has_three_sum(&original, 49);
    t.check(
        test_number,
        original == vec![20, 303, 3, 4, 25],
        "the input array is not reordered",
    );

    test_number += 1;
    let mut rng = Rng::new(146);
    let mut bad: Vec<String> = Vec::new();
    let mut yes: i32 = 0;
    let mut no: i32 = 0;
    for _round in 0..3000 {
        let len = rng.next_int(10) as usize;
        let mut numbers: Vec<i32> = Vec::new();
        for _ in 0..len {
            numbers.push(rng.next_int(21) - 10);
        }
        let k: i32 = rng.next_int(41) - 20;
        let found: Option<Vec<i32>> = find_three_sum(&numbers, k as i64);
        let expected: bool = has_three_sum_brute_force(&numbers, k as i64);
        if expected {
            yes += 1;
        } else {
            no += 1;
        }
        let mut valid: bool = found.is_none();
        if let Some(f) = &found {
            valid = (f[0] as i64) + (f[1] as i64) + (f[2] as i64) == (k as i64);
            for &v in f.iter() {
                valid = valid && count(&numbers, v) >= count(f, v);
            }
        }
        if found.is_some() != expected || !valid {
            bad.push(format!("{:?}, {}", numbers, k));
        }
    }
    let ok: bool = bad.is_empty() && yes > 300 && no > 300;
    let shown_len = std::cmp::min(2, bad.len());
    t.check(
        test_number,
        ok,
        &format!(
            "3000 seeded random cases match the three-loop oracle, and a returned triple really is made of distinct positions ({} yes, {} no) | Bad: {}",
            yes,
            no,
            show_list(&bad[0..shown_len])
        ),
    );

    test_number += 1;
    let maxes: Vec<i32> = vec![i32::MAX, i32::MAX, i32::MAX];
    t.check(
        test_number,
        !has_three_sum(&maxes, -3i64) && has_three_sum(&maxes, 3i64 * (i32::MAX as i64)),
        "extreme values: sums are computed in i64, so i32 overflow gives neither false positives nor negatives",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
