// This problem was asked by Facebook.
//
// Suppose you are given two lists of n points, one list p1, p2, ..., pn on
// the line y = 0 and the other list q1, q2, ..., qn on the line y = 1.
// Imagine a set of n line segments connecting each point pi to qi. Write an
// algorithm to determine how many pairs of the line segments intersect.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Segments i and j cross exactly when their endpoints are in opposite order on the two lines:
/// (p[i] - p[j]) * (q[i] - q[j]) < 0. Sort the segments by their bottom point p; then a crossing pair is
/// precisely a pair whose top points q appear out of order, i.e. an inversion in the resulting q sequence.
/// Count inversions with merge sort (the same technique as `count_inversions` in this folder).
///
/// Segments that share an endpoint (equal p or equal q) touch at that point; this is not counted as a
/// crossing. Ties in p are sorted by q so they never register as inversions, and the inversion count is
/// strict, so equal q's are not inversions either.
///
/// Returns Err if the slices have different lengths.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn count_intersections(p: &[i32], q: &[i32]) -> Result<i64, String> {
    if p.len() != q.len() {
        return Err("p and q must have the same length".to_string());
    }
    let n: usize = p.len();
    let mut segments: Vec<(i64, i64)> = Vec::new();
    for i in 0..n {
        segments.push((p[i] as i64, q[i] as i64));
    }
    // Tuples compare lexicographically: by p, then by q.
    segments.sort();
    let mut tops: Vec<i32> = Vec::new();
    for i in 0..n {
        tops.push(segments[i].1 as i32);
    }
    let mut buffer: Vec<i32> = vec![0; n];
    Ok(sort_and_count(&mut tops, &mut buffer, 0, n))
}

/// Sorts values[from, to) using buffer as scratch space and returns the number of strict inversions inside it.
fn sort_and_count(values: &mut [i32], buffer: &mut [i32], from: usize, to: usize) -> i64 {
    if to - from <= 1 {
        return 0;
    }
    let mid: usize = from + (to - from) / 2;
    let mut crossings: i64 = sort_and_count(values, buffer, from, mid);
    crossings += sort_and_count(values, buffer, mid, to);
    let mut i: usize = from;
    let mut j: usize = mid;
    let mut k: usize = from;
    while i < mid && j < to {
        if values[i] <= values[j] {
            buffer[k] = values[i];
            k += 1;
            i += 1;
        } else {
            buffer[k] = values[j];
            k += 1;
            j += 1;
            crossings += (mid - i) as i64; // values[j] is below every remaining left value
        }
    }
    while i < mid {
        buffer[k] = values[i];
        k += 1;
        i += 1;
    }
    while j < to {
        buffer[k] = values[j];
        k += 1;
        j += 1;
    }
    values[from..to].copy_from_slice(&buffer[from..to]);
    crossings
}

/// Independent oracle: test every pair of segments with the opposite-order condition (computed in i64).
pub fn count_intersections_brute_force(p: &[i32], q: &[i32]) -> i64 {
    let n: usize = p.len();
    let mut count: i64 = 0;
    for i in 0..n {
        for j in (i + 1)..n {
            // Compare signs: the product of two int differences can overflow.
            let dp: i64 = (p[i] as i64) - (p[j] as i64);
            let dq: i64 = (q[i] as i64) - (q[j] as i64);
            if dp.signum() * dq.signum() < 0 {
                count += 1;
            }
        }
    }
    count
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    /// Uniform-ish integer in [0, bound).
    fn next_int(&mut self, bound: i32) -> i32 {
        (self.next_u64() % (bound as u64)) as i32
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

    // p = 1, 2, 3 and q = 3, 2, 1: every pair crosses (an X pattern and a third segment).
    let mut result: i64 = count_intersections(&[1, 2, 3], &[3, 2, 1]).unwrap();
    t.check(1, result == 3, &format!("fully reversed, all 3 pairs cross | Expected: 3, Got: {}", result));

    result = count_intersections(&[1, 2, 3], &[1, 2, 3]).unwrap();
    t.check(2, result == 0, &format!("parallel segments | Expected: 0, Got: {}", result));

    result = count_intersections(&[1, 2], &[2, 1]).unwrap();
    t.check(3, result == 1, &format!("a single X | Expected: 1, Got: {}", result));

    // Unsorted p: segments are (3 -> 1), (1 -> 2), (2 -> 3).
    // Pairs: (3,1)&(1,2) cross, (3,1)&(2,3) cross, (1,2)&(2,3) don't.
    result = count_intersections(&[3, 1, 2], &[1, 2, 3]).unwrap();
    t.check(4, result == 2, &format!("unsorted bottom points | Expected: 2, Got: {}", result));

    let empty: Vec<i32> = Vec::new();
    t.check(
        5,
        count_intersections(&empty, &empty).unwrap() == 0 && count_intersections(&[4], &[9]).unwrap() == 0,
        "zero or one segment | Expected: 0",
    );

    // Shared endpoints: (1 -> 5), (1 -> 7) share the bottom point; (2 -> 7) shares the top with the second.
    result = count_intersections(&[1, 1, 2], &[5, 7, 7]).unwrap();
    t.check(
        6,
        result == 0,
        &format!("segments that only meet at a shared endpoint do not count | Expected: 0, Got: {}", result),
    );

    let threw: bool = count_intersections(&[1, 2], &[1]).is_err();
    t.check(7, threw, "mismatched lengths raise an error (IllegalArgumentException in Java)");

    let mut rng = Rng(14);
    let mut bad: i32 = 0;
    for _round in 0..500 {
        let n: usize = rng.next_int(13) as usize;
        let mut p: Vec<i32> = vec![0; n];
        let mut q: Vec<i32> = vec![0; n];
        for i in 0..n {
            p[i] = rng.next_int(10);
        }
        for i in 0..n {
            q[i] = rng.next_int(10);
        }
        if count_intersections(&p, &q).unwrap() != count_intersections_brute_force(&p, &q) {
            bad += 1;
        }
    }
    t.check(
        8,
        bad == 0,
        &format!("500 seeded random inputs (ties included) match the O(n^2) oracle | Bad: {}", bad),
    );

    // Java-only: extreme int values must not overflow the pair comparison or the sort.
    let extreme_p: Vec<i32> = vec![i32::MIN, i32::MAX, 0];
    let extreme_q: Vec<i32> = vec![i32::MAX, i32::MIN, 0];
    let extreme: i64 = count_intersections(&extreme_p, &extreme_q).unwrap();
    t.check(
        9,
        extreme == 3 && extreme == count_intersections_brute_force(&extreme_p, &extreme_q),
        &format!("extreme int endpoints (MIN_VALUE / MAX_VALUE) do not overflow | Expected: 3, Got: {}", extreme),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
