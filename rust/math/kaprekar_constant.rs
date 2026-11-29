// This problem was asked by Salesforce.
//
// The number 6174 is known as Kaprekar's contant, after the mathematician who
// discovered an associated property: for all four-digit numbers with at least
// two distinct digits, repeatedly applying a simple procedure eventually
// results in this value. The procedure is as follows:
//
// - For a given input x, create two new numbers that consist of the digits in
//   x in ascending and descending order.
// - Subtract the smaller number from the larger number.
//
// For example, this algorithm terminates in three steps when starting from
// 1234:
//
// 4321 - 1234 = 3087
// 8730 - 0378 = 8352
// 8532 - 2358 = 6174
//
// Write a function that returns how many steps this will take for a given
// input N.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, HashSet};

pub const KAPREKAR_CONSTANT: i32 = 6174;

/// One round of the procedure on a four-digit number (leading zeros kept, e.g. 378 is 0378).
pub fn kaprekar_step(number: i32) -> i32 {
    let mut digits: Vec<char> = format!("{:04}", number).chars().collect();
    digits.sort();
    let ascending_text: String = digits.iter().collect();
    let descending_text: String = digits.iter().rev().collect();
    let ascending: i32 = ascending_text.parse().unwrap();
    let descending: i32 = descending_text.parse().unwrap();
    descending - ascending
}

/// The values visited from `number` until 6174 is reached, starting with `number` itself and
/// ending with 6174. For 1234 this is [1234, 3087, 8352, 6174]. The input is treated as a four-digit number
/// with leading zeros (so 1 means 0001).
///
/// Returns `Err` unless 0 <= number <= 9999, or if all four digits are the same
/// (including 0000): that collapses to 0000 and never reaches 6174.
pub fn kaprekar_sequence(number: i32) -> Result<Vec<i32>, String> {
    if number < 0 || number > 9999 {
        return Err("number must have at most four digits".to_string());
    }
    if distinct_digits(number) == 1 {
        return Err("number needs at least two distinct digits".to_string());
    }
    let mut sequence: Vec<i32> = Vec::new();
    sequence.push(number);
    loop {
        let last: i32 = sequence[sequence.len() - 1];
        if last == KAPREKAR_CONSTANT {
            break;
        }
        sequence.push(kaprekar_step(last));
    }
    Ok(sequence)
}

/// How many applications of the procedure it takes to reach 6174 from `number` (so 1234 takes 3, and
/// 6174 itself takes 0). The prompt's guarantee, that every such number gets there, is what makes the loop
/// finite; in fact it never needs more than 7 steps.
///
/// Time Complexity: O(1): at most 7 steps on four digits
/// Space Complexity: O(1)
pub fn kaprekar_steps(number: i32) -> Result<i32, String> {
    let sequence: Vec<i32> = kaprekar_sequence(number)?;
    Ok(sequence.len() as i32 - 1)
}

/// Independent oracle for one step: pull the digits out with division and rebuild both numbers by arithmetic.
pub fn kaprekar_step_by_arithmetic(number: i32) -> i32 {
    let mut remaining: i32 = number;
    let mut digits: Vec<i32> = vec![0; 4];
    for i in 0..4 {
        digits[i] = remaining % 10;
        remaining /= 10;
    }
    let mut low_first: Vec<i32> = digits.clone();
    low_first.sort();
    let mut ascending: i32 = 0;
    let mut descending: i32 = 0;
    let mut pow: i32 = 1;
    for i in 0..4 {
        ascending += low_first[i] * (1000 / pow);
        descending += low_first[i] * pow;
        pow *= 10;
    }
    descending - ascending
}

