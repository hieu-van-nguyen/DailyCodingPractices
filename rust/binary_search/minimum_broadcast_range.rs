// This problem was asked by Spotify.
//
// You are the technical director of WSPT radio, serving listeners nationwide.
// For simplicity's sake we can consider each listener to live along a
// horizontal line stretching from 0 (west) to 1000 (east).
//
// Given a list of N listeners, and a list of M radio towers, each placed at
// various locations along this line, determine what the minimum broadcast
// range would have to be in order for each listener's home to be covered.
//
// For example, suppose listeners = [1, 5, 11, 20], and towers = [4, 8, 15]. In
// this case the minimum range would be 5, since that would be required for
// the tower at position 15 to reach the listener at position 20

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Every tower has the same range R, so a listener is covered exactly when their NEAREST tower is within R.
/// The smallest R that covers everyone is therefore the largest "distance to the nearest tower" over all
/// listeners. Sort the towers once; for each listener a binary search finds the two towers on either side of
/// them (the nearest tower must be one of those two).
///
/// No listeners need no range (0). Listeners with no towers at all cannot be covered by any range:
/// `Err` (the Java threw IllegalArgumentException). The inputs are not modified. Positions may be integers
/// (this function) or doubles (see `minimum_range_f64`); the 0..1000 limit in the prompt is not enforced.
///
/// Time Complexity: O((N + M) log M)
/// Space Complexity: O(M)
pub fn minimum_range(listeners: &[i64], towers: &[i64]) -> Result<i64, String> {
    if listeners.is_empty() {
        return Ok(0);
    }
    if towers.is_empty() {
        return Err("there are no towers to cover the listeners".to_string());
    }
    let mut ordered: Vec<i64> = towers.to_vec();
    ordered.sort();
    let mut farthest: i64 = 0;
    for &listener in listeners.iter() {
        let index: usize = bisect_left(&ordered, listener);
        let mut nearest: i64 = i64::MAX;
        if index >= 1 {
            let d: i64 = (listener - ordered[index - 1]).abs();
            if d < nearest {
                nearest = d;
            }
        }
        if index < ordered.len() {
            let d: i64 = (listener - ordered[index]).abs();
            if d < nearest {
                nearest = d;
            }
        }
        if nearest > farthest {
            farthest = nearest;
        }
    }
    Ok(farthest)
}

