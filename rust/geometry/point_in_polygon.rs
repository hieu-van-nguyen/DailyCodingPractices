// This problem was asked by Nvidia.
//
// You are given a list of N points (x1, y1), (x2, y2), ..., (xN, yN)
// representing a polygon. You can assume these points are given in order;
// that is, you can construct the polygon by connecting point 1 to point 2,
// point 2 to point 3, and so on, finally looping around to connect point N
// to point 1.
//
// Determine if a new point p lies inside this polygon. (If p is on the
// boundary of the polygon, you should return False)
//
// (In Rust a point is a [f64; 2] {x, y} and a polygon is a slice of such points; "False" is false.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::collections::HashSet;

// ---------------------------------------------------------------------------
// Minimal signed big integer (sign + magnitude over u32 limbs, little endian).
// Replaces Java's BigDecimal: every finite f64 is m * 2^e exactly, so after
// scaling all coordinates by one common power of two they are plain integers
// and every product / difference below is exact.
// ---------------------------------------------------------------------------

#[derive(Clone, Debug)]
struct Big {
    neg: bool,
    mag: Vec<u32>,
}

fn trim_mag(mag: &mut Vec<u32>) {
    while !mag.is_empty() && mag[mag.len() - 1] == 0 {
        mag.pop();
    }
}

fn cmp_mag(a: &[u32], b: &[u32]) -> Ordering {
    if a.len() != b.len() {
        return a.len().cmp(&b.len());
    }
    let mut i: usize = a.len();
    while i > 0 {
        i -= 1;
        if a[i] != b[i] {
            return a[i].cmp(&b[i]);
        }
    }
    Ordering::Equal
}

fn add_mag(a: &[u32], b: &[u32]) -> Vec<u32> {
    let n: usize = if a.len() > b.len() { a.len() } else { b.len() };
    let mut out: Vec<u32> = Vec::with_capacity(n + 1);
    let mut carry: u64 = 0;
    for i in 0..n {
        let x: u64 = if i < a.len() { a[i] as u64 } else { 0 };
        let y: u64 = if i < b.len() { b[i] as u64 } else { 0 };
        let s: u64 = x + y + carry;
        out.push((s & 0xFFFF_FFFF) as u32);
        carry = s >> 32;
    }
    if carry > 0 {
        out.push(carry as u32);
    }
    trim_mag(&mut out);
    out
}

// Requires a >= b.
fn sub_mag(a: &[u32], b: &[u32]) -> Vec<u32> {
    let mut out: Vec<u32> = Vec::with_capacity(a.len());
    let mut borrow: i64 = 0;
    for i in 0..a.len() {
        let x: i64 = a[i] as i64;
        let y: i64 = if i < b.len() { b[i] as i64 } else { 0 };
        let mut d: i64 = x - y - borrow;
        if d < 0 {
            d += 1i64 << 32;
            borrow = 1;
        } else {
            borrow = 0;
        }
        out.push(d as u32);
    }
    trim_mag(&mut out);
    out
}

fn mul_mag(a: &[u32], b: &[u32]) -> Vec<u32> {
    if a.is_empty() || b.is_empty() {
        return Vec::new();
    }
    let mut out: Vec<u32> = vec![0; a.len() + b.len()];
    for i in 0..a.len() {
        let mut carry: u64 = 0;
        for j in 0..b.len() {
            let cur: u64 = (out[i + j] as u64) + (a[i] as u64) * (b[j] as u64) + carry;
            out[i + j] = (cur & 0xFFFF_FFFF) as u32;
            carry = cur >> 32;
        }
        let mut k: usize = i + b.len();
        while carry > 0 {
            let cur: u64 = (out[k] as u64) + carry;
            out[k] = (cur & 0xFFFF_FFFF) as u32;
            carry = cur >> 32;
            k += 1;
        }
    }
    trim_mag(&mut out);
    out
}

fn shl_mag(a: &[u32], bits: usize) -> Vec<u32> {
    if a.is_empty() {
        return Vec::new();
    }
    let limbs: usize = bits / 32;
    let rem: u32 = (bits % 32) as u32;
    let mut out: Vec<u32> = vec![0; limbs];
    if rem == 0 {
        for x in a.iter() {
            out.push(*x);
        }
    } else {
        let mut carry: u32 = 0;
        for x in a.iter() {
            out.push((*x << rem) | carry);
            carry = *x >> (32 - rem);
        }
        if carry > 0 {
            out.push(carry);
        }
    }
    trim_mag(&mut out);
    out
}