fn distinct_digits(number: i32) -> usize {
    let mut set: HashSet<char> = HashSet::new();
    for c in format!("{:04}", number).chars() {
        set.insert(c);
    }
    set.len()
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

fn head<T>(list: &[T], count: usize) -> &[T] {
    let end: usize = std::cmp::min(count, list.len());
    &list[..end]
}

fn main() {
    let mut t = Tester { failures: 0 };

    let result: Vec<i32> = kaprekar_sequence(1234).unwrap();
    t.check(
        1,
        result == vec![1234, 3087, 8352, 6174],
        &format!("prompt trace for 1234 | Got: {:?}", result),
    );
    let steps_1234: i32 = kaprekar_steps(1234).unwrap();
    t.check(
        2,
        steps_1234 == 3,
        &format!("the prompt: 1234 takes three steps | Got: {}", steps_1234),
    );

    t.check(3, kaprekar_steps(6174).unwrap() == 0, "the constant itself needs no steps");
    t.check(
        4,
        kaprekar_step(3087) == 8352 && kaprekar_step(8352) == 6174 && kaprekar_step(6174) == 6174,
        "single steps from the prompt, and 6174 is a fixed point",
    );

    let steps: i32 = kaprekar_steps(1).unwrap();
    let one: Vec<i32> = kaprekar_sequence(1).unwrap();
    t.check(
        5,
        one[0] == 1 && one[1] == 999 && steps == one.len() as i32 - 1,
        &format!("1 is read as 0001: 1000 - 0001 = 999 | Got: {:?}", head(&one, 3)),
    );

    let mut errors: Vec<i32> = Vec::new();
    for number in [0, 1111, 2222, 9999, -5, 10000] {
        if kaprekar_steps(number).is_ok() {
            errors.push(number);
        }
    }
    t.check(
        6,
        errors.is_empty(),
        &format!(
            "repdigits (never reach 6174) and out-of-range numbers raise an error | Accepted: {:?}",
            errors
        ),
    );

    let mut valid: Vec<i32> = Vec::new();
    for n in 0..10000 {
        if distinct_digits(n) > 1 {
            valid.push(n);
        }
    }
    let mut counts: BTreeMap<i32, i32> = BTreeMap::new();
    let mut longest: i32 = 0;
    for &n in valid.iter() {
        let s: i32 = kaprekar_steps(n).unwrap();
        counts.insert(n, s);
        longest = std::cmp::max(longest, s);
    }
    t.check(
        7,
        valid.len() == 9990 && longest == 7,
        &format!(
            "all 9990 numbers with two or more distinct digits reach 6174, in at most 7 steps | Longest: {}",
            longest
        ),
    );

    let mut bad: Vec<i32> = Vec::new();
    for n in 0..10000 {
        if kaprekar_step(n) != kaprekar_step_by_arithmetic(n) {
            bad.push(n);
        }
    }
    t.check(
        8,
        bad.is_empty(),
        &format!(
            "one step equals the arithmetic oracle for every number 0..9999 | Bad: {:?}",
            head(&bad, 3)
        ),
    );

    bad = Vec::new();
    for &n in valid.iter() {
        let sequence: Vec<i32> = kaprekar_sequence(n).unwrap();
        let mut occurrences: i32 = 0;
        for &value in sequence.iter() {
            if value == KAPREKAR_CONSTANT {
                occurrences += 1;
            }
        }
        if sequence[sequence.len() - 1] != KAPREKAR_CONSTANT || occurrences != 1 {
            bad.push(n);
        }
    }
    t.check(
        9,
        bad.is_empty(),
        &format!(
            "every trace ends at 6174, reached for the first time at its end | Bad: {:?}",
            head(&bad, 3)
        ),
    );

    let mut histogram: BTreeMap<i32, i32> = BTreeMap::new();
    for (_, &s) in counts.iter() {
        *histogram.entry(s).or_insert(0) += 1;
    }
    let mut total: i32 = 0;
    for (_, &c) in histogram.iter() {
        total += c;
    }
    let zero_count: i32 = *histogram.get(&0).unwrap_or(&0);
    let seven_count: i32 = *histogram.get(&7).unwrap_or(&0);
    t.check(
        10,
        total == 9990 && zero_count == 1 && seven_count > 0,
        &format!("step-count histogram over all valid inputs: {:?}", histogram),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
