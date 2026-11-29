// This problem was asked by Walmart Labs.
//
// There are M people sitting in a row of N seats, where M < N. Your task is
// to redistribute people such that there are no gaps between any of them,
// while keeping overall movement to a minimum.
//
// For example, suppose you are faced with an input of [0, 1, 1, 0, 1, 0, 0, 0,
// 1], where 0 represents an empty seat and 1 represents a person. In this
// case, one solution would be to place the person on the right in the fourth
// seat. We can consider the cost of a solution to be the sum of the absolute
// distance each person must move, so that the cost here would be five.
//
// Given an input such as the one above, return the lowest possible cost of
// moving people to remove all gaps.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Returns the lowest total distance people must move so that nobody has a gap between them.
///
/// The people end up in one block of M adjacent seats starting at some seat s. Moving people past each
/// other never helps (swapping two people who cross can only shorten the total distance), so the i-th
/// person from the left (at seat p_i) goes to seat s + i, costing |p_i - (s + i)| = |(p_i - i) - s|. Let
/// q_i = p_i - i. The total cost is sum |q_i - s|, which is smallest when s is the MEDIAN of the q_i (the
/// classic "meeting point" result). The median of the q_i always lies between the smallest and largest q,
/// which keeps the block inside the row.
///
/// `seats` holds 0s and 1s (Err otherwise). With nobody seated the cost is 0.
/// The cost is returned as an i64.
///
/// Time Complexity: O(N)
/// Space Complexity: O(M)
pub fn min_move_cost(seats: &[i32]) -> Result<i64, String> {
    let shifted = shifted_positions(seats)?;
    if shifted.is_empty() {
        return Ok(0);
    }
    let median: i64 = shifted[shifted.len() / 2] as i64; // the q_i are already sorted
    let mut cost: i64 = 0;
    for &q in shifted.iter() {
        cost += (q as i64 - median).abs();
    }
    Ok(cost)
}

/// One optimal result: the row with everybody moved into a gap-free block at the best starting seat.
pub fn compacted_arrangement(seats: &[i32]) -> Result<Vec<i32>, String> {
    let shifted = shifted_positions(seats)?;
    if shifted.is_empty() {
        return Ok(seats.to_vec());
    }
    let start: usize = shifted[shifted.len() / 2] as usize;
    let mut arrangement: Vec<i32> = vec![0; seats.len()];
    for index in 0..shifted.len() {
        arrangement[start + index] = 1;
    }
    Ok(arrangement)
}

/// The values q_i = p_i - i for the i-th person (in seat order) at seat p_i; validates the row.
fn shifted_positions(seats: &[i32]) -> Result<Vec<i32>, String> {
    let mut people: usize = 0;
    for &seat in seats {
        if seat != 0 && seat != 1 {
            return Err(String::from("seats must be 0 or 1"));
        }
        people += seat as usize;
    }
    let mut shifted: Vec<i32> = vec![0; people];
    let mut index: usize = 0;
    for position in 0..seats.len() {
        if seats[position] == 1 {
            shifted[index] = (position - index) as i32;
            index += 1;
        }
    }
    Ok(shifted)
}

/// Independent oracle for small rows: try EVERY block position and EVERY way of sending the people to the
/// block's seats (all permutations, so no assumption about people not crossing), and take the cheapest.
pub fn min_move_cost_by_assignment(seats: &[i32]) -> i64 {
    let mut m: usize = 0;
    for &seat in seats {
        m += seat as usize;
    }
    let n = seats.len();
    if m == 0 {
        return 0;
    }
    let mut people: Vec<i32> = Vec::new();
    for i in 0..n {
        if seats[i] == 1 {
            people.push(i as i32);
        }
    }
    let mut best: i64 = i64::MAX;
    for start in 0..(n - m + 1) {
        let mut used: Vec<bool> = vec![false; m];
        let cost = cheapest_assignment(&people, start as i32, 0, &mut used);
        if cost < best {
            best = cost;
        }
    }
    best
}

