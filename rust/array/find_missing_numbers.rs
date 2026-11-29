// This problem was asked by Two Sigma.
//
// You are given an unsorted list of 999,000 unique integers, each from 1 and 1,000,000.
// Find the missing 1000 numbers. What is the computational and space complexity of your solution?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

const DEFAULT_UPPER: i32 = 1_000_000;

/// Same as `find_missing_bitmap` with upper = 1,000,000.
pub fn find_missing_bitmap_default(numbers: &[i32]) -> Result<Vec<i32>, String> {
    find_missing_bitmap(numbers, DEFAULT_UPPER)
}

/// Mark which values are present in a bitmap, then report the unmarked ones, in increasing order.
/// 1. Allocate one bit per possible value 1..upper (a byte array of (upper + 1) / 8 rounded up bytes:
///    125 KB for a million).
/// 2. Set the bit of every number in the array.
/// 3. Scan the values 1..upper in order and collect those whose bit is clear.
///
/// The result comes out already sorted. Input checks: every number must be in 1..upper and appear only
/// once (the prompt promises unique values), otherwise Err (the Java version throws
/// IllegalArgumentException). A negative upper is rejected too.
///
/// Complexity: one pass over the n inputs plus one pass over the range:
/// Time Complexity: O(n + upper), here about 2 million steps
/// Space Complexity: O(upper) bits, here 125 KB, plus the output of k missing numbers
/// (O(1) extra beyond that bitmap; it does not grow with n)
pub fn find_missing_bitmap(numbers: &[i32], upper: i32) -> Result<Vec<i32>, String> {
    if upper < 0 {
        return Err("upper must not be negative".to_string());
    }
    let mut bitmap: Vec<u8> = vec![0u8; ((upper >> 3) + 1) as usize];
    for &value in numbers {
        if value < 1 || value > upper {
            return Err(format!("{} is not an integer from 1 to {}", value, upper));
        }
        let index: usize = (value >> 3) as usize;
        let bit: u8 = 1u8 << ((value & 7) as u32);
        if (bitmap[index] & bit) != 0 {
            return Err(format!("{} appears more than once", value));
        }
        bitmap[index] = bitmap[index] | bit;
    }
    let mut missing: Vec<i32> = Vec::new();
    for value in 1..=upper {
        if (bitmap[(value >> 3) as usize] & (1u8 << ((value & 7) as u32))) == 0 {
            missing.push(value);
        }
    }
    Ok(missing)
}

/// Same as `find_missing_by_sorting` with upper = 1,000,000.
pub fn find_missing_by_sorting_default(numbers: &[i32]) -> Result<Vec<i32>, String> {
    find_missing_by_sorting(numbers, DEFAULT_UPPER)
}

/// Alternative that needs no extra bitmap when the array may be sorted in place: sort, then walk the sorted
/// array and the expected values 1..upper together and report the gaps. Validation is the same as for the
/// bitmap version (Err).
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(1) extra if sorted in place (this version sorts a copy: O(n))
pub fn find_missing_by_sorting(numbers: &[i32], upper: i32) -> Result<Vec<i32>, String> {
    let mut ordered: Vec<i32> = numbers.to_vec();
    ordered.sort();
    let mut missing: Vec<i32> = Vec::new();
    let mut expected: i64 = 1;
    for &value in ordered.iter() {
        if value < 1 || value > upper {
            return Err(format!("{} is not an integer from 1 to {}", value, upper));
        }
        if (value as i64) < expected {
            return Err(format!("{} appears more than once", value));
        }
        let mut gap: i64 = expected;
        while gap < value as i64 {
            missing.push(gap as i32);
            gap += 1;
        }
        expected = value as i64 + 1;
    }
    let mut gap: i64 = expected;
    while gap <= upper as i64 {
        missing.push(gap as i32);
        gap += 1;
    }
    Ok(missing)
}

/// Same as `find_missing_by_set_difference` with upper = 1,000,000.
pub fn find_missing_by_set_difference_default(numbers: &[i32]) -> Vec<i32> {
    find_missing_by_set_difference(numbers, DEFAULT_UPPER)
}

/// Independent oracle: the set of all values 1..upper minus the set of values present, in increasing order.
pub fn find_missing_by_set_difference(numbers: &[i32], upper: i32) -> Vec<i32> {
    let mut present: HashSet<i32> = HashSet::new();
    for &value in numbers {
        present.insert(value);
    }
    let mut missing: Vec<i32> = Vec::new();
    for value in 1..=upper {
        if !present.contains(&value) {
            missing.push(value);
        }
    }
    missing
}

// --- Test Suite ---

/// Re-implementation of java.util.Random so the Java seeds give the same streams.
struct JavaRandom {
    seed: u64,
}

impl JavaRandom {
    fn new(seed: i64) -> JavaRandom {
        JavaRandom { seed: ((seed as u64) ^ 0x5DEECE66D_u64) & ((1u64 << 48) - 1) }
    }