impl Big {
    fn zero() -> Big {
        Big { neg: false, mag: Vec::new() }
    }

    fn from_parts(neg: bool, m: u64, shift: usize) -> Big {
        let mut mag: Vec<u32> = vec![(m & 0xFFFF_FFFF) as u32, (m >> 32) as u32];
        trim_mag(&mut mag);
        let shifted: Vec<u32> = shl_mag(&mag, shift);
        let is_zero: bool = shifted.is_empty();
        Big { neg: neg && !is_zero, mag: shifted }
    }

    fn signum(&self) -> i32 {
        if self.mag.is_empty() {
            0
        } else if self.neg {
            -1
        } else {
            1
        }
    }

    fn negated(&self) -> Big {
        Big { neg: !self.neg && !self.mag.is_empty(), mag: self.mag.clone() }
    }

    fn add(&self, other: &Big) -> Big {
        if self.neg == other.neg {
            let mag: Vec<u32> = add_mag(&self.mag, &other.mag);
            let is_zero: bool = mag.is_empty();
            return Big { neg: self.neg && !is_zero, mag };
        }
        match cmp_mag(&self.mag, &other.mag) {
            Ordering::Equal => Big::zero(),
            Ordering::Greater => {
                let mag: Vec<u32> = sub_mag(&self.mag, &other.mag);
                let is_zero: bool = mag.is_empty();
                Big { neg: self.neg && !is_zero, mag }
            }
            Ordering::Less => {
                let mag: Vec<u32> = sub_mag(&other.mag, &self.mag);
                let is_zero: bool = mag.is_empty();
                Big { neg: other.neg && !is_zero, mag }
            }
        }
    }

    fn sub(&self, other: &Big) -> Big {
        self.add(&other.negated())
    }

    fn mul(&self, other: &Big) -> Big {
        let mag: Vec<u32> = mul_mag(&self.mag, &other.mag);
        let is_zero: bool = mag.is_empty();
        Big { neg: (self.neg != other.neg) && !is_zero, mag }
    }

    fn compare(&self, other: &Big) -> Ordering {
        if self.neg != other.neg {
            return if self.neg { Ordering::Less } else { Ordering::Greater };
        }
        let c: Ordering = cmp_mag(&self.mag, &other.mag);
        if self.neg {
            c.reverse()
        } else {
            c
        }
    }
}

// ---------------------------------------------------------------------------
// Exact conversion of finite doubles.
// ---------------------------------------------------------------------------

struct Pt {
    x: Big,
    y: Big,
}

/// Splits a finite f64 into (negative, odd-or-zero mantissa, exponent) with value = +/- m * 2^e.
fn decompose(x: f64) -> (bool, u64, i32) {
    let bits: u64 = x.to_bits();
    let neg: bool = (bits >> 63) != 0;
    let exp_bits: i32 = ((bits >> 52) & 0x7FF) as i32;
    let frac: u64 = bits & ((1u64 << 52) - 1);
    let mut m: u64;
    let mut e: i32;
    if exp_bits == 0 {
        m = frac;
        e = -1074;
    } else {
        m = frac | (1u64 << 52);
        e = exp_bits - 1075;
    }
    if m == 0 {
        return (false, 0, 0);
    }
    while m % 2 == 0 {
        m /= 2;
        e += 1;
    }
    (neg, m, e)
}

