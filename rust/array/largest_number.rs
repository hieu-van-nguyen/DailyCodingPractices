// This problem was asked by Twitter.
//
// Given a list of numbers, create an algorithm that arranges them in order
// to form the largest possible integer. For example, given
// [10, 7, 76, 415], you should return 77641510.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

/// Strip leading zeros from a string of decimal digits ("000" -> "0"), like parsing it as a BigInteger.
fn normalize(digits: &str) -> String {
    let trimmed: &str = digits.trim_start_matches('0');
    if trimmed.is_empty() {
        "0".to_string()
    } else {
        trimmed.to_string()
    }
}

/// Compare two normalized non-negative decimal strings by numeric value.
fn compare_decimal(a: &str, b: &str) -> Ordering {
    if a.len() != b.len() {
        a.len().cmp(&b.len())
    } else {
        a.cmp(b)
    }
}

/// Order the numbers by a pairwise rule: a goes before b when the text a + b is greater than b + a ("7" before
/// "76" because 776 > 767; "9" before "91" because 991 > 919). This comparison is a consistent total order,
/// so sorting with it and joining the result gives the largest concatenation. Comparing plain numbers or plain
/// strings would be wrong, because a prefix like "7" has to be treated as if it repeated itself ("76" vs "7":
/// the 7 wins at 776).
///
/// Returns the decimal digits as a `String` (the concatenation can exceed any primitive type, mirroring
/// Java's BigInteger / Python's arbitrary-precision int); an array of zeros gives "0" (not "000"), and an
/// empty array gives "0". Negative numbers return Err (Java throws IllegalArgumentException) because they
/// have no digits to concatenate in the intended sense.
///
/// Time Complexity: O(n log n * d) for d digits per number
/// Space Complexity: O(n * d)
pub fn largest_number(nums: &[i32]) -> Result<String, String> {
    for &x in nums {
        if x < 0 {
            return Err("numbers must be non-negative".to_string());
        }
    }

    let mut texts: Vec<String> = Vec::new();
    for &x in nums {
        texts.push(x.to_string());
    }
    texts.sort_by(|a, b| {
        let ba: String = format!("{}{}", b, a);
        let ab: String = format!("{}{}", a, b);
        ba.cmp(&ab)
    });
    if texts.is_empty() {
        return Ok("0".to_string());
    }
    let joined: String = texts.join("");
    Ok(normalize(&joined))
}

/// Independent oracle: try every ordering.
pub fn largest_number_brute_force(nums: &[i32]) -> String {
    if nums.is_empty() {
        return "0".to_string();
    }
    let mut best: Option<String> = None;
    let mut used: Vec<bool> = vec![false; nums.len()];
    let mut prefix: String = String::new();
    permute(nums, &mut used, &mut prefix, &mut best);
    best.unwrap_or_else(|| "0".to_string())
}

fn permute(nums: &[i32], used: &mut Vec<bool>, prefix: &mut String, best: &mut Option<String>) {
    let length: usize = prefix.len();
    let mut complete: bool = true;
    for i in 0..nums.len() {
        if used[i] {
            continue;
        }
        complete = false;
        used[i] = true;
        prefix.push_str(&nums[i].to_string());
        permute(nums, used, prefix, best);
        prefix.truncate(length);
        used[i] = false;
    }
    if complete {
        let value: String = normalize(prefix);
        let better: bool = match best.as_ref() {
            None => true,
            Some(current) => compare_decimal(&value, current) == Ordering::Greater,
        };
        if better {
            *best = Some(value);
        }
    }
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
        vec![10, 7, 76, 415],
        vec![],
        vec![5],
        vec![0, 0, 0],
        vec![3, 30, 34, 5, 9],
        vec![1, 11, 111],
        vec![9, 91, 919], // order 9, 919, 91
        vec![121, 12],
        vec![0, 10],
        vec![20, 1],
    ];
    let expected: Vec<i64> = vec![77641510, 0, 5, 0, 9534330, 111111, 991991, 12121, 100, 201];

    let mut test_number: u32 = 0;
    for i in 0..inputs.len() {
        test_number += 1;
        let result: String = largest_number(&inputs[i]).unwrap_or_else(|e| e);
        t.check(
            test_number,
            result == expected[i].to_string(),
            &format!("nums={:?} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    test_number += 1;
    let mut rng = JavaRandom::new(47);
    let pool: Vec<i32> = vec![0, 1, 2, 9, 10, 11, 12, 19, 21, 90, 91, 100, 121, 919];
    let mut bad: Vec<String> = Vec::new();
    for round in 0..300 {
        let len: usize = rng.next_int(7) as usize;
        let mut nums: Vec<i32> = vec![0; len];
        for i in 0..len {
            nums[i] = pool[rng.next_int(pool.len() as i32) as usize];
        }
        let fast: Result<String, String> = largest_number(&nums);
        let slow: String = largest_number_brute_force(&nums);
        if fast != Ok(slow) {
            bad.push(format!("{:?}", nums));
        }
    }
    let shown: usize = bad.len().min(2);
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "300 seeded random lists (heavy on shared prefixes) match all-permutations | Bad: [{}]",
            bad[0..shown].join(", ")
        ),
    );

    test_number += 1;
    match largest_number(&[3, -1]) {
        Ok(_) => t.check(test_number, false, "negative | Expected: error (IllegalArgumentException in Java)"),
        Err(_) => t.check(test_number, true, "negative number returns an error (IllegalArgumentException in Java)"),
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
