// This problem was asked by Google.
//
// Given a set of points (x, y) on a 2D cartesian plane, find the two closest
// points. For example, given the points [(1, 1), (-1, -1), (3, 4), (6, 1),
// (-1, -6), (-4, -3)], return [(-1, -1), (1, 1)]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::fmt;

/// A point with integer coordinates; natural order is by x, then by y (like Python tuples).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct Point {
    pub x: i64,
    pub y: i64,
}

impl fmt::Display for Point {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "({}, {})", self.x, self.y)
    }
}

fn overflow() -> String {
    "arithmetic overflow".to_string()
}

fn mul_exact(a: i64, b: i64) -> Result<i64, String> {
    a.checked_mul(b).ok_or_else(overflow)
}

/// Squared distance, computed with exact arithmetic (overflow returns Err, like Java's ArithmeticException).
fn squared(p: &Point, q: &Point) -> Result<i64, String> {
    let dx = p.x.checked_sub(q.x).ok_or_else(overflow)?;
    let dy = p.y.checked_sub(q.y).ok_or_else(overflow)?;
    let dxx = mul_exact(dx, dx)?;
    let dyy = mul_exact(dy, dy)?;
    dxx.checked_add(dyy).ok_or_else(overflow)
}

/// Result of solving a range: best squared distance, the pair, and the range's points sorted by y.
struct Solution {
    best: i64,
    p: Point,
    q: Point,
    by_y: Vec<Point>,
}

fn cmp_y_then_x(a: &Point, b: &Point) -> Ordering {
    a.y.cmp(&b.y).then(a.x.cmp(&b.x))
}

/// Divide and conquer. Sort by x, split into a left and right half, and find the closest pair inside each half
/// recursively. The best pair could still straddle the dividing line, but only points within delta (the best
/// distance so far) of the line can take part, and when those are listed by y, each only needs comparing with
/// the next few (at most 7) points above it, since that many points fit in a delta x 2*delta box with all
/// pairwise distances at least delta. So the merge step is linear and the whole algorithm O(n log n), against
/// O(n^2) for trying every pair.
///
/// Distances are compared squared, so integer coordinates stay exact (computed with checked arithmetic:
/// coordinates within +-1.5e9 are always safe in an i64). Returns the pair as [p, q] with p <= q (the prompt's
/// example gives [(-1, -1), (1, 1)]); when several pairs tie, one of them is returned. Duplicate points are
/// distance 0 apart and are returned if present. At least two points are needed (Err otherwise). The input
/// slice is not modified.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn closest_pair(points: &[Point]) -> Result<[Point; 2], String> {
    if points.len() < 2 {
        return Err("need at least two points".to_string());
    }
    let mut by_x: Vec<Point> = points.to_vec();
    by_x.sort();
    let result = solve(&by_x, 0, by_x.len())?;
    let mut pair: [Point; 2] = [result.p, result.q];
    pair.sort();
    Ok(pair)
}

