// This problem was asked by Google.
//
// Given two rectangles on a 2D graph, return the area of their
// intersection. If the rectangles don't intersect, return 0.
//
// For example, given the following rectangles:
//
// {
//     "top_left": (1, 4),
//     "dimensions": (3, 3) # width, height
// }
//
// and
//
// {
//     "top_left": (0, 5),
//     "dimensions": (4, 3) # width, height
// }
//
// return 6.
//
// (In Rust a rectangle is `Rect { x, y, width, height }`, where (x, y) is the top_left corner.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// A rectangle given by its top-left corner (x, y) and its dimensions; y grows upward.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Rect {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

/// [left, bottom, right, top]; y grows upward, so height extends *down* from the top-left corner.
fn bounds(rect: &Rect) -> Result<[f64; 4], String> {
    if rect.width.is_nan() || rect.height.is_nan() || rect.x.is_nan() || rect.y.is_nan() {
        return Err("rectangle values must not be NaN".to_string());
    }
    if rect.width < 0.0 || rect.height < 0.0 {
        return Err("dimensions must be non-negative".to_string());
    }
    Ok([rect.x, rect.y - rect.height, rect.x + rect.width, rect.y])
}

/// Two axis-aligned rectangles intersect in another axis-aligned rectangle (or nothing). Along each axis the
/// overlap is min(right edges) - max(left edges); if either overlap is zero or negative, the rectangles are
/// disjoint or only touch along an edge or corner, and the area is 0. Otherwise the area is width * height of
/// the overlap.
///
/// Rectangles are given with y increasing upward, as in the prompt's example. Negative dimensions (or NaN
/// values) return `Err` (Java: IllegalArgumentException).
///
/// Time Complexity: O(1)
/// Space Complexity: O(1)
pub fn intersection_area(a: &Rect, b: &Rect) -> Result<f64, String> {
    let box_a: [f64; 4] = bounds(a)?;
    let box_b: [f64; 4] = bounds(b)?;

    let overlap_width: f64 = box_a[2].min(box_b[2]) - box_a[0].max(box_b[0]);
    let overlap_height: f64 = box_a[3].min(box_b[3]) - box_a[1].max(box_b[1]);
    if overlap_width <= 0.0 || overlap_height <= 0.0 {
        return Ok(0.0);
    }
    Ok(overlap_width * overlap_height)
}

/// Independent oracle for integer rectangles: count the unit cells covered by both.
pub fn intersection_area_by_cells(a: &Rect, b: &Rect) -> Result<i64, String> {
    let cells_a: HashSet<(i64, i64)> = cells(a)?;
    let cells_b: HashSet<(i64, i64)> = cells(b)?;
    let mut count: i64 = 0;
    for cell in cells_a.iter() {
        if cells_b.contains(cell) {
            count += 1;
        }
    }
    Ok(count)
}

fn cells(rect: &Rect) -> Result<HashSet<(i64, i64)>, String> {
    let bx: [f64; 4] = bounds(rect)?;
    if bx[0] != bx[0].round() || bx[1] != bx[1].round() || bx[2] != bx[2].round() || bx[3] != bx[3].round() {
        return Err("the cell oracle needs integer rectangles".to_string());
    }
    let mut result: HashSet<(i64, i64)> = HashSet::new();
    let mut x: i64 = bx[0] as i64;
    while x < bx[2] as i64 {
        let mut y: i64 = bx[1] as i64;
        while y < bx[3] as i64 {
            result.insert((x, y));
            y += 1;
        }
        x += 1;
    }
    Ok(result)
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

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

fn rect(x: f64, y: f64, w: f64, h: f64) -> Rect {
    Rect { x: x, y: y, width: w, height: h }
}

/// Area for inputs that are expected to be valid (an Err shows up as -1 and fails the check).
fn area(a: &Rect, b: &Rect) -> f64 {
    intersection_area(a, b).unwrap_or(-1.0)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let a: Rect = rect(1.0, 4.0, 3.0, 3.0);
    let b: Rect = rect(0.0, 5.0, 4.0, 3.0);
    let mut result: f64 = area(&a, &b);
    t.check(1, result == 6.0, &format!("prompt example | Expected: 6, Got: {:?}", result));
    t.check(2, area(&b, &a) == 6.0, "argument order does not matter");

    result = area(&rect(0.0, 2.0, 2.0, 2.0), &rect(5.0, 9.0, 1.0, 1.0));
    t.check(3, result == 0.0, &format!("far apart | Expected: 0, Got: {:?}", result));

    result = area(&rect(0.0, 2.0, 2.0, 2.0), &rect(2.0, 2.0, 2.0, 2.0));
    t.check(4, result == 0.0, &format!("sharing only an edge | Expected: 0, Got: {:?}", result));

    result = area(&rect(0.0, 2.0, 2.0, 2.0), &rect(2.0, 4.0, 2.0, 2.0));
    t.check(5, result == 0.0, &format!("touching at a corner | Expected: 0, Got: {:?}", result));

    result = area(&rect(0.0, 10.0, 10.0, 10.0), &rect(2.0, 8.0, 3.0, 2.0));
    t.check(
        6,
        result == 6.0,
        &format!("one fully inside the other: area of the inner one | Expected: 6, Got: {:?}", result),
    );

    result = area(&rect(3.0, 3.0, 4.0, 2.0), &rect(3.0, 3.0, 4.0, 2.0));
    t.check(7, result == 8.0, &format!("identical rectangles | Expected: 8, Got: {:?}", result));

    result = area(&rect(0.0, 1.5, 2.5, 1.5), &rect(1.0, 2.0, 3.0, 1.0));
    t.check(
        8,
        (result - 0.75).abs() < 1e-9,
        &format!("non-integer sizes | Expected: 0.75, Got: {:?}", result),
    );

    let mut threw: bool = intersection_area(&rect(0.0, 0.0, -1.0, 2.0), &a).is_err();
    t.check(9, threw, "negative width returns an error (Java: IllegalArgumentException)");

    let mut rng = Rng(3);
    let mut mismatches: i32 = 0;
    for _round in 0..500 {
        let x1: f64 = (rng.next_int(9) - 4) as f64;
        let y1: f64 = (rng.next_int(9) - 4) as f64;
        let w1: f64 = rng.next_int(6) as f64;
        let h1: f64 = rng.next_int(6) as f64;
        let r1: Rect = rect(x1, y1, w1, h1);
        let x2: f64 = (rng.next_int(9) - 4) as f64;
        let y2: f64 = (rng.next_int(9) - 4) as f64;
        let w2: f64 = rng.next_int(6) as f64;
        let h2: f64 = rng.next_int(6) as f64;
        let r2: Rect = rect(x2, y2, w2, h2);
        let fast: Result<f64, String> = intersection_area(&r1, &r2);
        let slow: Result<i64, String> = intersection_area_by_cells(&r1, &r2);
        match (fast, slow) {
            (Ok(f), Ok(s)) => {
                if f != s as f64 {
                    mismatches += 1;
                }
            }
            _ => {
                mismatches += 1;
            }
        }
    }
    t.check(
        10,
        mismatches == 0,
        &format!("500 seeded random integer pairs match the unit-cell count | Mismatches: {}", mismatches),
    );

    threw = intersection_area(&rect(0.0, 0.0, f64::NAN, 2.0), &a).is_err();
    t.check(11, threw, "a NaN dimension returns an error (Java: IllegalArgumentException)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