/// Same algorithm for floating-point positions.
pub fn minimum_range_f64(listeners: &[f64], towers: &[f64]) -> Result<f64, String> {
    if listeners.is_empty() {
        return Ok(0.0);
    }
    if towers.is_empty() {
        return Err("there are no towers to cover the listeners".to_string());
    }
    let mut ordered: Vec<f64> = towers.to_vec();
    ordered.sort_by(|a, b| a.partial_cmp(b).unwrap());
    let mut farthest: f64 = 0.0;
    for &listener in listeners.iter() {
        let mut low: usize = 0;
        let mut high: usize = ordered.len();
        while low < high {
            let mid: usize = low + (high - low) / 2;
            if ordered[mid] < listener {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        let mut nearest: f64 = f64::INFINITY;
        if low >= 1 {
            let d: f64 = (listener - ordered[low - 1]).abs();
            if d < nearest {
                nearest = d;
            }
        }
        if low < ordered.len() {
            let d: f64 = (listener - ordered[low]).abs();
            if d < nearest {
                nearest = d;
            }
        }
        if nearest > farthest {
            farthest = nearest;
        }
    }
    Ok(farthest)
}

/// Index of the first element of the sorted array that is not less than value (the array length if none).
fn bisect_left(ordered: &[i64], value: i64) -> usize {
    let mut low: usize = 0;
    let mut high: usize = ordered.len();
    while low < high {
        let mid: usize = low + (high - low) / 2;
        if ordered[mid] < value {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    low
}

/// Independent oracle: binary search on the range itself. "Everyone is covered with range R" is false for
/// small R and true for large R, so find the smallest integer R for which it is true. (Integer positions
/// only; the towers must not be empty unless there are no listeners.)
pub fn minimum_range_by_search_on_answer(listeners: &[i64], towers: &[i64]) -> i64 {
    if listeners.is_empty() {
        return 0;
    }
    let mut max_position: i64 = i64::MIN;
    let mut min_position: i64 = i64::MAX;
    for &v in listeners.iter() {
        max_position = max_position.max(v);
        min_position = min_position.min(v);
    }
    for &v in towers.iter() {
        max_position = max_position.max(v);
        min_position = min_position.min(v);
    }
    let mut low: i64 = 0;
    let mut high: i64 = max_position - min_position;
    while low < high {
        let mid: i64 = low + (high - low) / 2;
        if covered(listeners, towers, mid) {
            high = mid;
        } else {
            low = mid + 1;
        }
    }
    low
}

fn covered(listeners: &[i64], towers: &[i64], radius: i64) -> bool {
    for &listener in listeners.iter() {
        let mut any: bool = false;
        for &tower in towers.iter() {
            if (listener - tower).abs() <= radius {
                any = true;
                break;
            }
        }
        if !any {
            return false;
        }
    }
    true
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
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

    let result: i64 = minimum_range(&[1, 5, 11, 20], &[4, 8, 15]).unwrap();
    t.check(
        1,
        result == 5,
        &format!("prompt example: the listener at 20 is 5 from the tower at 15 | Expected: 5, Got: {}", result),
    );

    let inputs: Vec<(Vec<i64>, Vec<i64>)> = vec![
        (vec![], vec![4]),
        (vec![7], vec![7]),
        (vec![7], vec![3, 100]),
        (vec![0, 1000], vec![500]),
        (vec![10], vec![4, 12]),
        (vec![1, 2, 3], vec![2]),
        (vec![5, 5, 5], vec![1, 9]),
        (vec![0, 10, 20, 30], vec![0, 10, 20, 30]),
    ];
    let expecteds: Vec<i64> = vec![0, 0, 4, 500, 2, 1, 4, 0];
    let mut test_number: u32 = 1;
    for i in 0..inputs.len() {
        test_number += 1;
        let r: i64 = minimum_range(&inputs[i].0, &inputs[i].1).unwrap();
        t.check(
            test_number,
            r == expecteds[i],
            &format!(
                "listeners={:?}, towers={:?} | Expected: {}, Got: {}",
                inputs[i].0, inputs[i].1, expecteds[i], r
            ),
        );
    }

    test_number += 1;
    let float_listeners: Vec<f64> = vec![2.5];
    let float_towers: Vec<f64> = vec![1.0, 4.0];
    let float_result: f64 = minimum_range_f64(&float_listeners, &float_towers).unwrap();
    t.check(
        test_number,
        float_result == 1.5,
        &format!(
            "listeners={:?}, towers={:?} (floating-point positions) | Expected: 1.5, Got: {}",
            float_listeners, float_towers, float_result
        ),
    );

    test_number += 1;
    let threw: bool = minimum_range(&[1, 2], &[]).is_err();
    t.check(test_number, threw, "listeners but no towers returns an error (Java: IllegalArgumentException)");

    test_number += 1;
    let listeners: Vec<i64> = vec![11, 1, 20, 5];
    let towers: Vec<i64> = vec![15, 4, 8];
    let _ = minimum_range(&listeners, &towers);
    t.check(
        test_number,
        listeners == vec![11, 1, 20, 5] && towers == vec![15, 4, 8],
        "the input arrays are not reordered",
    );

    test_number += 1;
    let mut rng = Rng(127);
    let mut bad: u32 = 0;
    for _round in 0..1000 {
        let ls_len: usize = rng.next_int(13);
        let mut ls: Vec<i64> = Vec::new();
        for _i in 0..ls_len {
            ls.push(rng.next_int(1001) as i64);
        }
        let ts_len: usize = 1 + rng.next_int(6);
        let mut ts: Vec<i64> = Vec::new();
        for _i in 0..ts_len {
            ts.push(rng.next_int(1001) as i64);
        }
        let mut brute: i64 = 0;
        for &l in ls.iter() {
            let mut nearest: i64 = i64::MAX;
            for &tw in ts.iter() {
                nearest = nearest.min((l - tw).abs());
            }
            brute = brute.max(nearest);
        }
        let r: i64 = minimum_range(&ls, &ts).unwrap();
        if r != brute || r != minimum_range_by_search_on_answer(&ls, &ts) {
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!(
            "1000 seeded random layouts match both the brute-force nearest tower and a binary search on the range | Bad: {}",
            bad
        ),
    );

    test_number += 1;
    let mut big_listeners: Vec<i64> = Vec::with_capacity(100_000);
    for _i in 0..100_000 {
        big_listeners.push(rng.next_int(1_000_000_001) as i64);
    }
    let mut big_towers: Vec<i64> = Vec::with_capacity(50_000);
    for _i in 0..50_000 {
        big_towers.push(rng.next_int(1_000_000_001) as i64);
    }
    let big_result: i64 = minimum_range(&big_listeners, &big_towers).unwrap();
    // Every listener must be covered by the returned range, and some listener must need exactly it.
    let mut sorted_towers: Vec<i64> = big_towers.clone();
    sorted_towers.sort();
    let mut max_distance: i64 = 0;
    let mut needing_exactly: u32 = 0;
    let mut distances: Vec<i64> = Vec::with_capacity(big_listeners.len());
    for i in 0..big_listeners.len() {
        let at: usize = bisect_left(&sorted_towers, big_listeners[i]);
        let below_idx: usize = if at == 0 { 0 } else { at - 1 };
        let above_idx: usize = if at > sorted_towers.len() - 1 { sorted_towers.len() - 1 } else { at };
        let below: i64 = (big_listeners[i] - sorted_towers[below_idx]).abs();
        let above: i64 = (big_listeners[i] - sorted_towers[above_idx]).abs();
        let d: i64 = below.min(above);
        distances.push(d);
        max_distance = max_distance.max(d);
    }
    for &d in distances.iter() {
        if d == big_result {
            needing_exactly += 1;
        }
    }
    t.check(
        test_number,
        big_result == max_distance && needing_exactly >= 1,
        &format!("100000 listeners and 50000 towers (range {})", big_result),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