    fn next(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D_u64).wrapping_add(0xB_u64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        let mut r: i32 = self.next(31);
        let m: i32 = bound - 1;
        if (bound & m) == 0 {
            r = (((bound as i64) * (r as i64)) >> 31) as i32;
        } else {
            let mut u: i32 = r;
            loop {
                r = u % bound;
                if u.wrapping_sub(r).wrapping_add(m) >= 0 {
                    break;
                }
                u = self.next(31);
            }
        }
        r
    }

    /// Same algorithm as java.util.Collections.shuffle(list, rnd) on a RandomAccess list.
    fn shuffle<T>(&mut self, list: &mut Vec<T>) {
        let mut i: usize = list.len();
        while i > 1 {
            let j: usize = self.next_int(i as i32) as usize;
            list.swap(i - 1, j);
            i -= 1;
        }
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
    let mut rng = JavaRandom::new(190);
    let mut everything: Vec<i32> = Vec::new();
    for value in 1..=1_000_000 {
        everything.push(value);
    }
    rng.shuffle(&mut everything);
    let mut missing: Vec<i32> = everything[0..1000].to_vec();
    missing.sort();
    let mut present: Vec<i32> = Vec::new(); // the remaining values, already in shuffled order
    for i in 0..999_000usize {
        present.push(everything[1000 + i]);
    }

    let mut result: Vec<i32> = find_missing_bitmap_default(&present).unwrap_or_else(|_| Vec::new());
    t.check(
        1,
        result == missing && result.len() == 1000,
        &format!(
            "the prompt's scale: 999000 unique numbers from 1..1000000, the 1000 missing ones found (bitmap, O(n + N) time, 125 KB) | Found {}",
            result.len()
        ),
    );

    result = find_missing_by_sorting_default(&present).unwrap_or_else(|_| Vec::new());
    t.check(2, result == missing, "the sorting method finds the same 1000 numbers (O(n log n))");

    t.check(3, find_missing_by_set_difference_default(&present) == missing, "the set-difference oracle agrees");

    let numbers_cases: Vec<Vec<i32>> = vec![vec![], vec![1, 2, 3], vec![3, 1], vec![5], vec![1], vec![]];
    let uppers: Vec<i32> = vec![5, 3, 4, 5, 1, 0];
    let expected_cases: Vec<Vec<i32>> = vec![vec![1, 2, 3, 4, 5], vec![], vec![2, 4], vec![1, 2, 3, 4], vec![], vec![]];
    let mut test_number: u32 = 3;
    for i in 0..numbers_cases.len() {
        test_number += 1;
        let bitmap: Vec<i32> = find_missing_bitmap(&numbers_cases[i], uppers[i]).unwrap_or_else(|_| vec![-1]);
        let sorting: Vec<i32> = find_missing_by_sorting(&numbers_cases[i], uppers[i]).unwrap_or_else(|_| vec![-1]);
        let oracle: Vec<i32> = find_missing_by_set_difference(&numbers_cases[i], uppers[i]);
        let ok = bitmap == expected_cases[i] && sorting == expected_cases[i] && oracle == expected_cases[i];
        t.check(
            test_number,
            ok,
            &format!(
                "{:?} within 1..{} | Expected: {:?}, Got: {:?}",
                numbers_cases[i], uppers[i], expected_cases[i], bitmap
            ),
        );
    }

    test_number += 1;
    // The Python test also feeds 1.5, "2" and True; an i32 slice cannot hold those, so only the int cases remain.
    let bad_inputs: Vec<Vec<i32>> = vec![vec![0, 1], vec![1, 6], vec![1, 1], vec![-3]];
    let mut accepted: Vec<String> = Vec::new();
    for numbers in bad_inputs.iter() {
        if find_missing_bitmap(numbers, 5).is_ok() {
            accepted.push(format!("findMissingBitmap {:?}", numbers));
        }
        if find_missing_by_sorting(numbers, 5).is_ok() {
            accepted.push(format!("findMissingBySorting {:?}", numbers));
        }
    }
    t.check(
        test_number,
        accepted.is_empty(),
        &format!("out-of-range and repeated values are rejected | Accepted: {:?}", accepted),
    );

    test_number += 1;
    let mut bad: i32 = 0;
    let mut first_bad: String = "[]".to_string();
    for round in 0..500 {
        let upper: i32 = 1 + rng.next_int(60);
        let mut values: Vec<i32> = Vec::new();
        for v in 1..=upper {
            values.push(v);
        }
        rng.shuffle(&mut values);
        let count: usize = rng.next_int(upper + 1) as usize;
        let numbers: Vec<i32> = values[0..count].to_vec();
        let expected: Vec<i32> = find_missing_by_set_difference(&numbers, upper);
        let by_bitmap = find_missing_bitmap(&numbers, upper).unwrap_or_else(|_| vec![-1]);
        let by_sorting = find_missing_by_sorting(&numbers, upper).unwrap_or_else(|_| vec![-1]);
        if by_bitmap != expected || by_sorting != expected {
            if bad == 0 {
                first_bad = format!("({}, {:?})", upper, numbers);
            }
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!("500 seeded random small cases match the oracle | Bad: {}", first_bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
