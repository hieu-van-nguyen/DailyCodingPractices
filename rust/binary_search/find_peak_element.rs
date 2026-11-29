// This problem was asked by Sumo Logic.
//
// Given an unsorted array, in which all elements are distinct, find a "peak"
// element in O(log N) time.
//
// An element is considered a peak if it is greater than both its left and
// right neighbors. It is guaranteed that the first and last elements are
// lower than all others

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Binary search on the slope. Look at the middle element:
/// - if it is greater than both neighbours, it is a peak;
/// - if it is smaller than its right neighbour, the sequence is rising there. Since the last element is
///   lower than everything else, it must come back down somewhere to the right, so a peak exists in the right
///   half;
/// - otherwise it is falling to the right (and not a peak, so its left neighbour is higher): the first
///   element is lower than everything, so the sequence climbs from there to a peak somewhere in the left
///   half.
///
/// Each step discards half of the candidates. The first and last elements are never candidates (they cannot
/// exceed a neighbour they lack).
///
/// Returns the index of a peak (there may be several; any one is correct). Needs at least 3 elements
/// (Err otherwise). If the promised guarantees do not hold and the search runs out of candidates, Err is
/// returned.
///
/// Time Complexity: O(log N)
/// Space Complexity: O(1)
pub fn find_peak_index(values: &[i32]) -> Result<usize, String> {
    let mut at = |i: usize| -> i32 { values[i] };
    find_peak_index_with(values.len(), &mut at)
}

/// Same search over a read-only view: `at` returns the element at an index in [0, length). It lets the
/// tests count how many elements are read.
pub fn find_peak_index_with(length: usize, at: &mut dyn FnMut(usize) -> i32) -> Result<usize, String> {
    if length < 3 {
        return Err("need at least three elements".to_string());
    }
    let mut low: usize = 1;
    let mut high: usize = length - 2;
    while low <= high {
        let mid: usize = low + (high - low) / 2;
        let left = at(mid - 1);
        let middle = at(mid);
        let right = at(mid + 1);
        if left < middle && middle > right {
            return Ok(mid);
        }
        if middle < right {
            low = mid + 1;
        } else {
            // mid >= low >= 1, so mid - 1 cannot underflow
            high = mid - 1;
        }
    }
    Err("no peak found: the array breaks the stated guarantees".to_string())
}

/// The peak element itself rather than its index.
pub fn find_peak(values: &[i32]) -> Result<i32, String> {
    let index = find_peak_index(values)?;
    Ok(values[index])
}

