// This problem was asked by Goldman Sachs.
//
// You are given N identical eggs and access to a building with k floors.
// Your task is to find the lowest floor that will cause an egg to break, if
// dropped from that floor. Once an egg breaks, it cannot be dropped again.
// If an egg breaks when dropped from the xth floor, you can assume it will
// also break when dropped from any floor greater than x.
//
// Write an algorithm that finds the minimum number of trial drops it will
// take, in the worst case, to identify this floor.
//
// For example, if N = 1 and k = 5, we will need to try dropping the egg at
// every floor, beginning with the first, until we reach the fifth floor, so
// our solution will be 5.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp;

/// Turn the question around: with m drops and e eggs, how many floors can be resolved? Let f(m, e) be that
/// number. Drop an egg from some floor: if it breaks, the floors below are still to be settled with m - 1
/// drops and e - 1 eggs; if it survives, the floors above with m - 1 drops and e eggs; and the floor dropped
/// from is settled by this very drop:
///
/// f(m, e) = f(m - 1, e - 1) + f(m - 1, e) + 1
///
/// The answer is the smallest m with f(m, eggs) >= floors. The count grows quickly, so m stays small: at most
/// `floors`, and about log2(floors) for plenty of eggs. Only one row of f is kept, updated for
/// increasing m. (Having more eggs than floors never helps, so the row length is capped at `floors`;
/// this only avoids allocating a huge array for absurd egg counts.)
///
/// Returns 0 for 0 floors. Returns Err if eggs < 1 or floors < 0.
///
/// Time Complexity: O(eggs * m) where m is the answer (m <= floors)
/// Space Complexity: O(eggs)
pub fn min_trials(eggs: i32, floors: i32) -> Result<i32, String> {
    if eggs < 1 || floors < 0 {
        return Err(String::from("need at least one egg and a non-negative number of floors"));
    }

    let usable: usize = cmp::max(1, cmp::min(eggs, floors)) as usize;
    // covered[e] = floors resolvable with the current m drops and e eggs
    let mut covered: Vec<i64> = vec![0; usable + 1];
    let mut drops: i32 = 0;
    while covered[usable] < floors as i64 {
        drops += 1;
        let mut e: usize = usable;
        while e > 0 {
            covered[e] = covered[e - 1] + covered[e] + 1;
            e -= 1;
        }
    }
    Ok(drops)
}

/// Independent oracle: the textbook O(eggs * floors^2) DP, choosing the floor to drop from and taking the
/// worse of (egg breaks, egg survives).
pub fn min_trials_classic(eggs: usize, floors: usize) -> i32 {
    if eggs < 1 {
        return 0;
    }
    let mut table: Vec<Vec<i32>> = vec![vec![0; floors + 1]; eggs + 1];
    for f in 1..=floors {
        table[1][f] = f as i32;
    }
    for e in 2..=eggs {
        for f in 1..=floors {
            let mut best: i32 = i32::MAX;
            for x in 1..=f {
                best = cmp::min(best, cmp::max(table[e - 1][x - 1], table[e][f - x]));
            }
            table[e][f] = 1 + best;
        }
    }
    table[eggs][floors]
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

    let cases: Vec<(i32, i32, i32)> = vec![
        (1, 5, 5),       // prompt example: linear search
        (1, 1, 1),
        (1, 100, 100),
        (2, 36, 8),      // 1 + 2 + ... + 8 = 36
        (2, 100, 14),    // the well-known answer
        (3, 14, 4),
        (2, 1, 1),
        (5, 0, 0),
        (10, 100, 7),    // enough eggs for plain binary search: ceil(log2(101)) = 7
        (100, 1000, 10), // still binary search: ceil(log2(1001)) = 10
    ];

    let mut number: u32 = 0;
    for c in cases.iter() {
        number += 1;
        let result: i32 = min_trials(c.0, c.1).unwrap_or(-1);
        t.check(
            number,
            result == c.2,
            &format!("eggs={}, floors={} | Expected: {}, Got: {}", c.0, c.1, c.2, result),
        );
    }

    number += 1;
    let mut bad = String::new();
    for e in 1..=5usize {
        for f in 0..=30usize {
            let fast: i32 = min_trials(e as i32, f as i32).unwrap_or(-1);
            if fast != min_trials_classic(e, f) {
                bad.push_str(&format!("({}, {}) ", e, f));
            }
        }
    }
    t.check(
        number,
        bad.is_empty(),
        &format!("eggs 1..5, floors 0..30 match the O(N k^2) textbook DP | Bad: {}", bad),
    );

    number += 1;
    let result: i64 = min_trials(2, 1_000_000_000).unwrap_or(-1) as i64;
    let ok: bool = result * (result + 1) / 2 >= 1_000_000_000i64 && 1_000_000_000i64 > (result - 1) * result / 2;
    t.check(
        number,
        ok,
        &format!("two eggs, a billion floors: smallest m with m(m+1)/2 >= k | Got: {}", result),
    );

    let invalid: Vec<(i32, i32)> = vec![(0, 5), (2, -1)];
    for c in invalid.iter() {
        number += 1;
        match min_trials(c.0, c.1) {
            Ok(_) => {
                t.check(
                    number,
                    false,
                    &format!("eggs={}, floors={} | Expected: error", c.0, c.1),
                );
            }
            Err(_) => {
                t.check(
                    number,
                    true,
                    &format!("eggs={}, floors={} raises an error", c.0, c.1),
                );
            }
        }
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