fn solve(by_x: &[Point], lo: usize, hi: usize) -> Result<Solution, String> {
    if hi - lo <= 3 {
        let mut chunk: Vec<Point> = by_x[lo..hi].to_vec();
        let mut best: i64 = i64::MAX;
        let mut bp: Option<Point> = None;
        let mut bq: Option<Point> = None;
        for i in 0..chunk.len() {
            for j in (i + 1)..chunk.len() {
                let d = squared(&chunk[i], &chunk[j])?;
                if bp.is_none() || d < best {
                    best = d;
                    bp = Some(chunk[i]);
                    bq = Some(chunk[j]);
                }
            }
        }
        chunk.sort_by(|a, b| cmp_y_then_x(a, b));
        return match (bp, bq) {
            (Some(p), Some(q)) => Ok(Solution { best, p, q, by_y: chunk }),
            _ => Err("need at least two points".to_string()),
        };
    }
    let mid = (lo + hi) / 2;
    let line: i64 = by_x[mid].x;
    let left = solve(by_x, lo, mid)?;
    let right = solve(by_x, mid, hi)?;
    let mut best: i64;
    let mut p: Point;
    let mut q: Point;
    if left.best <= right.best {
        best = left.best;
        p = left.p;
        q = left.q;
    } else {
        best = right.best;
        p = right.p;
        q = right.q;
    }
    let y_left: &Vec<Point> = &left.by_y;
    let y_right: &Vec<Point> = &right.by_y;
    let mut merged: Vec<Point> = Vec::with_capacity(y_left.len() + y_right.len()); // merge the two halves by y
    let mut i: usize = 0;
    let mut j: usize = 0;
    while i < y_left.len() && j < y_right.len() {
        if cmp_y_then_x(&y_left[i], &y_right[j]) != Ordering::Greater {
            merged.push(y_left[i]);
            i += 1;
        } else {
            merged.push(y_right[j]);
            j += 1;
        }
    }
    merged.extend_from_slice(&y_left[i..]);
    merged.extend_from_slice(&y_right[j..]);

    let mut strip: Vec<Point> = Vec::new();
    for point in merged.iter() {
        let dx = point.x - line;
        if mul_exact(dx, dx)? < best {
            strip.push(*point);
        }
    }
    for a in 0..strip.len() {
        for b in (a + 1)..strip.len() {
            let dy = strip[b].y - strip[a].y;
            if mul_exact(dy, dy)? >= best {
                break;
            }
            let d = squared(&strip[a], &strip[b])?;
            if d < best {
                best = d;
                p = strip[a];
                q = strip[b];
            }
        }
    }
    Ok(Solution { best, p, q, by_y: merged })
}

/// Independent oracle: the smallest squared distance over every pair.
pub fn closest_distance_by_brute_force(points: &[Point]) -> Result<i64, String> {
    let mut best: i64 = i64::MAX;
    for i in 0..points.len() {
        for j in (i + 1)..points.len() {
            let d = squared(&points[i], &points[j])?;
            if d < best {
                best = d;
            }
        }
    }
    Ok(best)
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

/// Small deterministic generator (splitmix64) standing in for java.util.Random.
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

    /// Uniform-ish integer in [0, bound).
    fn next_int(&mut self, bound: i64) -> i64 {
        ((self.next_u64() >> 1) % (bound as u64)) as i64
    }
}

fn pts(coordinates: &[i64]) -> Vec<Point> {
    let mut list: Vec<Point> = Vec::new();
    let mut i = 0;
    while i + 1 < coordinates.len() {
        list.push(Point { x: coordinates[i], y: coordinates[i + 1] });
        i += 2;
    }
    list
}

fn pt(x: i64, y: i64) -> Point {
    Point { x, y }
}

fn count(list: &[Point], p: &Point) -> usize {
    let mut c = 0;
    for item in list.iter() {
        if item == p {
            c += 1;
        }
    }
    c
}

fn pair_str(pair: &[Point; 2]) -> String {
    format!("[{}, {}]", pair[0], pair[1])
}

