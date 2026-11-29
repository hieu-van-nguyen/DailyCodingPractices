// This problem was asked by Facebook.
//
// Given an array of numbers of length N, find both the minimum and maximum
// using less than 2 * (N - 2) comparisons

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::Cell;
use std::cmp::Ordering;

/// The smallest and the largest element found.
#[derive(Debug, Clone, PartialEq)]
pub struct MinMax<T> {
    pub min: T,
    pub max: T,
}

/// Finds the minimum and maximum of a slice, processing the elements in PAIRS. Comparing the two members of a pair
/// first tells which is the smaller and which the larger; only the smaller can set a new minimum and only the
/// larger a new maximum, so a pair costs 3 comparisons instead of the 4 that testing each element against both
/// extremes would take. (An odd length starts from the first element as both extremes; an even length starts from
/// the first pair's single comparison.) The total is ceil(3N / 2) - 2 comparisons.
///
/// Only "less than" (comparator(a, b) == Ordering::Less) is used, so every comparison made is counted by a caller
/// who wraps the comparator in a counting one (see the tests).
///
/// About the prompt's bound: ceil(3N/2) - 2 is below 2(N - 2) only from N = 6 on. For N <= 5 the prompt's
/// bound (2 or less for N = 3, and so on) is smaller than what any algorithm can achieve, since finding both
/// extremes needs at least ceil(3N/2) - 2 comparisons in the worst case.
///
/// Returns the (min, max) pair; an empty slice returns `Err`.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn find_min_max<T: Clone, F: Fn(&T, &T) -> Ordering>(nums: &[T], comparator: F) -> Result<MinMax<T>, String> {
    let n: usize = nums.len();
    if n == 0 {
        return Err(String::from("array is empty"));
    }

    let mut smallest: T;
    let mut largest: T;
    let start: usize;
    if n % 2 == 1 {
        smallest = nums[0].clone();
        largest = nums[0].clone();
        start = 1;
    } else {
        if comparator(&nums[1], &nums[0]) == Ordering::Less {
            smallest = nums[1].clone();
            largest = nums[0].clone();
        } else {
            smallest = nums[0].clone();
            largest = nums[1].clone();
        }
        start = 2;
    }

    let mut i: usize = start;
    while i < n {
        let a: T = nums[i].clone();
        let b: T = nums[i + 1].clone();
        let low: T;
        let high: T;
        if comparator(&a, &b) == Ordering::Less {
            low = a;
            high = b;
        } else {
            low = b;
            high = a;
        }
        if comparator(&low, &smallest) == Ordering::Less {
            smallest = low;
        }
        if comparator(&largest, &high) == Ordering::Less {
            largest = high;
        }
        i += 2;
    }
    Ok(MinMax { min: smallest, max: largest })
}

/// Convenience version for an i32 slice: returns `[minimum, maximum]`; an empty slice returns `Err`. Same
/// algorithm and comparison count as the generic version.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn find_min_max_ints(nums: &[i32]) -> Result<Vec<i32>, String> {
    let result: MinMax<i32> = find_min_max(nums, |a: &i32, b: &i32| a.cmp(b))?;
    Ok(vec![result.min, result.max])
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

    fn next_double(&mut self) -> f64 {
        let hi: i64 = self.next(26) as i64;
        let lo: i64 = self.next(27) as i64;
        (((hi << 27) + lo) as f64) * (1.0 / ((1u64 << 53) as f64))
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    // Counts every comparison made through the comparators below (the Python 'Counted' class).
    let comparisons: Cell<i64> = Cell::new(0);

    let inputs: Vec<Vec<i32>> = vec![
        vec![3, 1, 4, 1, 5, 9, 2, 6],
        vec![7],
        vec![2, 1],
        vec![5, 5, 5],
        vec![-3, -8, 0, 12, -1],
        vec![1, 2, 3, 4, 5, 6, 7],
        vec![7, 6, 5, 4, 3, 2, 1],
    ];
    let expected: Vec<Vec<i32>> = vec![
        vec![1, 9],
        vec![7, 7],
        vec![1, 2],
        vec![5, 5],
        vec![-8, 12],
        vec![1, 7],
        vec![1, 7],
    ];

    let mut number: u32 = 0;
    for c in 0..inputs.len() {
        number += 1;
        let result: Vec<i32> = find_min_max_ints(&inputs[c]).unwrap();
        t.check(
            number,
            result == expected[c],
            &format!("nums={:?} | Expected: {:?}, Got: {:?}", inputs[c], expected[c], result),
        );
    }

    let mut rng = JavaRandom::new(54);
    number += 1;
    let mut bad: Vec<String> = Vec::new();
    for n in 1..60i64 {
        for rep in 0..5 {
            let mut nums: Vec<i32> = Vec::new();
            let mut min: i32 = i32::MAX;
            let mut max: i32 = i32::MIN;
            for i in 0..n {
                let v: i32 = rng.next_int(41) - 20;
                nums.push(v);
                min = std::cmp::min(min, v);
                max = std::cmp::max(max, v);
            }
            comparisons.set(0);
            let result: MinMax<i32> = find_min_max(&nums, |a: &i32, b: &i32| {
                comparisons.set(comparisons.get() + 1);
                a.cmp(b)
            })
            .unwrap();
            let used: i64 = comparisons.get();
            let ceil_bound: i64 = (3 * n + 1) / 2 - 2;
            if result.min != min || result.max != max || used != ceil_bound {
                bad.push(format!("({}, {}, {})", n, used, ceil_bound));
            }
        }
    }
    let shown: Vec<String> = bad.iter().take(3).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "N = 1..59: correct extremes using exactly ceil(3N/2) - 2 comparisons | Bad: {:?}",
            shown
        ),
    );

    number += 1;
    let mut bad_n: Vec<i64> = Vec::new();
    for n in 6..200i64 {
        let mut nums: Vec<f64> = Vec::new();
        for i in 0..n {
            nums.push(rng.next_double());
        }
        comparisons.set(0);
        let _ = find_min_max(&nums, |a: &f64, b: &f64| {
            comparisons.set(comparisons.get() + 1);
            a.partial_cmp(b).unwrap()
        })
        .unwrap();
        if !(comparisons.get() < 2 * (n - 2)) {
            bad_n.push(n);
        }
    }
    let shown_n: Vec<i64> = bad_n.iter().take(3).cloned().collect();
    t.check(
        number,
        bad_n.is_empty(),
        &format!(
            "the prompt's bound (< 2(N - 2)) holds for every N from 6 to 199 | Bad: {:?}",
            shown_n
        ),
    );

    number += 1;
    let mut small: Vec<String> = Vec::new();
    let mut ok = true;
    for n in 1..6i64 {
        let mut nums: Vec<i64> = Vec::new();
        for i in 0..n {
            nums.push(i);
        }
        comparisons.set(0);
        let _ = find_min_max(&nums, |a: &i64, b: &i64| {
            comparisons.set(comparisons.get() + 1);
            a.cmp(b)
        })
        .unwrap();
        let used: i64 = comparisons.get();
        let bound: i64 = 2 * (n - 2);
        small.push(format!("{}=({}, {})", n, used, bound));
        if bound > 0 && used < bound {
            ok = false;
        }
    }
    t.check(
        number,
        ok,
        &format!(
            "for N = 1..5 the prompt's bound cannot be met (used, bound): {{{}}}",
            small.join(", ")
        ),
    );

    number += 1;
    let empty: Vec<i32> = Vec::new();
    let threw: bool = find_min_max_ints(&empty).is_err();
    t.check(number, threw, "empty list raises an error (IllegalArgumentException in Java)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
