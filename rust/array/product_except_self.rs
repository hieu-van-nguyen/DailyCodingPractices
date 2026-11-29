// This problem was asked by Uber.
//
// Given an array of integers, return a new array such that each element at
// index i of the new array is the product of all the numbers in the original
// array except the one at i.
//
// For example, if our input was [1, 2, 3, 4, 5], the expected output would be
// [120, 60, 40, 30, 24]. If our input was [3, 2, 1], the expected output
// would be [2, 3, 6].
//
// Follow-up: what if you can't use division?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

/// No-division solution (the follow-up): for each index, the answer is the product of everything to its left times
/// the product of everything to its right. Build a prefix-product pass and a suffix-product pass and combine them.
///
/// Values are i64. The products are computed exactly in i128 (the Java used BigInteger) and each answer is
/// converted back to i64 with a range check: an answer that does not fit in an i64 returns Err instead of silently
/// wrapping (an intermediate product that is too big for i64 does not matter when the final answer, for example
/// one multiplied by a zero, fits). i128 overflow itself is also reported as Err; the tested magnitudes stay well
/// inside i128.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1) extra (output array not counted)
pub fn product_except_self(nums: &[i64]) -> Result<Vec<i64>, String> {
    let n = nums.len();
    let mut result: Vec<i128> = vec![1; n];

    let mut prefix: i128 = 1;
    for i in 0..n {
        result[i] = prefix;
        prefix = match prefix.checked_mul(nums[i] as i128) {
            Some(v) => v,
            None => return Err("intermediate product overflow".to_string()),
        };
    }

    let mut suffix: i128 = 1;
    for i in (0..n).rev() {
        result[i] = match result[i].checked_mul(suffix) {
            Some(v) => v,
            None => return Err("product overflow".to_string()),
        };
        suffix = match suffix.checked_mul(nums[i] as i128) {
            Some(v) => v,
            None => return Err("intermediate product overflow".to_string()),
        };
    }

    let mut answer: Vec<i64> = Vec::with_capacity(n);
    for i in 0..n {
        let v = result[i];
        if v > (i64::MAX as i128) || v < (i64::MIN as i128) {
            return Err("answer does not fit in a long".to_string());
        }
        answer.push(v as i64);
    }
    Ok(answer)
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

    let inputs: Vec<Vec<i64>> = vec![
        vec![1, 2, 3, 4, 5],
        vec![3, 2, 1],
        vec![1, 1],
        vec![0, 4, 3],  // single zero
        vec![0, 4, 0],  // two zeros
        vec![-1, 2, -3], // negative numbers
    ];
    let expected: Vec<Vec<i64>> = vec![
        vec![120, 60, 40, 30, 24],
        vec![2, 3, 6],
        vec![1, 1],
        vec![12, 0, 0],
        vec![0, 0, 0],
        vec![-6, 3, -2],
    ];

    for i in 0..inputs.len() {
        let result = product_except_self(&inputs[i]);
        let ok = match &result {
            Ok(v) => *v == expected[i],
            Err(_) => false,
        };
        t.check(
            (i + 1) as u32,
            ok,
            &format!(
                "Input: {:?} | Expected: {:?}, Got: {:?}",
                inputs[i], expected[i], result
            ),
        );
    }

    let mut number: u32 = (inputs.len() as u32) + 1;
    let big: i64 = 1i64 << 40;
    let threw = product_except_self(&[big, big, 3]).is_err();
    t.check(
        number,
        threw,
        "an answer beyond the long range returns Err instead of wrapping around",
    );
    number += 1;

    let two_zeros = product_except_self(&[big, big, 5, 0, 0]);
    t.check(
        number,
        two_zeros == Ok(vec![0, 0, 0, 0, 0]),
        "two zeros make every answer 0 even though intermediate products exceed the long range (exact i128 arithmetic)",
    );
    number += 1;

    let large: Vec<i64> = vec![1i64 << 20, 1i64 << 20, 1i64 << 20];
    t.check(
        number,
        product_except_self(&large) == Ok(vec![1i64 << 40, 1i64 << 40, 1i64 << 40]),
        "large but representable answers are exact",
    );
    number += 1;

    if t.failures > 0 {
        std::process::exit(1);
    }
}
