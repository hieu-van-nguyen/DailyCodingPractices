// This problem was asked by Google.
//
// The power set of a set is the set of all its subsets. Write a function
// that, given a set, generates its power set.
//
// For example, given the set {1, 2, 3}, it should return
// {{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}}.
//
// You may also use a list or array to represent a set.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;

/// Iterative doubling: starting from just the empty subset, each new element doubles the collection of
/// subsets built so far by adding a copy of every existing subset with that element appended. The input
/// is read in iteration order and is not modified; each subset keeps that order.
///
/// Time Complexity: O(n * 2^n) (2^n subsets, each up to size n)
/// Space Complexity: O(n * 2^n) for the output
pub fn power_set<T: Clone>(elements: &[T]) -> Vec<Vec<T>> {
    let mut subsets: Vec<Vec<T>> = Vec::new();
    subsets.push(Vec::new());
    for elem in elements.iter() {
        let size = subsets.len();
        for i in 0..size {
            let mut extended: Vec<T> = subsets[i].clone();
            extended.push(elem.clone());
            subsets.push(extended);
        }
    }
    subsets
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

fn set_of(items: &[i32]) -> BTreeSet<i32> {
    let mut s: BTreeSet<i32> = BTreeSet::new();
    for &x in items.iter() {
        s.insert(x);
    }
    s
}

fn set_of_sets(items: &Vec<Vec<i32>>) -> BTreeSet<BTreeSet<i32>> {
    let mut s: BTreeSet<BTreeSet<i32>> = BTreeSet::new();
    for item in items.iter() {
        s.insert(set_of(item));
    }
    s
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i32>> = vec![vec![1, 2, 3], vec![], vec![1]];
    let expected_raw: Vec<Vec<Vec<i32>>> = vec![
        vec![
            vec![],
            vec![1],
            vec![2],
            vec![3],
            vec![1, 2],
            vec![1, 3],
            vec![2, 3],
            vec![1, 2, 3],
        ],
        vec![vec![]],
        vec![vec![], vec![1]],
    ];
    let mut expected: Vec<BTreeSet<BTreeSet<i32>>> = Vec::new();
    for raw in expected_raw.iter() {
        expected.push(set_of_sets(raw));
    }

    for i in 0..inputs.len() {
        let elements: &Vec<i32> = &inputs[i];
        let result: Vec<Vec<i32>> = power_set(elements);
        let mut got: BTreeSet<BTreeSet<i32>> = BTreeSet::new();
        for subset in result.iter() {
            got.insert(set_of(subset));
        }
        let expected_count: usize = 1usize << elements.len();
        let count_ok = result.len() == expected_count;
        t.check(
            (i + 1) as u32,
            got == expected[i] && count_ok,
            &format!(
                "Input: {:?} | Expected {} subsets, Got {}",
                elements,
                expected_count,
                result.len()
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
