// This problem was asked by Airbnb.
//
// You are given an array X of floating-point numbers x1, x2, ... xn. These can
// be rounded up or down to create a corresponding array Y of integers y1, y2,
// ... yn.
//
// Write an algorithm that finds an appropriate Y array with the following
// properties:
//
// The rounded sums of both arrays should be equal.
// The absolute pairwise difference between elements is minimized. In other
// words, |x1- y1| + |x2- y2| + ... + |xn- yn| should be as small as possible.
// For example, suppose your input is [1.3, 2.3, 4.4]. In this case you cannot
// do better than [1, 2, 5], which has an absolute difference of |1.3 - 1| +
// |2.3 - 2| + |4.4 - 5| = 1

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::fmt;

fn gcd_i128(a: i128, b: i128) -> i128 {
    let mut x: i128 = if a < 0 { -a } else { a };
    let mut y: i128 = if b < 0 { -b } else { b };
    while y != 0 {
        let r = x % y;
        x = y;
        y = r;
    }
    x
}

/// Exact rational number (i128 numerator / positive denominator, always in lowest terms). It plays the
/// role of Python's `fractions.Fraction` (Java used BigInteger; every magnitude in this file's tests fits
/// in i128: the largest case is 50,000 doubles that are multiples of 2^-54 and smaller than 7). All
/// arithmetic in this file is exact, so binary floating point never causes rounding surprises. A double is
/// converted exactly from its bits (`fraction_of_f64`), and test fixtures such as 1/3 can be built
/// directly with `Fraction::of`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Fraction {
    num: i128,
    den: i128,
}

impl Fraction {
    pub const ZERO: Fraction = Fraction { num: 0, den: 1 };
    pub const HALF: Fraction = Fraction { num: 1, den: 2 };

    /// Normalising constructor; `denominator` must be non-zero.
    fn new(numerator: i128, denominator: i128) -> Fraction {
        let mut n = numerator;
        let mut d = denominator;
        if d < 0 {
            n = -n;
            d = -d;
        }
        let g = gcd_i128(n, d);
        if g != 0 && g != 1 {
            n /= g;
            d /= g;
        }
        Fraction { num: n, den: d }
    }

    /// Builds numerator / denominator; a zero denominator gives Err.
    pub fn try_of(numerator: i64, denominator: i64) -> Result<Fraction, String> {
        if denominator == 0 {
            return Err("zero denominator".to_string());
        }
        Ok(Fraction::new(numerator as i128, denominator as i128))
    }

    /// Builds numerator / denominator for a non-zero denominator (fixtures only).
    pub fn of(numerator: i64, denominator: i64) -> Fraction {
        Fraction::new(numerator as i128, if denominator == 0 { 1 } else { denominator as i128 })
    }

    pub fn from_integer(value: i128) -> Fraction {
        Fraction { num: value, den: 1 }
    }

    pub fn plus(&self, other: &Fraction) -> Fraction {
        let g = gcd_i128(self.den, other.den);
        let self_scale = other.den / g;
        let other_scale = self.den / g;
        Fraction::new(
            self.num * self_scale + other.num * other_scale,
            self.den * self_scale,
        )
    }

    pub fn minus(&self, other: &Fraction) -> Fraction {
        let g = gcd_i128(self.den, other.den);
        let self_scale = other.den / g;
        let other_scale = self.den / g;
        Fraction::new(
            self.num * self_scale - other.num * other_scale,
            self.den * self_scale,
        )
    }

    pub fn abs(&self) -> Fraction {
        Fraction { num: if self.num < 0 { -self.num } else { self.num }, den: self.den }
    }

    pub fn is_integer(&self) -> bool {
        self.den == 1
    }

    /// Largest integer not greater than this value.
    pub fn floor(&self) -> i128 {
        self.num.div_euclid(self.den)
    }

    /// Smallest integer not less than this value.
    pub fn ceil(&self) -> i128 {
        -((-self.num).div_euclid(self.den))
    }

    /// `floor()` as i64; Err if it does not fit (Java's longValueExact).
    pub fn floor_i64(&self) -> Result<i64, String> {
        let f = self.floor();
        if f < i64::MIN as i128 || f > i64::MAX as i128 {
            return Err("floor does not fit in a long".to_string());
        }
        Ok(f as i64)
    }

