// This problem was asked by Microsoft.
//
// Given an unsorted array of integers, find the length of the longest
// consecutive elements sequence.
//
// For example, given [100, 4, 200, 1, 3, 2], the longest consecutive
// element sequence is [1, 2, 3, 4]. Return its length: 4.
//
// Your algorithm should run in O(n) complexity.
//
// This problem was asked by Facebook.
//
// Given a list of integers L, find the maximum length of a sequence of consecutive numbers that can be formed using elements from L.
//
// For example, given L = [5, 2, 99, 3, 4, 1, 100], return 5 as we can build a sequence [1, 2, 3, 4, 5] which has length 5.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;
use std::collections::HashSet;

/// Put every number in a set for O(1) membership checks, then only start counting a run from numbers that
/// are the *start* of a run (i.e. num - 1 is not in the set). Without that guard, every member of a
/// run of length k would independently walk the whole run, degrading to O(n^2) in the worst case (e.g. a
/// fully consecutive input) despite looking like an O(n) algorithm. Values are kept as i64 so the probes
/// for num - 1 and num + 1 cannot overflow at the i32 limits.
///
/// Time Complexity: O(n) -- each number is the start of a walked run at most once across the whole function
/// Space Complexity: O(n), for the set
pub fn longest_consecutive(nums: &[i32]) -> i32 {
    let mut num_set: HashSet<i64> = HashSet::new();
    for &num in nums.iter() {
        num_set.insert(num as i64);
    }
    let mut longest: i32 = 0;
    for &num in num_set.iter() {
        if !num_set.contains(&(num - 1)) {
            let mut length: i32 = 1;
            let mut current: i64 = num;
            while num_set.contains(&(current + 1)) {
                current += 1;
                length += 1;
            }
            if length > longest {
                longest = length;
            }
        }
    }
    longest
}

/// Independent oracle: sort the distinct values and take the longest run of +1 steps.
pub fn longest_consecutive_by_sorting(nums: &[i32]) -> i32 {
    let mut distinct: BTreeSet<i32> = BTreeSet::new();
    for &num in nums.iter() {
        distinct.insert(num);
    }
    let mut best: i32 = if distinct.is_empty() { 0 } else { 1 };
    let mut run: i32 = best;
    let mut previous: Option<i64> = None;
    for &current in distinct.iter() {
        if let Some(p) = previous {
            run = if current as i64 == p + 1 { run + 1 } else { 1 };
            if run > best {
                best = run;
            }
        }
        previous = Some(current as i64);
    }
    best
}

// --- Test Suite ---

/// Java's java.util.Random (48-bit LCG) so the seeded streams match the Java tests.
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: i64) -> Rng {
        Rng { seed: ((seed as u64) ^ 0x5DEECE66Du64) & ((1u64 << 48) - 1) }
    }

    fn next_bits(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66Du64).wrapping_add(0xBu64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if (bound & bound.wrapping_neg()) == bound {
            return (((bound as i64) * (self.next_bits(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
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

    let inputs: Vec<Vec<i32>> = vec![
        vec![100, 4, 200, 1, 3, 2],
        vec![],
        vec![1],
        vec![1, 2, 0, 1],                          // duplicates don't inflate the count
        vec![9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6],   // -1..1 is a 3-run; 3..9 is a 7-run
        vec![5, 4, 3, 2, 1],                       // already consecutive, unordered input
    ];
    let expecteds: Vec<i32> = vec![4, 0, 1, 3, 7, 5];
    for i in 0..inputs.len() {
        let result = longest_consecutive(&inputs[i]);
        t.check(
            (i + 1) as u32,
            result == expecteds[i],
            &format!("nums={:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    // --- second prompt: the same problem (p373) ---
    let result = longest_consecutive(&[5, 2, 99, 3, 4, 1, 100]);
    t.check(
        7,
        result == 5,
        &format!("second prompt: [5, 2, 99, 3, 4, 1, 100] builds 1..5 | Expected: 5, Got: {}", result),
    );

    let mut rng = Rng::new(373);
    let mut bad: i32 = 0;
    for _round in 0..2000 {
        let len = rng.next_int(19) as usize;
        let mut nums: Vec<i32> = Vec::new();
        for _i in 0..len {
            nums.push(rng.next_int(25) - 12);
        }
        if longest_consecutive(&nums) != longest_consecutive_by_sorting(&nums) {
            bad += 1;
        }
    }
    t.check(
        8,
        bad == 0,
        &format!("2000 seeded random lists (duplicates, negatives) match the sorting method | Bad: {}", bad),
    );

    t.check(
        9,
        longest_consecutive(&[i32::MAX, i32::MIN, i32::MAX - 1]) == 2
            && longest_consecutive(&[i32::MIN, i32::MIN + 1, i32::MIN + 2]) == 3,
        "extreme int values do not overflow when probing num - 1 and num + 1",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
