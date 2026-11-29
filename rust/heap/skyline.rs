// This problem was asked by VMware.
//
// The skyline of a city is composed of several buildings of various widths
// and heights, possibly overlapping one another when viewed from a distance.
// We can represent the buildings using an array of (left, right, height)
// tuples, which tell us where on an imaginary x-axis a building begins and
// ends, and how tall it is. The skyline itself can be described by a list of
// (x, height) tuples, giving the locations at which the height visible to a
// distant observer changes, and each new height.
//
// Given an array of buildings as described above, create a function that
// returns the skyline.
//
// For example, suppose the input consists of the buildings [(0, 15, 3), (4,
// 11, 5), (19, 23, 4)]. In aggregate, these buildings would create a skyline
// that looks like the one below.
//
//      ______
//     |      |        ___
//  ___|      |___    |   |
// |   |   B  |   |   | C |
// | A |      | A |   |   |
// |   |      |   |   |   |
// ------------------------
//
// As a result, your function should return [(0, 3), (4, 5), (11, 3), (15, 0),
// (19, 4), (23, 0)]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::collections::BinaryHeap;

/// Small splitmix64 generator (no `rand` crate available).
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

/// Heap entry: a started building. The max-heap pops the tallest first; among equal heights the one ending first.
/// Values are never NaN (buildings are validated), so `partial_cmp(..).unwrap()` is safe.
#[derive(Debug, Clone, Copy, PartialEq)]
struct Item {
    height: f64,
    right: f64,
}

impl Eq for Item {}

impl PartialOrd for Item {
    fn partial_cmp(&self, other: &Item) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for Item {
    fn cmp(&self, other: &Item) -> Ordering {
        let by_height = self.height.partial_cmp(&other.height).unwrap();
        if by_height != Ordering::Equal {
            return by_height;
        }
        // Smaller right end is "greater" so it surfaces first.
        other.right.partial_cmp(&self.right).unwrap()
    }
}

/// Sweep line from left to right over the x coordinates where something can change (every building's left and
/// right edge), keeping a max-heap of the buildings that have started. At each x:
///  1. add every building starting at or before x;
///  2. discard buildings from the top of the heap that have already ended (right <= x). Buildings buried below
///     the top are removed lazily, only when they surface;
///  3. the visible height is the top of the heap, or 0 if it is empty.
///
/// Emit [x, height] whenever the height differs from the previous one, so equal heights next to each other
/// (even from different buildings) do not produce a spurious point. The skyline starts at ground level and
/// always ends with a point at height 0.
///
/// Buildings are [left, right, height] triples spanning [left, right) with left < right and height > 0
/// (otherwise Err, like Java's IllegalArgumentException; a NaN is rejected too); coordinates and heights are
/// f64, so integer and floating-point inputs both work. The input is not modified.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn get_skyline(buildings: &[[f64; 3]]) -> Result<Vec<[f64; 2]>, String> {
    for b in buildings.iter() {
        if !(b[0] < b[1]) || !(b[2] > 0.0) {
            return Err(format!("invalid building {:?}", b));
        }
    }

    let mut ordered: Vec<[f64; 3]> = buildings.to_vec();
    ordered.sort_by(|a, b| {
        a[0].partial_cmp(&b[0])
            .unwrap()
            .then(a[1].partial_cmp(&b[1]).unwrap())
            .then(a[2].partial_cmp(&b[2]).unwrap())
    });
    let mut xs: Vec<f64> = Vec::new();
    for b in ordered.iter() {
        xs.push(b[0] + 0.0); // + 0.0 turns -0.0 into 0.0 so both zeros are one coordinate
        xs.push(b[1] + 0.0);
    }
    xs.sort_by(|a, b| a.partial_cmp(b).unwrap());
    xs.dedup();

    let mut skyline: Vec<[f64; 2]> = Vec::new();
    let mut heap: BinaryHeap<Item> = BinaryHeap::new();
    let mut index: usize = 0;
    let mut previous: f64 = 0.0;
    for &x in xs.iter() {
        while index < ordered.len() && ordered[index][0] <= x {
            heap.push(Item {
                height: ordered[index][2],
                right: ordered[index][1],
            });
            index += 1;
        }
        loop {
            let top_right: f64 = match heap.peek() {
                Some(top) => top.right,
                None => break,
            };
            if top_right <= x {
                heap.pop();
            } else {
                break;
            }
        }
        let current: f64 = match heap.peek() {
            Some(top) => top.height,
            None => 0.0,
        };
        if current != previous {
            skyline.push([x, current]);
            previous = current;
        }
    }
    Ok(skyline)
}

