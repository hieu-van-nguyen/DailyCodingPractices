// This problem was asked by Google.
//
// You are given given a list of rectangles represented by min and max x-
// and y-coordinates. Compute whether or not a pair of rectangles overlap
// each other. If one rectangle completely covers another, it is considered
// overlapping.
//
// For example, given the following rectangles:
//
// {
//     "top_left": (1, 4),
//     "dimensions": (3, 3) # width, height
// },
// {
//     "top_left": (-1, 3),
//     "dimensions": (2, 1)
// },
// {
//     "top_left": (0, 5),
//     "dimensions": (4, 3)
// }
//
// return true as the first and third rectangle overlap each other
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

/// True if the two [left, bottom, right, top] boxes share positive area.
fn overlap(a: &[f64; 4], b: &[f64; 4]) -> bool {
    a[2].min(b[2]) - a[0].max(b[0]) > 0.0 && a[3].min(b[3]) - a[1].max(b[1]) > 0.0
}

/// Every pair (i, j), i < j, of rectangles that overlap. Checks all pairs directly.
///
/// Overlap means a region of positive area in common, which includes one rectangle covering another.
/// Rectangles that merely touch along an edge or corner (such as the prompt's first and second rectangles,
/// which meet at x = 1) do not overlap, and rectangles with zero width or height can't overlap anything.
/// Negative dimensions or NaN values return `Err`.
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(k) for k overlapping pairs
pub fn overlapping_pairs(rects: &[Rect]) -> Result<Vec<(usize, usize)>, String> {
    let mut boxes: Vec<[f64; 4]> = Vec::new();
    for r in rects.iter() {
        boxes.push(bounds(r)?);
    }
    let mut pairs: Vec<(usize, usize)> = Vec::new();
    for i in 0..boxes.len() {
        for j in (i + 1)..boxes.len() {
            if overlap(&boxes[i], &boxes[j]) {
                pairs.push((i, j));
            }
        }
    }
    Ok(pairs)
}

#[derive(Debug, Clone, Copy)]
struct Entry {
    bounds: [f64; 4],
    index: usize,
}

/// Returns indices (i, j), i < j, of some overlapping pair, or None.
///
/// Sweep over x: process rectangles by increasing left edge and keep an `active` list of those whose
/// right edge is still beyond the current left edge. Anything else can't reach the current rectangle, so only
/// active rectangles need a y-range comparison, and the first hit ends the search. Worst case (everything
/// active, nothing overlapping in y) is still O(n^2), but typical inputs prune heavily.
///
/// Time Complexity: O(n log n) to sort, plus O(n * active)
/// Space Complexity: O(n)
pub fn find_overlapping_pair(rects: &[Rect]) -> Result<Option<(usize, usize)>, String> {
    let mut boxes: Vec<Entry> = Vec::new();
    for i in 0..rects.len() {
        let bx: [f64; 4] = bounds(&rects[i])?;
        if bx[2] > bx[0] && bx[3] > bx[1] {
            // skip zero-area
            boxes.push(Entry { bounds: bx, index: i });
        }
    }
    boxes.sort_by(|p, q| p.bounds[0].partial_cmp(&q.bounds[0]).unwrap());

    let mut active: Vec<Entry> = Vec::new();
    for entry in boxes.iter() {
        let mut still_active: Vec<Entry> = Vec::new();
        for e in active.iter() {
            if e.bounds[2] > entry.bounds[0] {
                still_active.push(*e);
            }
        }
        active = still_active;
        for other in active.iter() {
            if overlap(&entry.bounds, &other.bounds) {
                let lo: usize = if entry.index < other.index { entry.index } else { other.index };
                let hi: usize = if entry.index > other.index { entry.index } else { other.index };
                return Ok(Some((lo, hi)));
            }
        }
        active.push(*entry);
    }
    Ok(None)
}

