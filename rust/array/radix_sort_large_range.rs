// This problem was asked by Amazon.
//
// Given an array of a million integers between zero and a billion, out of
// order, how can you efficiently sort it? Assume that you cannot store an
// array of a billion elements in memory.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::time::Instant;

/// Sorts with the default digit size of 15 bits; see `radix_sort_bits`.
pub fn radix_sort(nums: &[i32]) -> Result<Vec<i32>, String> {
    radix_sort_bits(nums, 15)
}

/// LSD (least significant digit) radix sort. A direct counting sort would need a table with one slot per possible
/// value, a billion of them, which is exactly what the prompt rules out. Instead, split every number into digits
/// of `bits_per_pass` bits and sort by one digit at a time, least significant first, each pass with a small
/// bucket table (2^15 = 32768 buckets) and keeping the previous order among equal digits (stability is what makes
/// the passes combine into a full sort). Numbers below a billion need 30 bits, so two passes of 15 bits suffice;
/// the number of passes adapts to the largest value present. Each pass is a stable counting sort (bucket counts,
/// prefix offsets, then a stable scatter into a second array).
///
/// Cost for n numbers below 2^b: about ceil(b / bits_per_pass) passes of O(n + 2^bits_per_pass), i.e. O(n) for a
/// fixed range, versus O(n log n) for a comparison sort. Memory is O(n + 2^bits_per_pass), nowhere near a billion.
/// (A comparison sort such as `sort` is also fine at a million elements; radix sort shows how to exploit the
/// bounded range. For data too big for memory one would sort chunks and merge them.)
///
/// Returns a new sorted array; the input is not modified. Negative numbers return Err, as
/// does bits_per_pass < 1. Because the table has 2^bits_per_pass slots, bits_per_pass above 30 is also rejected with
/// Err (in Python the value is unbounded; here ints keep it within a sane table size).
///
/// Time Complexity: O(passes * (n + 2^bits_per_pass))
/// Space Complexity: O(n + 2^bits_per_pass)
pub fn radix_sort_bits(nums: &[i32], bits_per_pass: u32) -> Result<Vec<i32>, String> {
    for &x in nums.iter() {
        if x < 0 {
            return Err("numbers must be non-negative".to_string());
        }
    }
    if bits_per_pass < 1 {
        return Err("bitsPerPass must be at least 1".to_string());
    }
    if bits_per_pass > 30 {
        return Err("bitsPerPass must be at most 30".to_string());
    }

    let mut result: Vec<i32> = nums.to_vec();
    if result.len() < 2 {
        return Ok(result);
    }

    let mask: i32 = (1i32 << bits_per_pass) - 1;
    let mask_usize: usize = mask as usize;
    let mut largest: i64 = 0;
    for &x in result.iter() {
        if (x as i64) > largest {
            largest = x as i64;
        }
    }
    let mut scratch: Vec<i32> = vec![0; result.len()];
    let mut shift: u32 = 0;
    // Only passes with (largest >> shift) != 0 run, so shift never exceeds 30 inside the loop body.
    while shift < 63 && (largest >> shift) != 0 {
        let mut offsets: Vec<usize> = vec![0; mask_usize + 2];
        for &x in result.iter() {
            let d = ((x >> shift) & mask) as usize;
            offsets[d + 1] += 1;
        }
        for b in 0..=mask_usize {
            offsets[b + 1] += offsets[b];
        }
        for &x in result.iter() {
            let d = ((x >> shift) & mask) as usize;
            scratch[offsets[d]] = x;
            offsets[d] += 1;
        }
        std::mem::swap(&mut result, &mut scratch);
        shift += bits_per_pass;
    }
    Ok(result)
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

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 32) % (bound as u64)) as u32
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i32>> = vec![
        vec![],
        vec![5],
        vec![3, 1, 2],
        vec![0, 0, 0],
        vec![1000000000, 0, 999999999, 1],
        vec![2, 2, 1, 1, 3, 3],
        vec![32768, 1, 32767, 65536, 32769], // digit boundaries at 2^15
    ];
    let expected: Vec<Vec<i32>> = vec![
        vec![],
        vec![5],
        vec![1, 2, 3],
        vec![0, 0, 0],
        vec![0, 1, 999999999, 1000000000],
        vec![1, 1, 2, 2, 3, 3],
        vec![1, 32767, 32768, 32769, 65536],
    ];

    let mut number: u32 = 0;
    for c in 0..inputs.len() {
        number += 1;
        let snapshot: Vec<i32> = inputs[c].clone();
        let result: Vec<i32> = radix_sort(&inputs[c]).unwrap();
        t.check(
            number,
            result == expected[c] && inputs[c] == snapshot,
            &format!("nums={:?} | Expected: {:?}, Got: {:?}", inputs[c], expected[c], result),
        );
    }

    let mut rng = Rng(71);

    number += 1;
    let mut bad: Vec<u32> = Vec::new();
    let bit_sizes: Vec<u32> = vec![1, 3, 8, 15, 16];
    for &bits in bit_sizes.iter() {
        let mut data: Vec<i32> = Vec::with_capacity(3000);
        for _ in 0..3000 {
            data.push(rng.next_int(1_000_000_001) as i32);
        }
        let mut sorted: Vec<i32> = data.clone();
        sorted.sort();
        if radix_sort_bits(&data, bits).unwrap() != sorted {
            bad.push(bits);
        }
    }
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "the result does not depend on the digit size (1, 3, 8, 15 and 16 bits) | Bad: {:?}",
            bad
        ),
    );

    number += 1;
    let mut data: Vec<i32> = Vec::with_capacity(1_000_000);
    for _ in 0..1_000_000 {
        data.push(rng.next_int(1_000_000_001) as i32);
    }
    let started = Instant::now();
    let result: Vec<i32> = radix_sort(&data).unwrap();
    let elapsed: f64 = started.elapsed().as_secs_f64();
    let mut sorted: Vec<i32> = data.clone();
    sorted.sort();
    let ok = result == sorted && elapsed < 10.0;
    t.check(
        number,
        ok,
        &format!(
            "one million integers up to a billion, equal to the built-in sort | Radix took {:.2}s",
            elapsed
        ),
    );

    number += 1;
    let threw = radix_sort(&[3, -1]).is_err();
    t.check(number, threw, "negative number returns Err");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