/// Cheapest way to send people[index..] to the still-unused slots of the block that starts at `start`.
fn cheapest_assignment(people: &[i32], start: i32, index: usize, used: &mut Vec<bool>) -> i64 {
    if index == people.len() {
        return 0;
    }
    let mut best: i64 = i64::MAX;
    for slot in 0..people.len() {
        if !used[slot] {
            used[slot] = true;
            let rest = cheapest_assignment(people, start, index + 1, used);
            used[slot] = false;
            let candidate: i64 = ((people[index] - (start + slot as i32)).abs() as i64) + rest;
            if candidate < best {
                best = candidate;
            }
        }
    }
    best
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

fn occupied(row: &[i32]) -> Vec<i32> {
    let mut spots: Vec<i32> = Vec::new();
    for i in 0..row.len() {
        if row[i] == 1 {
            spots.push(i as i32);
        }
    }
    spots
}

fn gap_free(spots: &[i32]) -> bool {
    spots.is_empty() || spots[spots.len() - 1] - spots[0] == (spots.len() as i32) - 1
}

fn total_movement(people: &[i32], spots: &[i32]) -> i64 {
    let mut moved: i64 = 0;
    let limit = if people.len() < spots.len() { people.len() } else { spots.len() };
    for i in 0..limit {
        moved += (people[i] - spots[i]).abs() as i64;
    }
    moved
}

fn main() {
    let mut t = Tester { failures: 0 };

    let seats: Vec<i32> = vec![0, 1, 1, 0, 1, 0, 0, 0, 1];
    let result = min_move_cost(&seats).unwrap();
    t.check(1, result == 5, &format!("prompt example | Expected: 5, Got: {}", result));

    let arrangement = compacted_arrangement(&seats).unwrap();
    let positions = occupied(&arrangement);
    let moved = total_movement(&occupied(&seats), &positions);
    t.check(
        2,
        gap_free(&positions) && positions.len() == 4 && moved == 5,
        &format!("the arrangement returned is gap-free, has everyone, and costs 5 | Got: {:?}", arrangement),
    );

    let rows: Vec<Vec<i32>> = vec![
        vec![],
        vec![0, 0, 0],
        vec![1, 0, 0],
        vec![1, 1, 1, 0], // already together
        vec![0, 1, 1, 0],
        vec![1, 0, 1],
        vec![1, 0, 0, 1],
        vec![1, 0, 0, 0, 0, 1],
        vec![1, 0, 1, 0, 1, 0, 1],
        vec![1, 0, 0, 1, 0, 0, 1],
    ];
    let expected_costs: Vec<i64> = vec![0, 0, 0, 0, 0, 1, 2, 4, 4, 4];
    let mut test_number: u32 = 2;
    for i in 0..rows.len() {
        test_number += 1;
        let got = min_move_cost(&rows[i]).unwrap();
        let oracle = min_move_cost_by_assignment(&rows[i]);
        t.check(
            test_number,
            got == expected_costs[i] && expected_costs[i] == oracle,
            &format!(
                "seats={:?} | Expected: {}, Got: {}, exhaustive: {}",
                rows[i], expected_costs[i], got, oracle
            ),
        );
    }

    test_number += 1;
    let mut rng = Rng::new(124);
    let mut bad: u32 = 0;
    let mut first_bad = String::from("[]");
    for _round in 0..800 {
        let len = rng.next_int(10);
        let mut row: Vec<i32> = vec![0; len];
        for i in 0..len {
            row[i] = rng.next_int(2) as i32;
        }
        let cost = min_move_cost(&row).unwrap();
        let people = occupied(&row);
        let spots = occupied(&compacted_arrangement(&row).unwrap());
        if cost != min_move_cost_by_assignment(&row)
            || spots.len() != people.len()
            || !gap_free(&spots)
            || total_movement(&people, &spots) != cost
        {
            if bad == 0 {
                first_bad = format!("{:?}", row);
            }
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!(
            "800 seeded random rows match trying every block and every assignment, and the arrangement achieves that cost | Bad: {}",
            if bad == 0 { String::from("[]") } else { first_bad.clone() }
        ),
    );

    test_number += 1;
    let invalid: Vec<i32> = vec![1, 2, 0];
    if min_move_cost(&invalid).is_ok() {
        t.check(test_number, false, "seat value 2 | Expected: IllegalArgumentException");
    } else {
        t.check(test_number, true, "values other than 0 and 1 raise IllegalArgumentException");
    }

    test_number += 1;
    let mut big: Vec<i32> = vec![0; 100_000];
    let mut bi: usize = 0;
    while bi < big.len() {
        big[bi] = 1;
        bi += 2;
    }
    let mut expected_big: i64 = 0; // the q_i are 0, 1, 2, ..., 49999 here
    for q in 0..50_000i64 {
        expected_big += (q - 25_000).abs();
    }
    let big_cost = min_move_cost(&big).unwrap();
    t.check(
        test_number,
        big_cost == expected_big,
        &format!("100000 seats are handled in linear time (cost {})", big_cost),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