    /// `ceil()` as i64; Err if it does not fit.
    pub fn ceil_i64(&self) -> Result<i64, String> {
        let c = self.ceil();
        if c < i64::MIN as i128 || c > i64::MAX as i128 {
            return Err("ceil does not fit in a long".to_string());
        }
        Ok(c as i64)
    }

    pub fn compare(&self, other: &Fraction) -> Ordering {
        let left = self.num * other.den;
        let right = other.num * self.den;
        left.cmp(&right)
    }

    pub fn double_value(&self) -> f64 {
        (self.num as f64) / (self.den as f64)
    }
}

impl fmt::Display for Fraction {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if self.is_integer() {
            write!(f, "{}", self.num)
        } else {
            write!(f, "{}/{}", self.num, self.den)
        }
    }
}

/// Exact value of a double, read from its IEEE-754 bits; NaN and infinities give Err. (Values whose exact
/// binary expansion needs more than 126 fractional bits or 60 integer bits do not fit i128 and also give Err.)
pub fn fraction_of_f64(value: f64) -> Result<Fraction, String> {
    if value.is_nan() || value.is_infinite() {
        return Err("values must be finite numbers".to_string());
    }
    let bits: u64 = value.to_bits();
    let negative = (bits >> 63) != 0;
    let exp_bits = ((bits >> 52) & 0x7ff) as i32;
    let frac_bits: u64 = bits & ((1u64 << 52) - 1);
    let mut mantissa: u64;
    let mut exp: i32;
    if exp_bits == 0 {
        mantissa = frac_bits;
        exp = -1074;
    } else {
        mantissa = frac_bits | (1u64 << 52);
        exp = exp_bits - 1075;
    }
    if mantissa == 0 {
        return Ok(Fraction::ZERO);
    }
    if exp < 0 {
        let tz = mantissa.trailing_zeros() as i32;
        let shift = if tz < -exp { tz } else { -exp };
        mantissa >>= shift as u32;
        exp += shift;
    }
    let signed: i128 = if negative { -(mantissa as i128) } else { mantissa as i128 };
    if exp >= 0 {
        if exp > 60 {
            return Err("value too large for i128 fraction".to_string());
        }
        Ok(Fraction::new(signed << (exp as u32), 1))
    } else {
        if -exp > 120 {
            return Err("value too precise for i128 fraction".to_string());
        }
        Ok(Fraction::new(signed, 1i128 << ((-exp) as u32)))
    }
}

fn to_fractions(values: &[f64]) -> Result<Vec<Fraction>, String> {
    let mut result: Vec<Fraction> = Vec::new();
    for &v in values.iter() {
        result.push(fraction_of_f64(v)?);
    }
    Ok(result)
}

/// Each x is rounded either down to floor(x) or up to ceil(x). The target is sum(Y) = round(sum(X)), halves
/// rounding up (the usual rounding; `round_ties_even`-style rounding would send halves to the even neighbour).
///
/// 1. Start with every element rounded DOWN: sum(floors) is at most the target.
/// 2. The shortfall d = target - sum(floors) says how many elements must go UP instead (d is at most the
///    number of non-integers, because the fractional parts add to less than that count).
/// 3. Rounding x up instead of down changes the error from frac to 1 - frac, a change of (1 - 2 * frac),
///    which is smallest for the LARGEST fractional parts. So round up the d elements with the biggest
///    fractional parts. Exchanging any chosen element for an unchosen one with a smaller fraction never
///    lowers the total error, so this is optimal.
///
/// All arithmetic is done with exact `Fraction`s built from the exact value of each double, so there are
/// no rounding surprises from binary floating point. Ties between equal fractions are broken by position
/// (earlier first).
///
/// Returns the array Y of i64. The input must be finite numbers (Err otherwise) small enough that their
/// floors fit in an i64 (Err otherwise).
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn round_preserving_sum_f64(values: &[f64]) -> Result<Vec<i64>, String> {
    let exact = to_fractions(values)?;
    round_preserving_sum(&exact)
}

