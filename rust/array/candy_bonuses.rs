// This problem was asked by Atlassian.
//
// MegaCorp wants to give bonuses to its employees based on how many lines of
// codes they have written. They would like to give the smallest positive
// amount to each worker consistent with the constraint that if a developer
// has written more lines of code than their neighbor, they should receive
// more money.
//
// Given an array representing a line of seats of employees at MegaCorp,
// determine how much each one should get paid.
//
// For example, given [10, 40, 200, 1000, 60, 30], you should return
// [1, 2, 3, 4, 2, 1].

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::max;

/// Returns the smallest positive pay for each worker such that anyone who wrote more lines than a neighbour
/// is paid more than that neighbour.
///
/// Two sweeps, one for each neighbour. Start everyone at 1 (the smallest positive amount). Left to
/// right: whoever wrote more than the person on their left gets one more than that person. Right to left:
/// whoever wrote more than the person on their right must also get more than that person, so take the
/// larger of the current amount and one more than the right neighbour's. Each sweep only raises amounts,
/// and only when a constraint demands it, so the result is the pointwise minimum satisfying everything.
/// Equal neighbours impose no constraint.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn bonuses(lines_of_code: &[i32]) -> Vec<i32> {
    let n = lines_of_code.len();
    let mut pay: Vec<i32> = vec![1; n];
    for i in 1..n {
        if lines_of_code[i] > lines_of_code[i - 1] {
            pay[i] = pay[i - 1] + 1;
        }
    }
    let mut i = n as i64 - 2;
    while i >= 0 {
        let k = i as usize;
        if lines_of_code[k] > lines_of_code[k + 1] {
            pay[k] = max(pay[k], pay[k + 1] + 1);
        }
        i -= 1;
    }
    pay
}

/// Independent oracle: start at 1 and keep fixing violated neighbour constraints until none remain.
pub fn bonuses_by_relaxation(lines_of_code: &[i32]) -> Vec<i32> {
    let n = lines_of_code.len();
    let mut pay: Vec<i32> = vec![1; n];
    let mut changed = true;
    while changed {
        changed = false;
        for i in 0..n {
            let neighbours: [i64; 2] = [i as i64 - 1, i as i64 + 1];
            for &j in neighbours.iter() {
                if j >= 0 && (j as usize) < n {
                    let ju = j as usize;
                    if lines_of_code[i] > lines_of_code[ju] && pay[i] <= pay[ju] {
                        pay[i] = pay[ju] + 1;
                        changed = true;
                    }
                }
            }
        }
    }
    pay
}

// --- Test Suite ---

struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        ((self.next_u64() >> 11) % (bound as u64)) as usize
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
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

    let test_cases: Vec<(Vec<i32>, Vec<i32>)> = vec![
        (vec![10, 40, 200, 1000, 60, 30], vec![1, 2, 3, 4, 2, 1]),
        (vec![], vec![]),
        (vec![5], vec![1]),
        (vec![1, 2, 3, 4], vec![1, 2, 3, 4]),
        (vec![4, 3, 2, 1], vec![4, 3, 2, 1]),
        (vec![5, 5, 5], vec![1, 1, 1]), // equal neighbours: no constraint
        (vec![1, 3, 2, 2, 1], vec![1, 2, 1, 2, 1]),
        (vec![1, 2, 2], vec![1, 2, 1]),
        (vec![3, 1, 2, 1, 3], vec![2, 1, 2, 1, 2]),
        (vec![1, 3, 4, 5, 2], vec![1, 2, 3, 4, 1]),
    ];

    let mut test_number: u32 = 0;
    for test_case in test_cases.iter() {
        test_number += 1;
        let result = bonuses(&test_case.0);
        t.check(
            test_number,
            result == test_case.1,
            &format!("lines={:?} | Expected: {:?}, Got: {:?}", test_case.0, test_case.1, result),
        );
    }

    test_number += 1;
    let mut rng = Rng::new(93);
    let mut bad: u32 = 0;
    let mut first_bad = String::new();
    for _round in 0..500 {
        let len = rng.next_int(13);
        let mut lines: Vec<i32> = vec![0; len];
        for i in 0..len {
            lines[i] = rng.next_int(7) as i32;
        }
        let result = bonuses(&lines);
        let mut valid = true;
        for &p in result.iter() {
            if p < 1 {
                valid = false;
            }
        }
        for i in 0..len {
            if i + 1 < len {
                if lines[i] > lines[i + 1] {
                    valid = valid && result[i] > result[i + 1];
                } else if lines[i] < lines[i + 1] {
                    valid = valid && result[i] < result[i + 1];
                }
            }
        }
        if result != bonuses_by_relaxation(&lines) || !valid {
            if bad == 0 {
                first_bad = format!("{:?}", lines);
            }
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!(
            "500 seeded random lines: every constraint holds and the amounts equal the relaxation oracle's minimum | Bad: {}",
            if bad == 0 { String::from("[]") } else { first_bad.clone() }
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
