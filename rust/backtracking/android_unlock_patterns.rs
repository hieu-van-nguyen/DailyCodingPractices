// This problem was asked by Uber.
//
// One way to unlock an Android phone is through a pattern of swipes across
// a 1-9 keypad.
//
// For a pattern to be valid, it must satisfy the following:
//
// All of its keys must be distinct.
// It must not connect two keys by jumping over a third key, unless that key
// has already been used.
// For example, 4 - 2 - 1 - 7 is a valid pattern, whereas 2 - 1 - 7 is not.
//
// Find the total number of valid unlock patterns of length N, where
// 1 <= N <= 9

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

// The keypad is
//     1 2 3
//     4 5 6
//     7 8 9
// skip[a][b] is the key lying exactly between a and b, or 0 if there is none.
fn skip_table() -> [[usize; 10]; 10] {
    let mut skip: [[usize; 10]; 10] = [[0; 10]; 10];
    let triples: [[usize; 3]; 8] = [
        [1, 3, 2],
        [4, 6, 5],
        [7, 9, 8],
        [1, 7, 4],
        [2, 8, 5],
        [3, 9, 6],
        [1, 9, 5],
        [3, 7, 5],
    ];
    for tr in triples.iter() {
        skip[tr[0]][tr[1]] = tr[2];
        skip[tr[1]][tr[0]] = tr[2];
    }
    skip
}

/// Depth-first search over the keys. From the current key, move to any unused key; if the straight line to it
/// passes over another key (the skip table), that key must already have been used. The keypad's symmetry is
/// exploited: every corner (1, 3, 7, 9) has the same count, every edge key (2, 4, 6, 8) has the same count, so
/// only keys 1, 2 and 5 are searched and the results weighted by 4, 4 and 1.
///
/// Returns `Err` unless 1 <= n <= 9.
///
/// Time Complexity: O(9!) at worst, a few hundred thousand nodes
/// Space Complexity: O(n) recursion
pub fn count_patterns(n: usize) -> Result<i64, String> {
    if n < 1 || n > 9 {
        return Err("n must be between 1 and 9".to_string());
    }
    let skip = skip_table();
    Ok(4 * extend(&skip, 1, 1, 1u32 << 1, n)
        + 4 * extend(&skip, 2, 1, 1u32 << 2, n)
        + extend(&skip, 5, 1, 1u32 << 5, n))
}

fn extend(skip: &[[usize; 10]; 10], key: usize, length: usize, used: u32, n: usize) -> i64 {
    if length == n {
        return 1;
    }
    let mut total: i64 = 0;
    for next in 1..10usize {
        if ((used >> next) & 1) != 0 {
            continue;
        }
        let middle: usize = skip[key][next];
        if middle != 0 && ((used >> middle) & 1) == 0 {
            continue;
        }
        total += extend(skip, next, length + 1, used | (1u32 << next), n);
    }
    total
}

/// Independent oracle: the same count with no lookup table. A move from key a to key b passes over a third key
/// exactly when the keys' grid coordinates have even sums in both directions (and a != b), and the key jumped
/// over is the midpoint of the two.
pub fn count_patterns_by_geometry(n: usize) -> i64 {
    let mut total: i64 = 0;
    for start in 1..10usize {
        let mut path: [usize; 10] = [0; 10];
        path[0] = start;
        total += extend_by_geometry(&mut path, 1, n);
    }
    total
}

/// Key jumped over by a move from a to b, or 0 when the move jumps over nothing.
fn jumped_key(a: usize, b: usize) -> usize {
    let r1 = (a - 1) / 3;
    let c1 = (a - 1) % 3;
    let r2 = (b - 1) / 3;
    let c2 = (b - 1) % 3;
    if (r1 + r2) % 2 == 0 && (c1 + c2) % 2 == 0 {
        return (r1 + r2) / 2 * 3 + (c1 + c2) / 2 + 1;
    }
    0
}

fn contains(path: &[usize; 10], length: usize, key: usize) -> bool {
    for i in 0..length {
        if path[i] == key {
            return true;
        }
    }
    false
}

fn extend_by_geometry(path: &mut [usize; 10], length: usize, n: usize) -> i64 {
    if length == n {
        return 1;
    }
    let mut total: i64 = 0;
    for next in 1..10usize {
        if contains(path, length, next) {
            continue;
        }
        let middle: usize = jumped_key(path[length - 1], next);
        if middle != 0 && !contains(path, length, middle) {
            continue;
        }
        path[length] = next;
        total += extend_by_geometry(path, length + 1, n);
    }
    total
}

/// Checks a whole pattern move by move with the skip table: keys distinct, no unused key jumped over.
pub fn is_valid_pattern(path: &[usize]) -> bool {
    let skip = skip_table();
    let mut used: [bool; 10] = [false; 10];
    let mut previous: usize = 0;
    for &key in path.iter() {
        let middle: usize = skip[previous][key];
        if used[key] || (middle != 0 && !used[middle]) {
            return false;
        }
        used[key] = true;
        previous = key;
    }
    true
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

    let expected: [i64; 9] = [9, 56, 320, 1624, 7152, 26016, 72912, 140704, 140704];

    let mut test_number: u32 = 0;
    for n in 1..=9usize {
        test_number += 1;
        let count: i64 = expected[n - 1];
        let oracle: i64 = count_patterns_by_geometry(n);
        let result: i64 = count_patterns(n).unwrap_or(-1);
        t.check(
            test_number,
            result == count && count == oracle,
            &format!(
                "length {} | Expected: {}, Got: {}, geometry oracle: {}",
                n, count, result, oracle
            ),
        );
    }

    test_number += 1;
    let mut total: i64 = 0;
    for n in 1..=9usize {
        total += count_patterns(n).unwrap_or(0);
    }
    t.check(
        test_number,
        total == 389497,
        &format!("all lengths together | Expected: 389497, Got: {}", total),
    );

    test_number += 1;
    // The prompt's two examples, checked move by move with the table.
    t.check(
        test_number,
        is_valid_pattern(&[4, 2, 1, 7]) && !is_valid_pattern(&[2, 1, 7]),
        "the prompt's 4-2-1-7 is valid and 2-1-7 is not",
    );

    for bad in [0usize, 10usize].iter() {
        test_number += 1;
        let outcome = count_patterns(*bad);
        if outcome.is_ok() {
            t.check(
                test_number,
                false,
                &format!("n={} | Expected: error (IllegalArgumentException in Java)", bad),
            );
        } else {
            t.check(
                test_number,
                true,
                &format!("n={} raises an error (IllegalArgumentException in Java)", bad),
            );
        }
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
