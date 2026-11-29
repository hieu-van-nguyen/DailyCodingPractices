// This problem was asked by Amazon.
//
// Consider the following scenario: there are N mice and N holes placed at
// integer points along a line. Given this, find a method that maps mice to
// holes such that the largest number of steps any mouse takes is minimized.
//
// Each move consists of moving one mouse one unit to the left or right, and
// only one mouse can fit inside each hole.
//
// For example, suppose the mice are positioned at [1, 4, 9, 15], and the
// holes are located at [10, -5, 0, 16]. In this case, the best pairing would
// require us to send the mouse at 1 to the hole at -5, so our function should
// return 6

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp;

/// Sort both arrays and pair them in order: the k-th mouse from the left goes to the k-th hole from the left.
/// Crossing pairs never help: if mouse a < b were sent to holes y > x (crossed), swapping to a->x and
/// b->y can only reduce the larger of the two distances (exchange argument), so some optimal solution has no
/// crossings, which is exactly the sorted pairing. The answer is the largest distance in that pairing.
///
/// The slices must have equal lengths (`Err` otherwise). With no mice the answer is 0. The inputs are not
/// modified. Distances are returned as `i64` so extreme i32 positions cannot overflow.
///
/// Time Complexity: O(N log N)
/// Space Complexity: O(N) for the sorted copies
pub fn min_largest_move(mice: &[i32], holes: &[i32]) -> Result<i64, String> {
    let (sorted_mice, sorted_holes) = sorted_pairs(mice, holes)?;
    let mut largest: i64 = 0;
    for i in 0..mice.len() {
        let d: i64 = ((sorted_mice[i] as i64) - (sorted_holes[i] as i64)).abs();
        largest = cmp::max(largest, d);
    }
    Ok(largest)
}

fn sorted_pairs(mice: &[i32], holes: &[i32]) -> Result<(Vec<i32>, Vec<i32>), String> {
    if mice.len() != holes.len() {
        return Err(String::from("there must be as many holes as mice"));
    }
    let mut sorted_mice: Vec<i32> = mice.to_vec();
    let mut sorted_holes: Vec<i32> = holes.to_vec();
    sorted_mice.sort();
    sorted_holes.sort();
    Ok((sorted_mice, sorted_holes))
}

/// The optimal pairing itself: a list of `{mouse position, hole position}` pairs, ordered left to right.
pub fn assign_holes(mice: &[i32], holes: &[i32]) -> Result<Vec<Vec<i32>>, String> {
    let (sorted_mice, sorted_holes) = sorted_pairs(mice, holes)?;
    let mut pairs: Vec<Vec<i32>> = Vec::new();
    for i in 0..mice.len() {
        pairs.push(vec![sorted_mice[i], sorted_holes[i]]);
    }
    Ok(pairs)
}

/// Independent oracle: try every one-to-one assignment of mice to holes.
pub fn min_largest_move_by_permutations(mice: &[i32], holes: &[i32]) -> Result<i64, String> {
    if mice.len() != holes.len() {
        return Err(String::from("there must be as many holes as mice"));
    }
    if mice.is_empty() {
        return Ok(0);
    }
    let mut taken: Vec<bool> = vec![false; holes.len()];
    Ok(try_assignments(mice, holes, &mut taken, 0, 0))
}