/// Converts the polygon and the point to common-scale big integers (all exact).
fn exact(polygon: &[[f64; 2]], p: [f64; 2]) -> Result<(Vec<Pt>, Pt), String> {
    let mut flat: Vec<f64> = Vec::new();
    for pt in polygon.iter() {
        flat.push(pt[0]);
        flat.push(pt[1]);
    }
    flat.push(p[0]);
    flat.push(p[1]);

    let mut parts: Vec<(bool, u64, i32)> = Vec::new();
    for v in flat.iter() {
        if v.is_nan() || v.is_infinite() {
            return Err("coordinates must be finite numbers".to_string());
        }
        parts.push(decompose(*v));
    }

    let mut min_exp: i32 = 0;
    let mut seen: bool = false;
    for part in parts.iter() {
        if part.1 != 0 {
            if !seen || part.2 < min_exp {
                min_exp = part.2;
                seen = true;
            }
        }
    }

    let mut bigs: Vec<Big> = Vec::new();
    for part in parts.iter() {
        if part.1 == 0 {
            bigs.push(Big::zero());
        } else {
            let shift: usize = (part.2 - min_exp) as usize;
            bigs.push(Big::from_parts(part.0, part.1, shift));
        }
    }

    let n: usize = polygon.len();
    let mut poly: Vec<Pt> = Vec::new();
    for i in 0..n {
        poly.push(Pt { x: bigs[2 * i].clone(), y: bigs[2 * i + 1].clone() });
    }
    let pt: Pt = Pt { x: bigs[2 * n].clone(), y: bigs[2 * n + 1].clone() };
    Ok((poly, pt))
}

/// Ray casting. Shoot a horizontal ray from p towards +x and count the polygon edges it crosses; an odd count
/// means inside. Two details make it robust:
/// - Half-open rule: an edge counts only when exactly one of its ends is strictly above the ray's height
///   ((a.y > p.y) != (b.y > p.y)). A vertex lying exactly on the ray is then counted once or twice
///   consistently, and horizontal edges are never counted.
/// - Exact arithmetic: "is the crossing to the right of p?" is decided by the sign of a cross product, with
///   no division. Python used exact ints/Fractions; here every f64 is converted exactly (mantissa times a
///   power of two, scaled to a common big integer) and all products and differences are exact, so the
///   answers are exact for any finite f64 coordinates (no rounding in the cross product).
///
/// The boundary is checked first and returns false, as the prompt asks (vertices and edge points are on the
/// boundary).
///
/// The polygon may be concave and given clockwise or counter-clockwise. At least 3 points are required
/// (`Err` otherwise, as is any non-finite coordinate).
///
/// Time Complexity: O(n)
/// Space Complexity: O(n) for the exact copies of the coordinates (O(1) beyond that)
pub fn point_strictly_inside(polygon: &[[f64; 2]], p: [f64; 2]) -> Result<bool, String> {
    if polygon.len() < 3 {
        return Err("a polygon needs at least 3 points".to_string());
    }
    let (poly, pt) = exact(polygon, p)?;
    let n: usize = poly.len();

    for i in 0..n {
        if on_segment(&poly[i], &poly[(i + 1) % n], &pt) {
            return Ok(false);
        }
    }

    let mut inside: bool = false;
    for i in 0..n {
        let a: &Pt = &poly[i];
        let b: &Pt = &poly[(i + 1) % n];
        let a_above: bool = a.y.compare(&pt.y) == Ordering::Greater;
        let b_above: bool = b.y.compare(&pt.y) == Ordering::Greater;
        if a_above != b_above {
            let cross: Big = b
                .x
                .sub(&a.x)
                .mul(&pt.y.sub(&a.y))
                .sub(&b.y.sub(&a.y).mul(&pt.x.sub(&a.x)));
            let cross_positive: bool = cross.signum() > 0;
            let goes_up: bool = b.y.compare(&a.y) == Ordering::Greater;
            if cross_positive == goes_up {
                // the crossing lies to the right of p
                inside = !inside;
            }
        }
    }
    Ok(inside)
}

/// min(a, b) <= p <= max(a, b)
fn between(a: &Big, b: &Big, p: &Big) -> bool {
    let a_le_p: bool = a.compare(p) != Ordering::Greater;
    let p_le_b: bool = p.compare(b) != Ordering::Greater;
    let b_le_p: bool = b.compare(p) != Ordering::Greater;
    let p_le_a: bool = p.compare(a) != Ordering::Greater;
    (a_le_p && p_le_b) || (b_le_p && p_le_a)
}

fn on_segment(a: &Pt, b: &Pt, p: &Pt) -> bool {
    let cross: Big = b
        .x
        .sub(&a.x)
        .mul(&p.y.sub(&a.y))
        .sub(&b.y.sub(&a.y).mul(&p.x.sub(&a.x)));
    if cross.signum() != 0 {
        return false; // not on the line through a and b
    }
    between(&a.x, &b.x, &p.x) && between(&a.y, &b.y, &p.y)
}