pub fn has_overlap(rects: &[Rect]) -> Result<bool, String> {
    let found: Option<(usize, usize)> = find_overlapping_pair(rects)?;
    Ok(found.is_some())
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

fn show(pairs: &[(usize, usize)]) -> String {
    let mut s: String = String::from("[");
    for (k, p) in pairs.iter().enumerate() {
        if k > 0 {
            s.push_str(", ");
        }
        s.push_str(&format!("({}, {})", p.0, p.1));
    }
    s.push_str("]");
    s
}

fn cells(r: &Rect) -> HashSet<(i64, i64)> {
    let bx: [f64; 4] = bounds(r).unwrap();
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
    result
}

fn cells_intersect(r1: &Rect, r2: &Rect) -> bool {
    let other: HashSet<(i64, i64)> = cells(r2);
    for cell in cells(r1).iter() {
        if other.contains(cell) {
            return true;
        }
    }
    false
}

/// Overlap test for inputs that are expected to be valid (an Err counts as "no overlap").
fn overlaps(rects: &[Rect]) -> bool {
    has_overlap(rects).unwrap_or(false)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt: Vec<Rect> = vec![rect(1.0, 4.0, 3.0, 3.0), rect(-1.0, 3.0, 2.0, 1.0), rect(0.0, 5.0, 4.0, 3.0)];
    t.check(1, has_overlap(&prompt) == Ok(true), "prompt example | Expected: true");

    // Hand-checked: rect 1 spans x[1,4] y[1,4]; rect 2 x[-1,1] y[2,3];
    // rect 3 x[0,4] y[2,5]. Rects 1 and 3 overlap, and so do 2 and 3
    // (x[0,1] by y[2,3]); 1 and 2 only touch along x = 1.
    let pairs: Vec<(usize, usize)> = overlapping_pairs(&prompt).unwrap_or(Vec::new());
    t.check(
        2,
        pairs == vec![(0, 2), (1, 2)],
        &format!("all overlapping pairs | Expected: [(0, 2), (1, 2)], Got: {}", show(&pairs)),
    );

    let pair: Option<(usize, usize)> = find_overlapping_pair(&prompt).unwrap_or(None);
    t.check(
        3,
        pair == Some((0, 2)) || pair == Some((1, 2)),
        &format!("the sweep returns a genuinely overlapping pair | Got: {:?}", pair),
    );

    t.check(4, !overlaps(&prompt[0..2]), "rectangles that only touch do not overlap | Expected: false");
    t.check(
        5,
        overlaps(&[rect(0.0, 10.0, 10.0, 10.0), rect(2.0, 8.0, 3.0, 2.0)]),
        "one completely covers another | Expected: true",
    );
    t.check(
        6,
        has_overlap(&[rect(0.0, 2.0, 2.0, 2.0), rect(5.0, 9.0, 1.0, 1.0)]) == Ok(false),
        "far apart | Expected: false",
    );
    let empty: Vec<Rect> = Vec::new();
    t.check(
        7,
        has_overlap(&empty) == Ok(false) && has_overlap(&[rect(0.0, 1.0, 1.0, 1.0)]) == Ok(false),
        "fewer than two rectangles | Expected: false",
    );
    t.check(
        8,
        has_overlap(&[rect(0.0, 5.0, 5.0, 5.0), rect(2.0, 3.0, 0.0, 2.0)]) == Ok(false),
        "a zero-width rectangle has no area to overlap | Expected: false",
    );

    // x ranges overlap but y ranges don't: the sweep must still check y.
    t.check(
        9,
        has_overlap(&[rect(0.0, 2.0, 5.0, 2.0), rect(1.0, 10.0, 5.0, 2.0)]) == Ok(false),
        "x ranges overlap, y ranges do not | Expected: false",
    );

    let mut rng = Rng(21);
    let mut mismatches: i32 = 0;
    for _round in 0..500 {
        let mut rects: Vec<Rect> = Vec::new();
        let count: i32 = rng.next_int(6);
        for _i in 0..count {
            let x: f64 = (rng.next_int(7) - 3) as f64;
            let y: f64 = (rng.next_int(7) - 3) as f64;
            let w: f64 = rng.next_int(5) as f64;
            let h: f64 = rng.next_int(5) as f64;
            rects.push(rect(x, y, w, h));
        }
        let mut expected: bool = false;
        for i in 0..rects.len() {
            for j in (i + 1)..rects.len() {
                if cells_intersect(&rects[i], &rects[j]) {
                    expected = true;
                }
            }
        }
        let found: Option<(usize, usize)> = find_overlapping_pair(&rects).unwrap_or(None);
        let valid_pair: bool = match found {
            None => true,
            Some((fi, fj)) => fi < fj && cells_intersect(&rects[fi], &rects[fj]),
        };
        if found.is_some() != expected || !valid_pair {
            mismatches += 1;
        }
    }
    t.check(
        10,
        mismatches == 0,
        &format!(
            "500 seeded random sets match a unit-cell oracle, and any returned pair truly overlaps | Mismatches: {}",
            mismatches
        ),
    );

    let threw: bool = has_overlap(&[rect(0.0, 0.0, -1.0, 1.0), rect(0.0, 0.0, 1.0, 1.0)]).is_err();
    t.check(11, threw, "negative dimensions return an error (Java: IllegalArgumentException)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