/// Same algorithm for values that are already exact fractions (e.g. 1/3, which no double can hold).
pub fn round_preserving_sum(exact: &[Fraction]) -> Result<Vec<i64>, String> {
    let n = exact.len();
    let mut floors: Vec<i64> = Vec::new();
    let mut fractional_parts: Vec<Fraction> = Vec::new();
    let mut sum = Fraction::ZERO;
    let mut floor_sum: i128 = 0;
    for i in 0..n {
        let floor = exact[i].floor_i64()?;
        floors.push(floor);
        fractional_parts.push(exact[i].minus(&Fraction::of(floor, 1)));
        sum = sum.plus(&exact[i]);
        floor_sum += floor as i128;
    }
    let target: i128 = sum.plus(&Fraction::HALF).floor();
    let diff: i128 = target - floor_sum;
    let extra: usize = if diff < 0 {
        0
    } else if diff > n as i128 {
        n
    } else {
        diff as usize
    };

    let mut order: Vec<usize> = Vec::new();
    for i in 0..n {
        order.push(i);
    }
    order.sort_by(|&a, &b| {
        // largest fractional part first, then earlier position first
        let by_fraction = fractional_parts[b].compare(&fractional_parts[a]);
        if by_fraction != Ordering::Equal {
            by_fraction
        } else {
            a.cmp(&b)
        }
    });

    let mut result: Vec<i64> = floors.clone();
    for j in 0..extra {
        let i = order[j];
        if !exact[i].is_integer() {
            result[i] += 1;
        }
    }
    Ok(result)
}

/// Sum of |x - y| over all positions, computed exactly.
pub fn total_error(values: &[Fraction], rounded: &[i64]) -> Fraction {
    let mut total = Fraction::ZERO;
    for i in 0..values.len() {
        total = total.plus(&values[i].minus(&Fraction::of(rounded[i], 1)).abs());
    }
    total
}

pub fn total_error_f64(values: &[f64], rounded: &[i64]) -> Result<Fraction, String> {
    let fractions = to_fractions(values)?;
    Ok(total_error(&fractions, rounded))
}

/// Independent oracle: try every floor/ceil choice for every element, keep the choices whose sum equals the
/// rounded sum, and return the smallest total error (None if no choice reaches the target sum).
pub fn best_by_brute_force(values: &[Fraction]) -> Option<Fraction> {
    let mut sum = Fraction::ZERO;
    for v in values.iter() {
        sum = sum.plus(v);
    }
    let target: i128 = sum.plus(&Fraction::HALF).floor();
    best_from(values, 0, 0, Fraction::ZERO, target)
}

pub fn best_by_brute_force_f64(values: &[f64]) -> Result<Option<Fraction>, String> {
    let fractions = to_fractions(values)?;
    Ok(best_by_brute_force(&fractions))
}

