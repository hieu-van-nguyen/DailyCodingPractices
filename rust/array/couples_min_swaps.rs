// This problem was asked by Spotify.
//
// There are N couples sitting in a row of length 2 * N. They are currently
// ordered randomly, but would like to rearrange themselves so that each
// couple's partners can sit side by side.
//
// What is the minimum number of swaps necessary for this to happen?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;
use std::collections::VecDeque;

/// Returns the minimum number of swaps (of any two people) needed so every couple sits side by side.
///
/// People are numbered 0..2N-1 and couple k is (2k, 2k + 1), so a person's partner is `person ^ 1`.
/// Sweep the seat pairs from the left: if the person next to row[i] is not the partner, swap the partner
/// into seat i + 1. This greedy is optimal because every seat pair belongs to exactly one cycle of "who is
/// waiting for whom"; a cycle of c couples needs c - 1 swaps whichever order they are resolved in, and
/// fixing a pair can never lengthen another cycle. Equivalently the answer is N minus the number of such
/// cycles.
///
/// Seats (2i, 2i + 1) are the places a couple can occupy. The row must be a permutation of 0..2N-1
/// (Err otherwise). The input is not modified.
///
/// Time Complexity: O(N)
/// Space Complexity: O(N)
pub fn min_swaps_for_couples(row: &[i32]) -> Result<i32, String> {
    let n = row.len();
    if n % 2 != 0 || !is_permutation(row) {
        return Err(String::from("row must be a permutation of 0..2N-1"));
    }

    let mut seats: Vec<i32> = row.to_vec();
    let mut position_of: Vec<usize> = vec![0; n];
    for seat in 0..n {
        position_of[seats[seat] as usize] = seat;
    }
    let mut swaps: i32 = 0;
    let mut i: usize = 0;
    while i < n {
        let partner: i32 = seats[i] ^ 1;
        if seats[i + 1] != partner {
            let j: usize = position_of[partner as usize];
            let displaced: i32 = seats[i + 1];
            seats[i + 1] = partner;
            seats[j] = displaced;
            position_of[partner as usize] = i + 1;
            position_of[displaced as usize] = j;
            swaps += 1;
        }
        i += 2;
    }
    Ok(swaps)
}

fn is_permutation(row: &[i32]) -> bool {
    let n = row.len();
    let mut seen: Vec<bool> = vec![false; n];
    for &person in row {
        if person < 0 || (person as usize) >= n || seen[person as usize] {
            return false;
        }
        seen[person as usize] = true;
    }
    true
}

/// Independent oracle: breadth-first search over every arrangement reachable by swapping any two seats.
/// Returns -1 if no arrangement is solved (cannot happen for a valid row).
pub fn min_swaps_brute_force(row: &[i32]) -> i32 {
    let start: Vec<i32> = row.to_vec();
    let mut seen: HashSet<Vec<i32>> = HashSet::new();
    seen.insert(start.clone());
    let mut queue: VecDeque<(Vec<i32>, i32)> = VecDeque::new();
    queue.push_back((start, 0));
    while let Some((state, steps)) = queue.pop_front() {
        if solved(&state) {
            return steps;
        }
        for i in 0..state.len() {
            for j in (i + 1)..state.len() {
                let mut swapped: Vec<i32> = state.clone();
                swapped[i] = state[j];
                swapped[j] = state[i];
                if seen.insert(swapped.clone()) {
                    queue.push_back((swapped, steps + 1));
                }
            }
        }
    }
    -1
}

fn solved(state: &[i32]) -> bool {
    let mut i: usize = 0;
    while i < state.len() {
        if (state[i] ^ 1) != state[i + 1] {
            return false;
        }
        i += 2;
    }
    true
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

/// Fisher-Yates shuffle (same shape as java.util.Collections.shuffle).
fn shuffle(v: &mut Vec<i32>, rng: &mut Rng) {
    let mut k = v.len();
    while k > 1 {
        let j = rng.next_int(k);
        v.swap(k - 1, j);
        k -= 1;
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

fn permutations(items: &mut Vec<i32>, k: usize, out: &mut Vec<Vec<i32>>) {
    if k == items.len() {
        out.push(items.clone());
        return;
    }
    for i in k..items.len() {
        items.swap(k, i);
        permutations(items, k + 1, out);
        items.swap(k, i);
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let rows: Vec<Vec<i32>> = vec![
        vec![0, 2, 1, 3],
        vec![3, 2, 0, 1], // both couples already adjacent
        vec![],
        vec![1, 0],
        vec![0, 2, 4, 6, 7, 1, 3, 5], // a single cycle through all four couples: 4 - 1 swaps
        vec![5, 4, 2, 6, 3, 1, 0, 7],
        vec![0, 4, 2, 6, 1, 5, 3, 7],
        vec![1, 3, 0, 2],
    ];
    let expected: Vec<i32> = vec![1, 0, 0, 0, 3, 2, 2, 1];

    let mut test_number: u32 = 0;
    for i in 0..rows.len() {
        test_number += 1;
        let snapshot: Vec<i32> = rows[i].clone();
        let result = min_swaps_for_couples(&rows[i]).unwrap();
        t.check(
            test_number,
            result == expected[i] && rows[i] == snapshot,
            &format!("row={:?} | Expected: {}, Got: {}", rows[i], expected[i], result),
        );
    }

    test_number += 1;
    let mut bad: u32 = 0;
    let mut first_bad = String::from("[]");
    let sizes: Vec<usize> = vec![2, 4, 6];
    for &people in sizes.iter() {
        let mut base: Vec<i32> = Vec::new();
        for i in 0..people {
            base.push(i as i32);
        }
        let mut all: Vec<Vec<i32>> = Vec::new();
        permutations(&mut base, 0, &mut all);
        for arrangement in all.iter() {
            if min_swaps_for_couples(arrangement).unwrap() != min_swaps_brute_force(arrangement) {
                if bad == 0 {
                    first_bad = format!("{:?}", arrangement);
                }
                bad += 1;
            }
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!(
            "every arrangement of 1, 2 and 3 couples equals the breadth-first minimum | Bad: {}",
            first_bad
        ),
    );

    test_number += 1;
    let mut rng = Rng::new(58);
    bad = 0;
    first_bad = String::from("[]");
    for _round in 0..60 {
        let mut shuffled: Vec<i32> = Vec::new();
        for i in 0..8 {
            shuffled.push(i);
        }
        shuffle(&mut shuffled, &mut rng);
        let arrangement: Vec<i32> = shuffled.clone();
        if min_swaps_for_couples(&arrangement).unwrap() != min_swaps_brute_force(&arrangement) {
            if bad == 0 {
                first_bad = format!("{:?}", arrangement);
            }
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!("60 random arrangements of 4 couples match the breadth-first minimum | Bad: {}", first_bad),
    );

    let bad_rows: Vec<Vec<i32>> = vec![vec![0, 1, 2], vec![0, 0, 1, 1]];
    for bad_row in bad_rows.iter() {
        test_number += 1;
        if min_swaps_for_couples(bad_row).is_ok() {
            t.check(test_number, false, &format!("{:?} | Expected: IllegalArgumentException", bad_row));
        } else {
            t.check(test_number, true, &format!("{:?} raises IllegalArgumentException", bad_row));
        }
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