/// Independent oracle: the winding number (Sunday's version). Walk the edges and add +1 for each upward edge
/// with p on its left, -1 for each downward edge with p on its right; a non-zero total is inside. Boundary
/// points are screened out the same way as above.
pub fn winding_number_inside(polygon: &[[f64; 2]], p: [f64; 2]) -> Result<bool, String> {
    let (poly, pt) = exact(polygon, p)?;
    let n: usize = poly.len();
    for i in 0..n {
        if on_segment(&poly[i], &poly[(i + 1) % n], &pt) {
            return Ok(false);
        }
    }
    let mut winding: i32 = 0;
    for i in 0..n {
        let a: &Pt = &poly[i];
        let b: &Pt = &poly[(i + 1) % n];
        let side: Big = b
            .x
            .sub(&a.x)
            .mul(&pt.y.sub(&a.y))
            .sub(&pt.x.sub(&a.x).mul(&b.y.sub(&a.y)));
        let a_le: bool = a.y.compare(&pt.y) != Ordering::Greater;
        let pt_lt_b: bool = pt.y.compare(&b.y) == Ordering::Less;
        let b_le: bool = b.y.compare(&pt.y) != Ordering::Greater;
        let pt_lt_a: bool = pt.y.compare(&a.y) == Ordering::Less;
        if a_le && pt_lt_b && side.signum() > 0 {
            winding += 1;
        } else if b_le && pt_lt_a && side.signum() < 0 {
            winding -= 1;
        }
    }
    Ok(winding != 0)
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

    fn next_f64(&mut self) -> f64 {
        ((self.next_u64() >> 11) as f64) / ((1u64 << 53) as f64)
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

    let square: Vec<[f64; 2]> = vec![[0.0, 0.0], [4.0, 0.0], [4.0, 4.0], [0.0, 4.0]];
    // A concave "L": the notch is the square from (2, 2) to (4, 4).
    let l_shape: Vec<[f64; 2]> = vec![[0.0, 0.0], [4.0, 0.0], [4.0, 2.0], [2.0, 2.0], [2.0, 4.0], [0.0, 4.0]];
    let reversed_square: Vec<[f64; 2]> = vec![[0.0, 4.0], [4.0, 4.0], [4.0, 0.0], [0.0, 0.0]];
    let triangle: Vec<[f64; 2]> = vec![[0.0, 0.0], [6.0, 0.0], [3.0, 6.0]];
    let unit_square: Vec<[f64; 2]> = vec![[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]];

    let names: Vec<&str> = vec![
        "square: centre",
        "square: outside",
        "square: on an edge",
        "square: on the left edge",
        "square: on a vertex",
        "square: just inside a corner",
        "square: level with the top edge but outside",
        "square: below the polygon, ray misses",
        "L-shape: inside the vertical arm",
        "L-shape: inside the horizontal arm",
        "L-shape: in the notch, outside",
        "L-shape: ray runs along the notch's horizontal edge",
        "L-shape: on the inner corner",
        "L-shape: ray passes through vertices, outside to the left",
        "clockwise square: centre",
        "triangle: inside",
        "triangle: outside, same height as the apex",
        "rational coordinates",
    ];
    // Indices into `shapes`: 0 square, 1 L-shape, 2 clockwise square, 3 triangle, 4 unit square.
    let shapes: Vec<Vec<[f64; 2]>> = vec![square.clone(), l_shape.clone(), reversed_square.clone(), triangle.clone(), unit_square.clone()];
    let polygons: Vec<usize> = vec![0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 3, 3, 4];
    let points: Vec<[f64; 2]> = vec![
        [2.0, 2.0],
        [5.0, 2.0],
        [4.0, 2.0],
        [0.0, 3.0],
        [0.0, 0.0],
        [1.0, 1.0],
        [6.0, 4.0],
        [2.0, -1.0],
        [1.0, 3.0],
        [3.0, 1.0],
        [3.0, 3.0],
        [1.0, 2.0],
        [2.0, 2.0],
        [-1.0, 2.0],
        [2.0, 2.0],
        [3.0, 2.0],
        [7.0, 6.0],
        [0.5, 0.5],
    ];
    let expected: Vec<bool> = vec![
        true, false, false, false, false, true, false, false, true, true, false, true, false, false, true, true,
        false, true,
    ];

    let mut number: u32 = 0;
    for i in 0..names.len() {
        number += 1;
        let result: Result<bool, String> = point_strictly_inside(&shapes[polygons[i]], points[i]);
        t.check(
            number,
            result == Ok(expected[i]),
            &format!(
                "{} ({:?}, {:?}) | Expected: {}, Got: {:?}",
                names[i], points[i][0], points[i][1], expected[i], result
            ),
        );
    }

    number += 1;
    let two_points: Vec<[f64; 2]> = vec![[0.0, 0.0], [1.0, 1.0]];
    let threw: bool = point_strictly_inside(&two_points, [0.0, 0.0]).is_err();
    t.check(number, threw, "fewer than 3 points returns an error (Java: IllegalArgumentException)");

    number += 1;
    let mut rng = Rng(55);
    let mut bad: i32 = 0;
    let mut inside_seen: i32 = 0;
    let mut outside_seen: i32 = 0;
    for _round in 0..300 {
        // A star-shaped (hence simple) polygon: points at increasing angles, random radii.
        let count: usize = (rng.next_int(7) + 3) as usize;
        let mut angles: Vec<f64> = Vec::new();
        for _i in 0..count {
            angles.push(rng.next_f64() * 2.0 * std::f64::consts::PI);
        }
        angles.sort_by(|a, b| a.partial_cmp(b).unwrap());
        let mut polygon: Vec<[f64; 2]> = Vec::new();
        let mut distinct: HashSet<(i64, i64)> = HashSet::new();
        for i in 0..count {
            let r: f64 = (rng.next_int(8) + 2) as f64;
            let px: f64 = (angles[i].cos() * r).round();
            let py: f64 = (angles[i].sin() * r).round();
            polygon.push([px, py]);
            distinct.insert((px as i64, py as i64));
        }
        if distinct.len() < 3 {
            continue;
        }
        for _j in 0..20 {
            let qx: f64 = (rng.next_int(21) - 10) as f64;
            let qy: f64 = (rng.next_int(21) - 10) as f64;
            let point: [f64; 2] = [qx, qy];
            let result: Result<bool, String> = point_strictly_inside(&polygon, point);
            if result == Ok(true) {
                inside_seen += 1;
            } else {
                outside_seen += 1;
            }
            if result != winding_number_inside(&polygon, point) {
                bad += 1;
            }
        }
    }
    let ok: bool = bad == 0 && inside_seen > 100 && outside_seen > 100;
    t.check(
        number,
        ok,
        &format!(
            "random polygons: ray casting equals the winding-number oracle ({} inside, {} outside) | Bad: {}",
            inside_seen, outside_seen, bad
        ),
    );

    number += 1;
    let big: f64 = 1e18;
    let huge: Vec<[f64; 2]> = vec![[0.0, 0.0], [big, 0.0], [big, big], [0.0, big]];
    let mut huge_ok: bool = point_strictly_inside(&huge, [big / 2.0, big / 2.0]) == Ok(true)
        && point_strictly_inside(&huge, [big, big / 2.0]) == Ok(false)
        && point_strictly_inside(&huge, [big + 128.0, big / 2.0]) == Ok(false);
    // A long, nearly flat edge: (5e17, 0.5) lies exactly on it, (1, 0.9) is inside the sliver.
    let sliver: Vec<[f64; 2]> = vec![[0.0, 0.0], [big, 1.0], [0.0, 1.0]];
    let sliver_ok: bool = point_strictly_inside(&sliver, [big / 2.0, 0.5]) == Ok(false)
        && point_strictly_inside(&sliver, [1.0, 0.9]) == Ok(true);
    huge_ok = huge_ok && sliver_ok;
    t.check(number, huge_ok, "very large coordinates are handled exactly");

    number += 1;
    let nan_threw: bool = point_strictly_inside(&square, [f64::NAN, 1.0]).is_err();
    t.check(number, nan_threw, "a NaN coordinate returns an error (Java: IllegalArgumentException)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
