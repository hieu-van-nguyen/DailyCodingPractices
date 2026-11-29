// This problem was asked by Netflix.
//
// Given an array of integers, determine whether it contains a Pythagorean
// triplet.
//
// Recall that a Pythogorean triplet (a, b, c) is defined by the equation a2+
// b2= c2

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

fn square(value: i32) -> i64 {
    (value as i64) * (value as i64)
}

/// Pythagorean triplets are made of POSITIVE integers, so zeros and negative numbers are ignored (otherwise
/// 0, 5, 5 or -3, 4, 5 would "qualify" through a degenerate or sign-flipped reading). Three elements at three
/// different positions are needed; equal values at different positions are fine.
///
/// Square the positive values and sort them. For each candidate c^2 from the largest down, look for two
/// smaller squares adding up to it with the classic two-pointer sweep (move the low pointer up when the sum
/// is too small, the high pointer down when it is too large). Squares are exact integers (held in i64: a
/// positive i32 squared is below 2^62, and the sum of two such squares is below 2^63), so there is no
/// rounding.
///
/// Returns a triplet [a, b, c] of the original values with a <= b < c, or None if there is none.
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(n)
pub fn find_pythagorean_triplet(numbers: &[i32]) -> Option<Vec<i32>> {
    let mut values: Vec<i32> = Vec::new();
    for &v in numbers.iter() {
        if v > 0 {
            values.push(v);
        }
    }
    values.sort();
    for c in (2..values.len()).rev() {
        let target: i64 = square(values[c]);
        let mut low: usize = 0;
        let mut high: usize = c - 1;
        while low < high {
            let total: i64 = square(values[low]) + square(values[high]);
            if total == target {
                let lo_v = std::cmp::min(values[low], values[high]);
                let hi_v = std::cmp::max(values[low], values[high]);
                return Some(vec![lo_v, hi_v, values[c]]);
            }
            if total < target {
                low += 1;
            } else {
                high -= 1;
            }
        }
    }
    None
}

/// The yes/no answer the prompt asks for.
pub fn has_pythagorean_triplet(numbers: &[i32]) -> bool {
    find_pythagorean_triplet(numbers).is_some()
}

/// Independent oracle: test every choice of three positions.
pub fn has_pythagorean_triplet_brute_force(numbers: &[i32]) -> bool {
    let n = numbers.len();
    for i in 0..n {
        for j in (i + 1)..n {
            for k in (j + 1)..n {
                let mut trio: [i32; 3] = [numbers[i], numbers[j], numbers[k]];
                if trio[0] > 0 && trio[1] > 0 && trio[2] > 0 {
                    trio.sort();
                    if square(trio[0]) + square(trio[1]) == square(trio[2]) {
                        return true;
                    }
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

fn show(triplet: &Option<Vec<i32>>) -> String {
    match triplet {
        None => "None".to_string(),
        Some(v) => format!("{:?}", v),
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

    let mut result = find_pythagorean_triplet(&[3, 1, 4, 6, 5]);
    t.check(
        1,
        result == Some(vec![3, 4, 5]),
        &format!("3, 4, 5 hidden in the array | Expected: [3, 4, 5], Got: {}", show(&result)),
    );

    result = find_pythagorean_triplet(&[10, 4, 6, 12, 5]);
    t.check(
        2,
        result.is_none(),
        &format!("no triplet | Expected: None, Got: {}", show(&result)),
    );

    result = find_pythagorean_triplet(&[13, 5, 12, 100]);
    t.check(
        3,
        result == Some(vec![5, 12, 13]),
        &format!("5, 12, 13 | Got: {}", show(&result)),
    );

    t.check(
        4,
        find_pythagorean_triplet(&[]).is_none() && find_pythagorean_triplet(&[3, 4]).is_none(),
        "fewer than three numbers",
    );
    t.check(
        5,
        !has_pythagorean_triplet(&[-3, -4, -5]) && !has_pythagorean_triplet(&[-3, 4, 5]),
        "negative numbers are ignored (triplets are positive)",
    );
    t.check(
        6,
        !has_pythagorean_triplet(&[0, 5, 5]) && !has_pythagorean_triplet(&[0, 0, 0]),
        "zeros do not make degenerate triplets",
    );
    t.check(
        7,
        !has_pythagorean_triplet(&[5, 5, 7]) && !has_pythagorean_triplet(&[1, 1, 1]),
        "no triple from repeated values alone",
    );

    result = find_pythagorean_triplet(&[6, 8, 10, 6, 8, 10]);
    t.check(
        8,
        result == Some(vec![6, 8, 10]),
        &format!("duplicated values are fine | Got: {}", show(&result)),
    );

    result = find_pythagorean_triplet(&[20, 99, 101, 1000]);
    t.check(
        9,
        result == Some(vec![20, 99, 101]),
        &format!("larger values (20, 99, 101) | Got: {}", show(&result)),
    );

    let mut rng = Rng::new(105);
    let mut bad: Vec<String> = Vec::new();
    let mut with_triplet: i32 = 0;
    let mut without: i32 = 0;
    for _round in 0..5000 {
        let len = rng.next_int(11) as usize;
        let mut numbers: Vec<i32> = Vec::new();
        for _ in 0..len {
            numbers.push(rng.next_int(19) - 2);
        }
        let found = find_pythagorean_triplet(&numbers);
        let expected = has_pythagorean_triplet_brute_force(&numbers);
        if expected {
            with_triplet += 1;
        } else {
            without += 1;
        }
        let mut valid = found.is_none();
        if let Some(f) = &found {
            let mn = *f.iter().min().unwrap();
            valid = square(f[0]) + square(f[1]) == square(f[2]) && mn > 0;
            for &v in f.iter() {
                valid = valid && count(&numbers, v) >= count(f, v);
            }
        }
        if found.is_some() != expected || !valid {
            bad.push(format!("{:?} -> {}", numbers, show(&found)));
        }
    }
    let ok = bad.is_empty() && with_triplet > 100 && without > 100;
    let shown_len = std::cmp::min(2, bad.len());
    t.check(
        10,
        ok,
        &format!(
            "5000 seeded random arrays match the three-loop oracle, and any triple returned really is one taken from the input ({} with, {} without) | Bad: {}",
            with_triplet,
            without,
            show_list(&bad[0..shown_len])
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
