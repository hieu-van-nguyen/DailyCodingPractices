// Good morning! Here's your coding interview problem for today.
//
// Given a list, sort it using this method: reverse(lst, i, j), which
// reverses lst from i to j

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

/// The one allowed primitive: reverses lst[i..=j] (inclusive) in place.
pub fn reverse(lst: &mut [i32], i: usize, j: usize) {
    let mut a = i;
    let mut b = j;
    while a < b {
        lst.swap(a, b);
        a += 1;
        b -= 1;
    }
}

/// Sorts using the default `reverse` primitive; see `sort_with_reverse_fn`.
pub fn sort_with_reverse(lst: &mut [i32]) {
    let mut default_reverser = |l: &mut [i32], i: usize, j: usize| {
        reverse(l, i, j);
    };
    sort_with_reverse_fn(lst, &mut default_reverser);
}

/// Selection sort driven only by reversals (pancake sorting). For each position `end` from the back of the
/// array down to 1: find the index of the largest element in lst[0..=end], reverse lst[0..=index] to bring it to the
/// front, then reverse lst[0..=end] to drop it into its final place at `end`. All mutation goes through
/// `reverse_fn`, so a caller can count or inspect the operations. If the maximum is already in place no
/// reversals are made for that position.
///
/// Mutates `lst` in place. Uses at most 2(n - 1) reversals.
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(1)
pub fn sort_with_reverse_fn(lst: &mut [i32], reverse_fn: &mut dyn FnMut(&mut [i32], usize, usize)) {
    let n = lst.len();
    for end in (1..n).rev() {
        let mut max_index: usize = 0;
        for k in 1..=end {
            if lst[k] > lst[max_index] {
                max_index = k;
            }
        }
        if max_index == end {
            continue;
        }
        if max_index != 0 {
            reverse_fn(&mut *lst, 0, max_index);
        }
        reverse_fn(&mut *lst, 0, end);
    }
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

    let test_cases: Vec<Vec<i32>> = vec![
        vec![3, 1, 2],
        vec![5, 4, 3, 2, 1],
        vec![1, 2, 3, 4, 5],
        vec![],
        vec![7],
        vec![2, 2, 1, 1],
        vec![9, -3, 5, 0, -3, 12],
        vec![4, 3, 5, 1, 2],
    ];

    let mut number: u32 = 0;
    for case in test_cases.iter() {
        number += 1;
        let original: Vec<i32> = case.clone();
        let mut sorted_copy: Vec<i32> = case.clone();
        sorted_copy.sort();
        let mut lst: Vec<i32> = case.clone();
        sort_with_reverse(&mut lst);
        let ok = lst == sorted_copy;
        t.check(
            number,
            ok,
            &format!("{:?} | Expected: {:?}, Got: {:?}", original, sorted_copy, lst),
        );
    }

    // Every mutation must route through reverse(): a spy that records the
    // calls and applies them to a shadow array must reproduce the result.
    number += 1;
    let mut calls: Vec<(usize, usize)> = Vec::new();
    let mut data: Vec<i32> = vec![4, 3, 5, 1, 2];
    {
        let mut spy = |l: &mut [i32], i: usize, j: usize| {
            calls.push((i, j));
            reverse(l, i, j);
        };
        sort_with_reverse_fn(&mut data, &mut spy);
    }
    let mut replay: Vec<i32> = vec![4, 3, 5, 1, 2];
    for call in calls.iter() {
        reverse(&mut replay, call.0, call.1);
    }
    let limit = 2 * (data.len() - 1);
    let ok = replay == data && data == vec![1, 2, 3, 4, 5] && calls.len() > 0 && calls.len() <= limit;
    t.check(
        number,
        ok,
        &format!(
            "replaying only the recorded reverse() calls reproduces the sort ({} calls, limit 2(n-1)={})",
            calls.len(),
            limit
        ),
    );

    number += 1;
    calls.clear();
    let mut sorted_input: Vec<i32> = vec![1, 2, 3];
    {
        let mut spy = |l: &mut [i32], i: usize, j: usize| {
            calls.push((i, j));
            reverse(l, i, j);
        };
        sort_with_reverse_fn(&mut sorted_input, &mut spy);
    }
    t.check(
        number,
        calls.is_empty(),
        &format!("already-sorted input makes no reversals | Got: {} calls", calls.len()),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