fn main() {
    let mut t = Tester { failures: 0 };

    let points: Vec<Point> = pts(&[1, 1, -1, -1, 3, 4, 6, 1, -1, -6, -4, -3]);
    let result = closest_pair(&points).unwrap();
    t.check(
        1,
        result == [pt(-1, -1), pt(1, 1)],
        &format!("prompt example | Expected: [(-1, -1), (1, 1)], Got: {}", pair_str(&result)),
    );

    t.check(
        2,
        closest_pair(&pts(&[0, 0, 3, 4])).unwrap() == [pt(0, 0), pt(3, 4)],
        "exactly two points",
    );
    t.check(
        3,
        closest_pair(&pts(&[2, 2, 9, 9, 2, 2, 0, 5])).unwrap() == [pt(2, 2), pt(2, 2)],
        "duplicate points are at distance 0",
    );

    let result = closest_pair(&pts(&[0, 0, 10, 0, 5, 1, 5, -1, 20, 20])).unwrap();
    t.check(
        4,
        result == [pt(5, -1), pt(5, 1)],
        &format!("a close pair that straddles the middle | Got: {}", pair_str(&result)),
    );

    let mut errors = 0;
    let bads: Vec<Vec<Point>> = vec![pts(&[]), pts(&[1, 1])];
    for bad in bads.iter() {
        if closest_pair(bad).is_ok() {
            errors += 1;
        }
    }
    t.check(5, errors == 0, "fewer than two points returns an error (IllegalArgumentException in Java)");

    let original: Vec<Point> = points.clone();
    closest_pair(&points).unwrap();
    closest_pair(&points[..]).unwrap(); // a shared read-only slice works too
    t.check(6, points == original, "the input list is not reordered (a read-only slice works too)");

    let mut rng = Rng::new(147);
    let mut bad_count = 0;
    let spans: [i64; 3] = [3, 10, 1000];
    for _round in 0..1500 {
        let span: i64 = spans[rng.next_int(spans.len() as i64) as usize];
        let mut list: Vec<Point> = Vec::new();
        let size = 2 + rng.next_int(39) as usize;
        for _i in 0..size {
            let x = rng.next_int(2 * span + 1) - span;
            let y = rng.next_int(2 * span + 1) - span;
            list.push(Point { x, y });
        }
        let pair = closest_pair(&list).unwrap();
        let p = pair[0];
        let q = pair[1];
        let dx = p.x - q.x;
        let dy = p.y - q.y;
        let brute = closest_distance_by_brute_force(&list).unwrap();
        if dx * dx + dy * dy != brute
            || count(&list, &p) < 1
            || count(&list, &q) < 1
            || (p == q && count(&list, &p) < 2)
        {
            bad_count += 1;
        }
    }
    t.check(
        7,
        bad_count == 0,
        &format!(
            "1500 seeded random point sets: the pair returned is at the true minimum distance and really comes from the input (dense and sparse sets) | Bad: {}",
            bad_count
        ),
    );

    let n = 50_000;
    let mut big: Vec<Point> = Vec::new();
    for _i in 0..n {
        let x = rng.next_int(2_000_000_001) - 1_000_000_000;
        let y = rng.next_int(2_000_000_001) - 1_000_000_000;
        big.push(Point { x, y });
    }
    let pair = closest_pair(&big).unwrap();
    let mut sample: Vec<Point> = big.clone();
    sample.sort();
    let mut neighbour_best: i64 = i64::MAX;
    for i in 0..(sample.len() - 1) {
        let d = squared(&sample[i], &sample[i + 1]).unwrap();
        if d < neighbour_best {
            neighbour_best = d;
        }
    }
    t.check(
        8,
        squared(&pair[0], &pair[1]).unwrap() <= neighbour_best,
        "50000 points in O(n log n): never worse than the best of the x-sorted neighbours",
    );

    let mut line: Vec<Point> = Vec::new();
    for i in 0..30_000i64 {
        line.push(Point { x: i * 7919 % 100_003, y: 5 });
    }
    let pair = closest_pair(&line).unwrap();
    let mut xs: Vec<i64> = Vec::new();
    for p in line.iter() {
        xs.push(p.x);
    }
    xs.sort();
    let mut smallest_gap: i64 = i64::MAX; // on a line the closest pair is adjacent in order
    for i in 0..(xs.len() - 1) {
        let gap = xs[i + 1] - xs[i];
        if gap < smallest_gap {
            smallest_gap = gap;
        }
    }
    t.check(
        9,
        (pair[0].x - pair[1].x).abs() == smallest_gap,
        &format!(
            "30000 collinear points (every strip point shares a y): the smallest gap {} is found",
            smallest_gap
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
