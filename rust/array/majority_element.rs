// This problem was asked by MongoDB.
//
// Given a list of elements, find the majority element, which appears more
// than half the time (> floor(len(lst) / 2.0)).
//
// You can assume that such element exists.
//
// For example, given [1, 2, 1, 1, 3, 4, 0], return 1.
//
// Erratum: the prompt's own example has no majority element under its own
// definition -- 1 appears 3 times in 7 elements, and 3 is not > floor(7 /
// 2) = 3. It is the most frequent element (a plurality), which is why the
// expected answer is 1. Two functions are provided: `most_frequent`
// reproduces the prompt's example (and equals the majority element
// whenever one exists), and `majority_element` is the O(1)-space
// Boyer-Moore solution for inputs that really do have a majority.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::fmt::Debug;
use std::hash::Hash;

/// The element with the highest count. When a true majority exists this is that element; on the prompt's
/// example (no strict majority) it still returns the intended answer, 1. Ties go to the element that appears
/// first in the list. Returns `None` for an empty list.
///
/// Time Complexity: O(n)
/// Space Complexity: O(k), where k is the number of distinct elements
pub fn most_frequent<T: Clone + Eq + Hash>(lst: &[T]) -> Option<T> {
    if lst.is_empty() {
        return None;
    }
    let mut counts: HashMap<T, usize> = HashMap::new();
    let mut top: usize = 0;
    for item in lst {
        let entry: &mut usize = counts.entry(item.clone()).or_insert(0);
        *entry += 1;
        if *entry > top {
            top = *entry;
        }
    }
    for item in lst {
        let c: usize = *counts.get(item).unwrap();
        if c == top {
            return Some(item.clone());
        }
    }
    None // unreachable: some element always has the top count
}

/// Boyer-Moore voting. Keep a candidate and a counter: a matching element increments the counter, a different
/// one decrements it, and when the counter hits zero the next element becomes the candidate. Every decrement
/// cancels one occurrence of the candidate against one occurrence of something else; since a strict majority
/// outnumbers all other elements combined, it is the one left standing.
///
/// Only valid when a strict majority really exists, as the prompt promises; no verification pass is made,
/// so on input without one the result is just whatever candidate survives. (That is exactly why it cannot be
/// used on the prompt's example -- see the erratum above.) Returns `None` for an empty list.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn majority_element<T: Clone + Eq>(lst: &[T]) -> Option<T> {
    let mut candidate: Option<T> = None;
    let mut count: i32 = 0;
    for item in lst {
        if count == 0 {
            candidate = Some(item.clone());
        }
        let same: bool = match candidate.as_ref() {
            Some(c) => c == item,
            None => false,
        };
        if same {
            count += 1;
        } else {
            count -= 1;
        }
    }
    candidate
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

fn check_majority<T: Clone + Eq + Hash + Debug>(t: &mut Tester, number: u32, lst: Vec<T>, expected: T) {
    let snapshot: Vec<T> = lst.clone();
    let boyer_moore: Option<T> = majority_element(&lst);
    let frequent: Option<T> = most_frequent(&lst);
    let ok: bool = boyer_moore == Some(expected.clone()) && frequent == Some(expected.clone()) && lst == snapshot;
    t.check(
        number,
        ok,
        &format!(
            "lst={:?} | Expected: {:?}, Boyer-Moore: {:?}, mostFrequent: {:?}",
            lst, expected, boyer_moore, frequent
        ),
    );
}

fn main() {
    let mut t = Tester { failures: 0 };
    let prompt_example: Vec<i32> = vec![1, 2, 1, 1, 3, 4, 0];
    let result: Option<i32> = most_frequent(&prompt_example);
    t.check(
        1,
        result == Some(1),
        &format!("mostFrequent on the prompt's example | Expected: 1, Got: {:?}", result),
    );

    // Inputs that genuinely have a strict majority: both functions must agree.
    let mut test_number: u32 = 1;
    test_number += 1;
    check_majority(&mut t, test_number, vec![5], 5);
    test_number += 1;
    check_majority(&mut t, test_number, vec![2, 2], 2);
    test_number += 1;
    check_majority(&mut t, test_number, vec![3, 3, 4], 3);
    test_number += 1;
    check_majority(&mut t, test_number, vec![4, 3, 3], 3); // majority at the end
    test_number += 1;
    check_majority(&mut t, test_number, vec![1, 2, 2, 1, 1], 1); // candidate flips before settling
    test_number += 1;
    check_majority(&mut t, test_number, vec!["a", "b", "a", "c", "a"], "a"); // non-numeric elements
    test_number += 1;
    check_majority(&mut t, test_number, vec![7, 7, 7, 7], 7);
    test_number += 1;
    check_majority(&mut t, test_number, vec![1, 2, 3, 3, 3, 3, 2, 1, 3], 3);
    test_number += 1;
    check_majority(&mut t, test_number, vec![0, 0, 1, 1, 0], 0); // zero as the majority

    test_number += 1;
    let empty: Vec<i32> = Vec::new();
    t.check(test_number, most_frequent(&empty).is_none(), "mostFrequent on an empty list | Expected: None");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