fn try_assignments(mice: &[i32], holes: &[i32], taken: &mut Vec<bool>, mouse: usize, largest_so_far: i64) -> i64 {
    if mouse == mice.len() {
        return largest_so_far;
    }
    let mut best: i64 = i64::MAX;
    for h in 0..holes.len() {
        if taken[h] {
            continue;
        }
        taken[h] = true;
        let distance: i64 = ((mice[mouse] as i64) - (holes[h] as i64)).abs();
        let sub: i64 = try_assignments(mice, holes, taken, mouse + 1, cmp::max(largest_so_far, distance));
        best = cmp::min(best, sub);
        taken[h] = false;
    }
    best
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

/// Re-implementation of java.util.Random's 48-bit LCG so the Java seeds give the same streams.
struct JavaRandom {
    seed: u64,
}

impl JavaRandom {
    fn new(seed: u64) -> JavaRandom {
        JavaRandom { seed: (seed ^ 0x5DEECE66D_u64) & ((1u64 << 48) - 1) }
    }

    fn next(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D_u64).wrapping_add(0xB_u64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        let m: i32 = bound - 1;
        let mut u: i32 = self.next(31);
        if (bound & m) == 0 {
            return (((bound as i64) * (u as i64)) >> 31) as i32;
        }
        let mut r: i32 = u % bound;
        while u.wrapping_sub(r).wrapping_add(m) < 0 {
            u = self.next(31);
            r = u % bound;
        }
        r
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let result: i64 = min_largest_move(&[1, 4, 9, 15], &[10, -5, 0, 16]).unwrap();
    t.check(
        1,
        result == 6,
        &format!("prompt example: the mouse at 1 goes to the hole at -5 | Expected: 6, Got: {}", result),
    );

    let pairs: Vec<Vec<i32>> = assign_holes(&[1, 4, 9, 15], &[10, -5, 0, 16]).unwrap();
    let expected_pairs: Vec<Vec<i32>> = vec![vec![1, -5], vec![4, 0], vec![9, 10], vec![15, 16]];
    t.check(
        2,
        pairs == expected_pairs,
        &format!("the pairing is sorted against sorted | Got: {:?}", pairs),
    );

    let layouts: Vec<(Vec<i32>, Vec<i32>)> = vec![
        (vec![], vec![]),
        (vec![5], vec![5]),
        (vec![5], vec![-3]),
        (vec![1, 2], vec![2, 1]),
        (vec![0, 10], vec![4, 6]),
        (vec![-3, -1, 7], vec![8, -2, 0]),
        (vec![3, 3, 3], vec![1, 5, 3]),
    ];
    let expected: Vec<i64> = vec![0, 0, 8, 0, 4, 1, 2];
    let mut test_number: u32 = 2;
    for i in 0..layouts.len() {
        test_number += 1;
        let mice: &Vec<i32> = &layouts[i].0;
        let holes: &Vec<i32> = &layouts[i].1;
        let got: i64 = min_largest_move(mice, holes).unwrap();
        let oracle: i64 = min_largest_move_by_permutations(mice, holes).unwrap();
        t.check(
            test_number,
            got == expected[i] && expected[i] == oracle,
            &format!(
                "mice={:?}, holes={:?} | Expected: {}, Got: {}, all assignments: {}",
                mice, holes, expected[i], got, oracle
            ),
        );
    }

    test_number += 1;
    match min_largest_move(&[1, 2], &[1]) {
        Ok(_) => t.check(test_number, false, "different counts | Expected: Err"),
        Err(_) => t.check(test_number, true, "different numbers of mice and holes raise an error"),
    }

    test_number += 1;
    let mice: Vec<i32> = vec![9, 1, 15, 4];
    let holes: Vec<i32> = vec![10, -5, 0, 16];
    let _ = min_largest_move(&mice, &holes);
    t.check(
        test_number,
        mice == vec![9, 1, 15, 4] && holes == vec![10, -5, 0, 16],
        "the inputs are not reordered",
    );

    test_number += 1;
    let mut rng = JavaRandom::new(135);
    let mut bad: Vec<String> = Vec::new();
    for round in 0..1500 {
        let n: usize = rng.next_int(8) as usize;
        let mut random_mice: Vec<i32> = vec![0; n];
        let mut random_holes: Vec<i32> = vec![0; n];
        for i in 0..n {
            random_mice[i] = rng.next_int(41) - 20;
        }
        for i in 0..n {
            random_holes[i] = rng.next_int(41) - 20;
        }
        let fast: i64 = min_largest_move(&random_mice, &random_holes).unwrap();
        let slow: i64 = min_largest_move_by_permutations(&random_mice, &random_holes).unwrap();
        if fast != slow {
            bad.push(format!("{:?} / {:?}", random_mice, random_holes));
        }
    }
    let shown: Vec<String> = bad.iter().take(1).cloned().collect();
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "1500 seeded random layouts of up to 7 mice match trying every assignment | Bad: {:?}",
            shown
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