/// Independent oracle for integer coordinates: compute the visible height of every unit column directly, then
/// list the columns where it changes.
pub fn get_skyline_by_columns(buildings: &[[f64; 3]]) -> Vec<[f64; 2]> {
    let mut skyline: Vec<[f64; 2]> = Vec::new();
    if buildings.is_empty() {
        return skyline;
    }
    let mut low: i64 = i64::MAX;
    let mut high: i64 = i64::MIN;
    for b in buildings.iter() {
        low = low.min(b[0] as i64);
        high = high.max(b[1] as i64);
    }
    let mut previous: f64 = 0.0;
    let mut x: i64 = low;
    while x <= high {
        let xf = x as f64;
        let mut current: f64 = 0.0;
        for b in buildings.iter() {
            if b[0] <= xf && xf < b[1] {
                if b[2] > current {
                    current = b[2];
                }
            }
        }
        if current != previous {
            skyline.push([xf, current]);
            previous = current;
        }
        x += 1;
    }
    skyline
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

fn same(actual: &[[f64; 2]], expected: &[[f64; 2]]) -> bool {
    actual == expected
}

fn show(points: &[[f64; 2]]) -> String {
    let mut sb = String::from("[");
    for i in 0..points.len() {
        if i > 0 {
            sb.push_str(", ");
        }
        sb.push_str(&format!("{} -> {}", fmt(points[i][0]), fmt(points[i][1])));
    }
    sb.push(']');
    sb
}

fn fmt(v: f64) -> String {
    if v == v.round() {
        format!("{}", v as i64)
    } else {
        format!("{}", v)
    }
}

fn b(values: &[f64]) -> Vec<[f64; 3]> {
    let mut result: Vec<[f64; 3]> = Vec::new();
    for i in 0..values.len() / 3 {
        result.push([values[3 * i], values[3 * i + 1], values[3 * i + 2]]);
    }
    result
}

fn p(values: &[f64]) -> Vec<[f64; 2]> {
    let mut result: Vec<[f64; 2]> = Vec::new();
    for i in 0..values.len() / 2 {
        result.push([values[2 * i], values[2 * i + 1]]);
    }
    result
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_buildings = b(&[0.0, 15.0, 3.0, 4.0, 11.0, 5.0, 19.0, 23.0, 4.0]);
    let prompt_expected = p(&[0.0, 3.0, 4.0, 5.0, 11.0, 3.0, 15.0, 0.0, 19.0, 4.0, 23.0, 0.0]);
    let mut result = get_skyline(&prompt_buildings).unwrap();
    t.check(
        1,
        same(&result, &prompt_expected),
        &format!("prompt example | Expected: {}, Got: {}", show(&prompt_expected), show(&result)),
    );

    let test_cases: Vec<(&str, Vec<[f64; 3]>, Vec<[f64; 2]>)> = vec![
        ("no buildings", b(&[]), p(&[])),
        ("one building", b(&[2.0, 9.0, 6.0]), p(&[2.0, 6.0, 9.0, 0.0])),
        (
            "touching buildings of equal height merge",
            b(&[0.0, 3.0, 5.0, 3.0, 6.0, 5.0]),
            p(&[0.0, 5.0, 6.0, 0.0]),
        ),
        (
            "touching buildings of different height",
            b(&[0.0, 3.0, 5.0, 3.0, 6.0, 2.0]),
            p(&[0.0, 5.0, 3.0, 2.0, 6.0, 0.0]),
        ),
        (
            "same start, different heights",
            b(&[0.0, 4.0, 2.0, 0.0, 4.0, 7.0]),
            p(&[0.0, 7.0, 4.0, 0.0]),
        ),
        (
            "a tall building hides a short one entirely",
            b(&[0.0, 10.0, 9.0, 2.0, 5.0, 3.0]),
            p(&[0.0, 9.0, 10.0, 0.0]),
        ),
        (
            "overlapping with the shorter one ending later",
            b(&[0.0, 6.0, 4.0, 2.0, 9.0, 2.0]),
            p(&[0.0, 4.0, 6.0, 2.0, 9.0, 0.0]),
        ),
        (
            "tall building ends exactly where a short one starts",
            b(&[0.0, 5.0, 8.0, 5.0, 9.0, 1.0]),
            p(&[0.0, 8.0, 5.0, 1.0, 9.0, 0.0]),
        ),
        (
            "gap between buildings",
            b(&[0.0, 2.0, 3.0, 5.0, 7.0, 3.0]),
            p(&[0.0, 3.0, 2.0, 0.0, 5.0, 3.0, 7.0, 0.0]),
        ),
        (
            "a short building outlasts a tall one inside it",
            b(&[0.0, 8.0, 2.0, 3.0, 5.0, 6.0]),
            p(&[0.0, 2.0, 3.0, 6.0, 5.0, 2.0, 8.0, 0.0]),
        ),
        (
            "floating-point coordinates",
            b(&[0.5, 2.5, 1.0, 1.5, 3.5, 2.0]),
            p(&[0.5, 1.0, 1.5, 2.0, 3.5, 0.0]),
        ),
        (
            "unsorted input",
            b(&[19.0, 23.0, 4.0, 4.0, 11.0, 5.0, 0.0, 15.0, 3.0]),
            prompt_expected.clone(),
        ),
    ];
    let mut number: u32 = 1;
    for (name, input, expected) in test_cases.iter() {
        number += 1;
        result = get_skyline(input).unwrap();
        t.check(
            number,
            same(&result, expected),
            &format!("{} | Expected: {}, Got: {}", name, show(expected), show(&result)),
        );
    }

    number += 1;
    let mut errors: Vec<String> = Vec::new();
    let invalid: Vec<[f64; 3]> = vec![
        [3.0, 3.0, 5.0],
        [4.0, 2.0, 5.0],
        [0.0, 5.0, 0.0],
        [0.0, 5.0, -1.0],
        [0.0, 5.0, f64::NAN],
        [f64::NAN, 5.0, 1.0],
    ];
    for &bad_building in invalid.iter() {
        if get_skyline(&[bad_building]).is_ok() {
            errors.push(format!("{:?}", bad_building));
        }
    }
    t.check(
        number,
        errors.is_empty(),
        &format!(
            "empty or inverted spans and non-positive (or NaN) heights return an error (IllegalArgumentException) | Accepted: {:?}",
            errors
        ),
    );

    number += 1;
    let original = b(&[0.0, 15.0, 3.0, 4.0, 11.0, 5.0]);
    let snapshot: Vec<[f64; 3]> = original.clone();
    let _ = get_skyline(&original);
    t.check(number, original == snapshot, "the input array is not modified");

    number += 1;
    let mut rng = Rng(108);
    let mut bad: i32 = 0;
    for _round in 0..1000 {
        let n = rng.next_int(9);
        let mut data: Vec<[f64; 3]> = Vec::new();
        for _i in 0..n {
            let left = rng.next_int(13);
            let width = 1 + rng.next_int(8);
            let height = 1 + rng.next_int(6);
            data.push([left as f64, (left + width) as f64, height as f64]);
        }
        let fast = get_skyline(&data).unwrap();
        let slow = get_skyline_by_columns(&data);
        if fast != slow {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("1000 seeded random city blocks match the column-by-column oracle | Mismatches: {}", bad),
    );

    number += 1;
    let mut big: Vec<[f64; 3]> = Vec::new();
    for i in 0..20_000i64 {
        big.push([i as f64, (i + 5) as f64, ((i * 7919) % 100 + 1) as f64]);
    }
    result = get_skyline(&big).unwrap();
    let mut ok = result[result.len() - 1][1] == 0.0;
    for i in 0..result.len() - 1 {
        ok = ok && result[i][1] != result[i + 1][1] && result[i][0] < result[i + 1][0];
    }
    t.check(
        number,
        ok,
        "20000 overlapping buildings: x strictly increasing, consecutive heights differ, ends at ground level",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
