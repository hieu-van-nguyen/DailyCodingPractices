// This problem was asked by Twitter.
//
// A permutation can be specified by an array P, where P[i] represents the
// location of the element at i in the permutation. For example, [2, 1, 0]
// represents the permutation where elements at the index 0 and 2 are
// swapped.
//
// Given an array and a permutation, apply the permutation to the array. For
// example, given the array ["a", "b", "c"] and the permutation [2, 1, 0],
// return ["c", "b", "a"]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Applies the permutation to the items and returns a new vector.
///
/// Reading: permutation[i] is the NEW position of the element currently at index i, so
/// result[permutation[i]] = items[i]. (The prompt's example [2, 1, 0] is its own inverse, so it cannot
/// distinguish this from the opposite reading "result[i] = items[permutation[i]]". They differ for cycles:
/// with ["a", "b", "c"] and [1, 2, 0] this reading gives ["c", "a", "b"], the other gives ["b", "c", "a"].
/// The wording "location of the element at i" supports the reading used here.)
///
/// The input slice is not modified. Returns Err if the lengths differ or the
/// permutation is not a rearrangement of 0..n-1.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn apply_permutation<T: Clone>(items: &[T], permutation: &[i32]) -> Result<Vec<T>, String> {
    let n = items.len();
    if permutation.len() != n || !is_rearrangement(permutation) {
        return Err(String::from("permutation must contain each index 0..n-1 exactly once"));
    }

    // Every slot is overwritten below because the permutation is a bijection on 0..n-1.
    let mut result: Vec<T> = items.to_vec();
    for i in 0..n {
        result[permutation[i] as usize] = items[i].clone();
    }
    Ok(result)
}

fn is_rearrangement(permutation: &[i32]) -> bool {
    let n = permutation.len();
    let mut seen: Vec<bool> = vec![false; n];
    for &destination in permutation {
        if destination < 0 || (destination as usize) >= n || seen[destination as usize] {
            return false;
        }
        seen[destination as usize] = true;
    }
    true
}

/// The permutation that undoes `permutation`: inverse[permutation[i]] = i.
pub fn invert_permutation(permutation: &[i32]) -> Vec<i32> {
    let mut inverse: Vec<i32> = vec![0; permutation.len()];
    for i in 0..permutation.len() {
        inverse[permutation[i] as usize] = i as i32;
    }
    inverse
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

fn main() {
    let mut t = Tester { failures: 0 };

    let letters3: Vec<&str> = vec!["a", "b", "c"];
    let result: Vec<&str> = apply_permutation(&letters3, &[2, 1, 0]).unwrap();
    t.check(
        1,
        result == vec!["c", "b", "a"],
        &format!("prompt example | Expected: [c, b, a], Got: {:?}", result),
    );

    let result2: Vec<&str> = apply_permutation(&letters3, &[1, 2, 0]).unwrap();
    t.check(
        2,
        result2 == vec!["c", "a", "b"],
        &format!("a 3-cycle: a -> 1, b -> 2, c -> 0 | Expected: [c, a, b], Got: {:?}", result2),
    );

    let empty_items: Vec<i32> = Vec::new();
    let empty_perm: Vec<i32> = Vec::new();
    t.check(3, apply_permutation(&empty_items, &empty_perm).unwrap().is_empty(), "empty");

    let fives: Vec<i32> = vec![5, 6, 7];
    t.check(
        4,
        apply_permutation(&fives, &[0, 1, 2]).unwrap() == vec![5, 6, 7],
        "identity permutation",
    );

    let letters: Vec<&str> = vec!["w", "x", "y", "z"];
    let permutation: Vec<i32> = vec![3, 0, 2, 1];
    let once: Vec<&str> = apply_permutation(&letters, &permutation).unwrap();
    let back: Vec<&str> = apply_permutation(&once, &invert_permutation(&permutation)).unwrap();
    t.check(5, back == letters, "the inverse permutation restores the original");

    let source: Vec<&str> = vec!["a", "b", "c"];
    let _ignored = apply_permutation(&source, &[2, 1, 0]);
    t.check(6, source == vec!["a", "b", "c"], "input is not modified");

    let bad_items: Vec<Vec<i32>> = vec![vec![1, 2, 3], vec![1, 2, 3], vec![1, 2]];
    let bad_permutations: Vec<Vec<i32>> = vec![vec![0, 0, 1], vec![0, 1], vec![1, 2]];
    for c in 0..bad_items.len() {
        let number = 7 + c as u32;
        let bad_text = format!("{:?}", bad_permutations[c]);
        let outcome = apply_permutation(&bad_items[c], &bad_permutations[c]);
        if outcome.is_ok() {
            t.check(number, false, &format!("invalid permutation {} | Expected: IllegalArgumentException", bad_text));
        } else {
            t.check(number, true, &format!("invalid permutation {} raises IllegalArgumentException", bad_text));
        }
    }

    let mut rng = Rng::new(32);
    let mut bad_count: u32 = 0;
    let mut first_bad = String::from("[]");
    for _round in 0..200 {
        let n = rng.next_int(10);
        let mut items: Vec<i32> = Vec::new();
        let mut order: Vec<i32> = Vec::new();
        for i in 0..n {
            items.push(rng.next_int(100) as i32);
            order.push(i as i32);
        }
        shuffle(&mut order, &mut rng);
        let p: Vec<i32> = order.clone();
        let placed: Vec<i32> = apply_permutation(&items, &p).unwrap();
        let mut good = true;
        for i in 0..n {
            if placed[p[i] as usize] != items[i] {
                good = false;
            }
        }
        if !good {
            if bad_count == 0 {
                first_bad = format!("{:?} with {:?}", items, p);
            }
            bad_count += 1;
        }
    }
    t.check(
        10,
        bad_count == 0,
        &format!(
            "200 seeded random permutations place every element where P says | Bad: {}",
            if bad_count == 0 { String::from("[]") } else { first_bad.clone() }
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