/// Independent oracle: every index that beats both neighbours, by a plain scan.
pub fn all_peak_indices(values: &[i32]) -> Vec<usize> {
    let mut peaks: Vec<usize> = Vec::new();
    if values.len() < 3 {
        return peaks;
    }
    for i in 1..values.len() - 1 {
        if values[i - 1] < values[i] && values[i] > values[i + 1] {
            peaks.push(i);
        }
    }
    peaks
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

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

fn throws_illegal_argument(values: &[i32]) -> bool {
    find_peak_index(values).is_err()
}

fn index_is_peak(values: &[i32]) -> bool {
    match find_peak_index(values) {
        Ok(i) => all_peak_indices(values).contains(&i),
        Err(_) => false,
    }
}

struct PermutationState {
    bad: u32,
    checked: u32,
}

/// Fills values[position..] with every ordering of the unused values from [2, n), testing each full array.
fn permute(
    values: &mut Vec<i32>,
    used: &mut Vec<bool>,
    position: usize,
    n: usize,
    end0: i32,
    end1: i32,
    state: &mut PermutationState,
) {
    if position == n - 1 {
        values[0] = end0;
        values[n - 1] = end1;
        state.checked += 1;
        if !index_is_peak(&values[..]) {
            state.bad += 1;
        }
        return;
    }
    for v in 2..n {
        if !used[v] {
            used[v] = true;
            values[position] = v as i32;
            permute(values, used, position + 1, n, end0, end1, state);
            used[v] = false;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut values: Vec<i32> = vec![1, 3, 5, 4, 2, 0];
    let mut result: usize = find_peak_index(&values).unwrap_or(usize::MAX);
    t.check(
        1,
        result == 2 && find_peak(&values) == Ok(5),
        &format!("a single mountain | Expected index 2 (value 5), Got: {}", result),
    );

    values = vec![0, 5, 2, 8, 3, 1];
    result = find_peak_index(&values).unwrap_or(usize::MAX);
    let shown_value: i32 = if result < values.len() { values[result] } else { -1 };
    t.check(
        2,
        result == 1 || result == 3,
        &format!("two peaks: either is acceptable | Got index {}, value {}", result, shown_value),
    );

    t.check(3, find_peak_index(&[0, 9, 1]) == Ok(1), "the smallest valid array");
    t.check(
        4,
        find_peak(&[0, 1, 2, 3, 4, 5, 6, 2, 1]) == Ok(6),
        "strictly rising then falling",
    );

    let mut accepted: u32 = 0;
    let invalid: Vec<Vec<i32>> = vec![
        vec![],
        vec![1],
        vec![1, 2],
        vec![5, 4, 3, 2, 1],
        vec![1, 2, 3, 4, 5],
    ];
    for bad_input in invalid.iter() {
        if !throws_illegal_argument(bad_input) {
            accepted += 1;
        }
    }
    t.check(
        5,
        accepted == 0,
        &format!(
            "too short, or breaking the end-point guarantee (monotone), returns an error (Java: IllegalArgumentException) | Accepted: {}",
            accepted
        ),
    );

    let mut state = PermutationState { bad: 0, checked: 0 };
    for n in 3..8usize {
        let mut arr: Vec<i32> = vec![0; n];
        let mut used: Vec<bool> = vec![false; n];
        permute(&mut arr, &mut used, 1, n, 0, 1, &mut state);
        let mut arr2: Vec<i32> = vec![0; n];
        let mut used2: Vec<bool> = vec![false; n];
        permute(&mut arr2, &mut used2, 1, n, 1, 0, &mut state);
    }
    t.check(
        6,
        state.bad == 0,
        &format!(
            "every valid array of 3 to 7 elements ({} of them): the index returned really is a peak | Bad: {}",
            state.checked, state.bad
        ),
    );

    let mut rng = Rng(125);
    let mut bad: u32 = 0;
    for _round in 0..1000 {
        let n: usize = 3 + rng.next_int(58);
        let mut chosen: HashSet<i32> = HashSet::new();
        let mut arr: Vec<i32> = vec![0; n];
        arr[0] = rng.next_int(2) as i32;
        for i in 1..n - 1 {
            loop {
                let v: i32 = 10 + rng.next_int(5 * n) as i32; // distinct, values spread out
                if chosen.insert(v) {
                    arr[i] = v;
                    break;
                }
            }
        }
        arr[n - 1] = 1 - arr[0];
        if !index_is_peak(&arr) {
            bad += 1;
        }
    }
    t.check(
        7,
        bad == 0,
        &format!("1000 seeded random valid arrays (up to 60 elements, values spread out) | Bad: {}", bad),
    );

    let n: usize = 1_000_000;
    let mut big: Vec<i32> = vec![0; n];
    let mut chosen_big: HashSet<i32> = HashSet::new();
    big[0] = 0;
    for i in 1..n - 1 {
        loop {
            let v: i32 = 2 + rng.next_int(10 * n - 2) as i32;
            if chosen_big.insert(v) {
                big[i] = v;
                break;
            }
        }
    }
    big[n - 1] = 1;
    let mut reads: u64 = 0;
    let index_result: Result<usize, String> = {
        let mut view = |i: usize| -> i32 {
            reads += 1;
            big[i]
        };
        find_peak_index_with(n, &mut view)
    };
    let log2_ceil: u64 = ((n as f64).ln() / (2.0f64).ln()).ceil() as u64;
    let limit: u64 = 3 * log2_ceil + 6;
    let big_ok = match index_result {
        Ok(index) => all_peak_indices(&big).contains(&index) && reads <= limit,
        Err(_) => false,
    };
    t.check(
        8,
        big_ok,
        &format!(
            "a random array of a million elements: only {} reads (limit {}, a scan would need {})",
            reads, limit, n
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