fn best_from(
    values: &[Fraction],
    index: usize,
    sum_so_far: i128,
    error_so_far: Fraction,
    target: i128,
) -> Option<Fraction> {
    if index == values.len() {
        return if sum_so_far == target { Some(error_so_far) } else { None };
    }
    let x = values[index];
    let down: i128 = x.floor();
    let up: i128 = x.ceil();
    let mut best: Option<Fraction> = best_from(
        values,
        index + 1,
        sum_so_far + down,
        error_so_far.plus(&x.minus(&Fraction::from_integer(down)).abs()),
        target,
    );
    let other: Option<Fraction> = best_from(
        values,
        index + 1,
        sum_so_far + up,
        error_so_far.plus(&x.minus(&Fraction::from_integer(up)).abs()),
        target,
    );
    let take_other = match (best, other) {
        (None, _) => true,
        (Some(_), None) => false,
        (Some(b), Some(o)) => o.compare(&b) == Ordering::Less,
    };
    if take_other {
        best = other;
    }
    best
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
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

    let prompt: Vec<f64> = vec![1.3, 2.3, 4.4];
    let prompt_result: Vec<i64> = round_preserving_sum_f64(&prompt).unwrap_or_else(|_| Vec::new());
    let prompt_error: f64 = match total_error_f64(&prompt, &prompt_result) {
        Ok(f) => f.double_value(),
        Err(_) => -1.0,
    };
    t.check(
        1,
        prompt_result == vec![1i64, 2, 5] && (prompt_error - 1.2).abs() < 1e-9,
        &format!(
            "prompt example: [1, 2, 5], total error 1.2 (the prompt says 1) | Got: {:?}, error {:.4}",
            prompt_result, prompt_error
        ),
    );

    let inputs: Vec<Vec<f64>> = vec![
        vec![],
        vec![2.0, 3.0],
        vec![0.5, 0.5],      // sum 1: one of the two halves goes up (earlier first)
        vec![1.4, 1.4],      // sum 2.8 rounds to 3, so one element goes up
        vec![-1.5, -1.5],
        vec![0.2, 0.2, 0.2],
        vec![0.6, 0.6, 0.6],
        vec![2.5],
    ];
    let expecteds: Vec<Vec<i64>> = vec![
        vec![],
        vec![2, 3],
        vec![1, 0],
        vec![2, 1],
        vec![-1, -2],
        vec![1, 0, 0],
        vec![1, 1, 0],
        vec![3],
    ];
    let mut number: u32 = 1;
    for i in 0..inputs.len() {
        number += 1;
        let result: Result<Vec<i64>, String> = round_preserving_sum_f64(&inputs[i]);
        let ok = result == Ok(expecteds[i].clone());
        t.check(
            number,
            ok,
            &format!("{:?} | Expected: {:?}, Got: {:?}", inputs[i], expecteds[i], result),
        );
    }

    // The Python test draws exact fractions such as 7/3; no double holds those, so the Fraction overloads are used.
    number += 1;
    let mut rng = Rng::new(159);
    let denominators: Vec<i64> = vec![1, 2, 3, 4, 10];
    let mut bad = 0;
    let mut nontrivial = 0;
    for _round in 0..1500 {
        let len = rng.next_int(9);
        let mut values: Vec<Fraction> = Vec::new();
        for _ in 0..len {
            let numerator: i64 = rng.next_int(121) as i64 - 60;
            let den_index = rng.next_int(denominators.len());
            values.push(Fraction::of(numerator, denominators[den_index]));
        }
        let result: Vec<i64> = match round_preserving_sum(&values) {
            Ok(r) => r,
            Err(_) => {
                bad += 1;
                continue;
            }
        };
        let mut sum = Fraction::ZERO;
        for v in values.iter() {
            sum = sum.plus(v);
        }
        let target: i128 = sum.plus(&Fraction::HALF).floor();
        let mut result_sum: i64 = 0;
        let mut differs_from_floors = false;
        let mut within_floor_or_ceil = true;
        for i in 0..values.len() {
            result_sum += result[i];
            let fl = values[i].floor_i64().unwrap_or(0);
            let ce = values[i].ceil_i64().unwrap_or(0);
            differs_from_floors |= result[i] != fl;
            within_floor_or_ceil &= result[i] == fl || result[i] == ce;
        }
        if differs_from_floors {
            nontrivial += 1;
        }
        let expected_error: Option<Fraction> = if values.len() > 0 {
            best_by_brute_force(&values)
        } else {
            Some(Fraction::ZERO)
        };
        if (result_sum as i128) != target
            || Some(total_error(&values, &result)) != expected_error
            || !within_floor_or_ceil
        {
            bad += 1;
        }
    }
    let ok = bad == 0 && nontrivial > 300;
    t.check(
        number,
        ok,
        &format!(
            "1500 seeded random arrays (exact fractions): the sum matches the rounded sum, every element goes to its floor or ceiling, and the total error equals the exhaustive minimum ({} needed round-ups) | Bad: {}",
            nontrivial, bad
        ),
    );

    number += 1;
    let mut big: Vec<f64> = Vec::new();
    for i in 0..50_000usize {
        big.push(((0.37 * (i as f64)) % 1.0) + ((i % 7) as f64));
    }
    let rounded: Vec<i64> = round_preserving_sum_f64(&big).unwrap_or_else(|_| Vec::new());
    let mut exact_sum = Fraction::ZERO;
    let mut conversion_ok = true;
    for &v in big.iter() {
        match fraction_of_f64(v) {
            Ok(f) => {
                exact_sum = exact_sum.plus(&f);
            }
            Err(_) => {
                conversion_ok = false;
            }
        }
    }
    let mut rounded_sum: i64 = 0;
    for &y in rounded.iter() {
        rounded_sum += y;
    }
    t.check(
        number,
        conversion_ok
            && rounded.len() == big.len()
            && (rounded_sum as i128) == exact_sum.plus(&Fraction::HALF).floor(),
        "50000 floats: the rounded sum is preserved",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
