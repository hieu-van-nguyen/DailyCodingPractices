// This problem was asked by Palantir.
//
// Given a number represented by a list of digits, find the next greater
// permutation of a number, in terms of lexicographic ordering. If there is
// not a greater permutation possible, return the permutation with the
// lowest value/ordering.
//
// For example, the list [1,2,3] should return [1,3,2]. The list [1,3,2]
// should return [2,1,3]. The list [3,2,1] should return [1,2,3].
//
// Can you perform the operation without allocating extra memory
// (disregarding the input memory)?
//
// This problem was asked by IBM.
//
// Given an integer, find the next permutation of it in absolute order. For
// example, given 48975, the next permutation would be 49578.
//
// (Same algorithm on the integer's digits: `next_permutation_of_integer`.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// In place, O(1) extra space:
/// 1. Scan from the right to find the first index i where digits[i] < digits[i + 1] (the first place the
///    sequence stops being non-increasing from the right). Everything right of i is currently the highest
///    possible arrangement for those digits, so if no such i exists, the whole array is the highest
///    permutation -- reverse it entirely to wrap around to the lowest.
/// 2. Otherwise, scan from the right again to find the smallest digit right of i that's still greater than
///    digits[i], swap them in (this is the smallest valid increase at position i).
/// 3. Reverse everything right of i, turning that suffix (which was non-increasing) into its lowest
///    arrangement (non-decreasing), giving the smallest possible permutation greater than the input.
///
/// Mutates `digits` in place (Java also returned the same array for convenience; here the mutable borrow
/// makes the in-place behaviour explicit).
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn next_permutation(digits: &mut [i32]) {
    let n: i64 = digits.len() as i64;
    let mut i: i64 = n - 2;
    while i >= 0 && digits[i as usize] >= digits[(i + 1) as usize] {
        i -= 1;
    }

    if i >= 0 {
        let mut j: i64 = n - 1;
        while digits[j as usize] <= digits[i as usize] {
            j -= 1;
        }
        digits.swap(i as usize, j as usize);
    }

    let mut lo: i64 = i + 1;
    let mut hi: i64 = n - 1;
    while lo < hi {
        digits.swap(lo as usize, hi as usize);
        lo += 1;
        hi -= 1;
    }
}

/// The smallest integer greater than n that uses exactly the same digits, or `None` if n is already the
/// largest arrangement (for example 321, or a single digit). Unlike the array version this does not wrap around:
/// the lowest arrangement can start with 0 and so isn't a sensible integer. Negative input returns `Err`.
/// (Python ints are unbounded; here a result that does not fit in an i64 returns `Err`, like Java's
/// ArithmeticException.)
///
/// Time Complexity: O(d), d = number of digits
/// Space Complexity: O(d)
pub fn next_permutation_of_integer(n: i64) -> Result<Option<i64>, String> {
    if n < 0 {
        return Err(String::from("n must be non-negative"));
    }
    let text: String = n.to_string();
    let mut digits: Vec<i32> = Vec::new();
    for b in text.bytes() {
        digits.push((b - b'0') as i32);
    }
    let mut i: i64 = (digits.len() as i64) - 2;
    while i >= 0 && digits[i as usize] >= digits[(i + 1) as usize] {
        i -= 1;
    }
    if i < 0 {
        return Ok(None);
    }
    next_permutation(&mut digits);
    let mut result: i64 = 0;
    for d in digits.iter() {
        let times_ten: i64 = match result.checked_mul(10) {
            Some(v) => v,
            None => return Err(String::from("long overflow")),
        };
        result = match times_ten.checked_add(*d as i64) {
            Some(v) => v,
            None => return Err(String::from("long overflow")),
        };
    }
    Ok(Some(result))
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

/// Oracle helper: collects every permutation of the characters that is a valid integer (no leading zero).
fn permute(chars: &mut Vec<char>, k: usize, out: &mut HashSet<i64>) {
    if k == chars.len() {
        if chars[0] != '0' || chars.len() == 1 {
            let s: String = chars.iter().collect();
            out.insert(s.parse::<i64>().unwrap());
        }
        return;
    }
    for i in k..chars.len() {
        chars.swap(k, i);
        permute(chars, k + 1, out);
        chars.swap(k, i);
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut inputs: Vec<Vec<i32>> = vec![
        vec![1, 2, 3],
        vec![1, 3, 2],
        vec![3, 2, 1],
        vec![1, 1, 5],
        vec![1],
        vec![2, 3, 1],
    ];
    let expected: Vec<Vec<i32>> = vec![
        vec![1, 3, 2],
        vec![2, 1, 3],
        vec![1, 2, 3],
        vec![1, 5, 1],
        vec![1],
        vec![3, 1, 2],
    ];
    for i in 0..inputs.len() {
        // The Rust function mutates the slice in place through the &mut borrow, so "in place" holds by construction.
        next_permutation(&mut inputs[i]);
        let mutated_in_place: bool = true;
        t.check(
            (i + 1) as u32,
            inputs[i] == expected[i] && mutated_in_place,
            &format!(
                "Expected: {:?}, Got: {:?} | In-place: {}",
                expected[i], inputs[i], mutated_in_place
            ),
        );
    }

    let mut number: u32 = inputs.len() as u32;
    let integer_inputs: Vec<i64> = vec![48975, 123, 132, 321, 7, 1000, 115, 120, 99];
    let integer_expected: Vec<Option<i64>> = vec![
        Some(49578),
        Some(132),
        Some(213),
        None,
        None,
        None,
        Some(151),
        Some(201),
        None,
    ];
    for i in 0..integer_inputs.len() {
        number += 1;
        let result: Option<i64> = next_permutation_of_integer(integer_inputs[i]).unwrap();
        t.check(
            number,
            result == integer_expected[i],
            &format!(
                "integer {} | Expected: {:?}, Got: {:?}",
                integer_inputs[i], integer_expected[i], result
            ),
        );
    }

    number += 1;
    let mut bad: Vec<i64> = Vec::new();
    for n in 0..2000i64 {
        let mut perms: HashSet<i64> = HashSet::new();
        let mut chars: Vec<char> = n.to_string().chars().collect();
        permute(&mut chars, 0, &mut perms);
        let mut oracle: Option<i64> = None;
        for m in perms.iter() {
            let m: i64 = *m;
            if m > n && (oracle.is_none() || m < oracle.unwrap()) {
                oracle = Some(m);
            }
        }
        let mismatch: bool = match next_permutation_of_integer(n) {
            Ok(v) => v != oracle,
            Err(_) => true,
        };
        if mismatch {
            bad.push(n);
        }
    }
    let shown: Vec<i64> = bad.iter().take(5).cloned().collect();
    t.check(
        number,
        bad.is_empty(),
        &format!("every integer 0..1999 matches a brute-force permutation oracle | Bad: {:?}", shown),
    );

    number += 1;
    let threw: bool = next_permutation_of_integer(-5).is_err();
    t.check(number, threw, "negative input raises an error (IllegalArgumentException in Java)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
