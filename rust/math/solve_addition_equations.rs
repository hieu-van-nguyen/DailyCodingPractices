// This problem was asked by Google.
//
// You are given a series of arithmetic equations as a string, such as:
//
// ```
// y = x + 1
// 5 = x + 3
// 10 = z + y + 2
// ```
//
// The equations use addition only and are separated by newlines. Return a mapping of all variables to their values. If it's not possible, then return None.
//
// In this example, you should return:
//
// ```
// {
//   x: 2,
//   y: 3,
//   z: 5
// }
// ```

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use std::fmt;

/// Exact rational number (i128 numerator / positive denominator, always in lowest terms); it plays the
/// role of Python's `fractions.Fraction`. Java used BigInteger parts; the tested systems are tiny, so i128
/// is far more than enough here. A whole value prints as a plain integer ("3"), others as "3/2". (Python
/// returned an int for whole values and a Fraction otherwise; here every value is a Fraction, and
/// `is_integer()` tells the two apart.)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct Fraction {
    num: i128,
    den: i128,
}

fn gcd(a: i128, b: i128) -> i128 {
    let mut x: i128 = a.abs();
    let mut y: i128 = b.abs();
    while y != 0 {
        let r = x % y;
        x = y;
        y = r;
    }
    x
}

impl Fraction {
    fn normalized(numerator: i128, denominator: i128) -> Fraction {
        let mut n: i128 = numerator;
        let mut d: i128 = denominator;
        if d < 0 {
            n = -n;
            d = -d;
        }
        let g = gcd(n, d);
        if g != 0 && g != 1 {
            n /= g;
            d /= g;
        }
        Fraction { num: n, den: d }
    }

    pub fn of(value: i128) -> Fraction {
        Fraction::normalized(value, 1)
    }

    /// Builds numerator / denominator; a zero denominator is an `Err`.
    pub fn of_ratio(numerator: i128, denominator: i128) -> Result<Fraction, String> {
        if denominator == 0 {
            return Err(String::from("zero denominator"));
        }
        Ok(Fraction::normalized(numerator, denominator))
    }

    pub fn minus(self, other: Fraction) -> Fraction {
        Fraction::normalized(self.num * other.den - other.num * self.den, self.den * other.den)
    }

    pub fn times(self, other: Fraction) -> Fraction {
        Fraction::normalized(self.num * other.num, self.den * other.den)
    }

    pub fn divide(self, other: Fraction) -> Result<Fraction, String> {
        if other.num == 0 {
            return Err(String::from("division by zero"));
        }
        Ok(Fraction::normalized(self.num * other.den, self.den * other.num))
    }

    pub fn is_zero(&self) -> bool {
        self.num == 0
    }

    pub fn is_integer(&self) -> bool {
        self.den == 1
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

/// One parsed side of an equation: variable coefficients plus a constant.
struct Side {
    coefficients: HashMap<String, i64>,
    constant: i128,
}

fn is_identifier(term: &str) -> bool {
    let chars: Vec<char> = term.chars().collect();
    if chars.is_empty() || !(chars[0].is_alphabetic() || chars[0] == '_') {
        return false;
    }
    for i in 1..chars.len() {
        if !(chars[i].is_alphanumeric() || chars[i] == '_') {
            return false;
        }
    }
    true
}

fn is_integer_text(term: &str) -> bool {
    let bytes: &[u8] = term.as_bytes();
    let start: usize = if term.starts_with('-') || term.starts_with('+') { 1 } else { 0 };
    if bytes.len() == start {
        return false;
    }
    for i in start..bytes.len() {
        if bytes[i] < b'0' || bytes[i] > b'9' {
            return false;
        }
    }
    true
}

/// Parses 'a + b + 3' into coefficients and a constant.
fn parse_side(side: &str) -> Result<Side, String> {
    let mut coefficients: HashMap<String, i64> = HashMap::new();
    let mut constant: i128 = 0;
    for raw in side.split('+') {
        let term: &str = raw.trim();
        if term.is_empty() {
            return Err(String::from("empty term"));
        }
        if is_integer_text(term) {
            let value: i128 = match term.parse::<i128>() {
                Ok(v) => v,
                Err(_) => return Err(format!("invalid term '{}'", term)),
            };
            constant += value;
        } else if is_identifier(term) {
            *coefficients.entry(term.to_string()).or_insert(0) += 1;
        } else {
            return Err(format!("invalid term '{}'", term));
        }
    }
    Ok(Side { coefficients, constant })
}

fn non_blank_lines(text: &str) -> Vec<String> {
    let unified: String = text.replace("\r\n", "\n").replace('\r', "\n");
    let mut lines: Vec<String> = Vec::new();
    for line in unified.split('\n') {
        if !line.trim().is_empty() {
            lines.push(line.to_string());
        }
    }
    lines
}

/// Every line 'left = right' is a linear equation. Moving all variables to the left and constants to the
/// right gives a row of coefficients and a right-hand side; a variable repeated in a line (x + x) gets
/// coefficient 2 and one on both sides cancels. The rows are reduced with exact Gaussian elimination over
/// `Fraction`s (no rounding):
/// - a row 0 = nonzero means the equations contradict each other: `Ok(None)`;
/// - after elimination every variable needs its own pivot, otherwise its value is not determined
///   (x + y = 3 alone): `Ok(None)`.
///
/// Otherwise return {variable: value} sorted by name (a `BTreeMap`); a value is a `Fraction` that prints as
/// an integer when whole (2x = 3 gives 3/2). Blank lines are ignored; a line that is not 'sum = sum' gives
/// `Err` (Java: IllegalArgumentException). An input with no equations has no variables and returns an
/// empty map.
///
/// Time Complexity: O(E * V^2) for E equations and V variables
/// Space Complexity: O(E * V)
pub fn solve_equations(text: &str) -> Result<Option<BTreeMap<String, Fraction>>, String> {
    let mut row_coefficients: Vec<HashMap<String, i64>> = Vec::new();
    let mut row_constants: Vec<i128> = Vec::new();
    let mut names: BTreeSet<String> = BTreeSet::new();
    for line in non_blank_lines(text) {
        let mut equals_signs: usize = 0;
        for ch in line.chars() {
            if ch == '=' {
                equals_signs += 1;
            }
        }
        if equals_signs != 1 {
            return Err(format!("expected exactly one '=' in '{}'", line));
        }
        let at: usize = line.find('=').unwrap();
        let left: Side = parse_side(&line[..at])?;
        let right: Side = parse_side(&line[at + 1..])?;
        let mut coefficients: HashMap<String, i64> = left.coefficients.clone();
        for (key, value) in right.coefficients.iter() {
            *coefficients.entry(key.clone()).or_insert(0) -= *value;
        }
        row_coefficients.push(coefficients);
        row_constants.push(right.constant - left.constant);
        for key in left.coefficients.keys() {
            names.insert(key.clone());
        }
        for key in right.coefficients.keys() {
            names.insert(key.clone());
        }
    }

    let order: Vec<String> = names.iter().cloned().collect();
    let width: usize = order.len();
    let row_count: usize = row_coefficients.len();
    let mut matrix: Vec<Vec<Fraction>> = Vec::new();
    for r in 0..row_count {
        let mut row: Vec<Fraction> = Vec::new();
        for c in 0..width {
            let coefficient: i64 = match row_coefficients[r].get(&order[c]) {
                Some(v) => *v,
                None => 0,
            };
            row.push(Fraction::of(coefficient as i128));
        }
        row.push(Fraction::of(row_constants[r]));
        matrix.push(row);
    }

    let mut pivot_row: usize = 0;
    let mut pivot_columns: Vec<usize> = Vec::new();
    for column in 0..width {
        let mut pivot: Option<usize> = None;
        for r in pivot_row..row_count {
            if !matrix[r][column].is_zero() {
                pivot = Some(r);
                break;
            }
        }
        let pivot_index: usize = match pivot {
            Some(p) => p,
            None => continue,
        };
        matrix.swap(pivot_row, pivot_index);
        let divisor: Fraction = matrix[pivot_row][column];
        for c in 0..=width {
            let scaled: Fraction = matrix[pivot_row][c].divide(divisor)?;
            matrix[pivot_row][c] = scaled;
        }
        for r in 0..row_count {
            if r != pivot_row && !matrix[r][column].is_zero() {
                let factor: Fraction = matrix[r][column];
                for c in 0..=width {
                    let pivot_value: Fraction = matrix[pivot_row][c];
                    let updated: Fraction = matrix[r][c].minus(factor.times(pivot_value));
                    matrix[r][c] = updated;
                }
            }
        }
        pivot_columns.push(column);
        pivot_row += 1;
    }
    for r in pivot_row..row_count {
        if !matrix[r][width].is_zero() {
            return Ok(None); // 0 = nonzero: contradiction
        }
    }
    if pivot_columns.len() < width {
        return Ok(None); // some variable is not determined
    }
    let mut result: BTreeMap<String, Fraction> = BTreeMap::new();
    for index in 0..pivot_columns.len() {
        result.insert(order[pivot_columns[index]].clone(), matrix[index][width]);
    }
    Ok(Some(result))
}

/// Independent oracle for small systems: try every assignment of integers in [low, high] and return the
/// mapping if exactly one satisfies every equation, `None` if none or several do.
pub fn solve_by_brute_force(
    text: &str,
    low: i32,
    high: i32,
) -> Result<Option<BTreeMap<String, Fraction>>, String> {
    let mut equations: Vec<(Side, Side)> = Vec::new();
    let mut names: BTreeSet<String> = BTreeSet::new();
    for line in non_blank_lines(text) {
        let at: usize = match line.find('=') {
            Some(i) => i,
            None => return Err(format!("missing '=' in '{}'", line)),
        };
        let left: Side = parse_side(&line[..at])?;
        let right: Side = parse_side(&line[at + 1..])?;
        for key in left.coefficients.keys() {
            names.insert(key.clone());
        }
        for key in right.coefficients.keys() {
            names.insert(key.clone());
        }
        equations.push((left, right));
    }
    let order: Vec<String> = names.iter().cloned().collect();
    let mut values: Vec<i32> = vec![low; order.len()];
    let mut found: Option<BTreeMap<String, Fraction>> = None;
    loop {
        let mut assignment: HashMap<String, i64> = HashMap::new();
        for i in 0..values.len() {
            assignment.insert(order[i].clone(), values[i] as i64);
        }
        let mut all = true;
        for equation in &equations {
            if evaluate(&equation.0, &assignment) != evaluate(&equation.1, &assignment) {
                all = false;
                break;
            }
        }
        if all {
            if found.is_some() {
                return Ok(None);
            }
            let mut map: BTreeMap<String, Fraction> = BTreeMap::new();
            for i in 0..values.len() {
                map.insert(order[i].clone(), Fraction::of(values[i] as i128));
            }
            found = Some(map);
        }
        // odometer increment, last variable fastest
        let mut position: i64 = values.len() as i64 - 1;
        while position >= 0 && values[position as usize] == high {
            values[position as usize] = low;
            position -= 1;
        }
        if position < 0 {
            return Ok(found);
        }
        values[position as usize] += 1;
    }
}

pub fn solve_by_brute_force_default(text: &str) -> Result<Option<BTreeMap<String, Fraction>>, String> {
    solve_by_brute_force(text, -8, 8)
}

fn evaluate(side: &Side, assignment: &HashMap<String, i64>) -> i128 {
    let mut total: i128 = side.constant;
    for (name, coefficient) in side.coefficients.iter() {
        let value: i64 = match assignment.get(name) {
            Some(v) => *v,
            None => 0,
        };
        total += (*coefficient as i128) * (value as i128);
    }
    total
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
struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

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

    fn next_f64(&mut self) -> f64 {
        ((self.next_u64() >> 11) as f64) / ((1u64 << 53) as f64)
    }
}

/// Builds an expected map from (name, value) pairs.
fn expect(pairs: &[(&str, Fraction)]) -> BTreeMap<String, Fraction> {
    let mut map: BTreeMap<String, Fraction> = BTreeMap::new();
    for pair in pairs {
        map.insert(pair.0.to_string(), pair.1);
    }
    map
}

fn whole(value: i128) -> Fraction {
    Fraction::of(value)
}

fn show(text: &str) -> String {
    format!("'{}'", text.replace("\n", "\\n"))
}

/// Java-style Map.toString() ("{x=2, y=3}") or "null".
fn fmt_map(map: &Option<BTreeMap<String, Fraction>>) -> String {
    match map {
        None => String::from("null"),
        Some(m) => {
            let mut parts: Vec<String> = Vec::new();
            for (k, v) in m.iter() {
                parts.push(format!("{}={}", k, v));
            }
            format!("{{{}}}", parts.join(", "))
        }
    }
}

fn solve(text: &str) -> Option<BTreeMap<String, Fraction>> {
    solve_equations(text).unwrap()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt = "y = x + 1\n5 = x + 3\n10 = z + y + 2";
    let mut result: Option<BTreeMap<String, Fraction>> = solve(prompt);
    let prompt_expected: Option<BTreeMap<String, Fraction>> =
        Some(expect(&[("x", whole(2)), ("y", whole(3)), ("z", whole(5))]));
    t.check(
        1,
        prompt_expected == result,
        &format!("prompt example | Expected: {{x=2, y=3, z=5}}, Got: {}", fmt_map(&result)),
    );

    let texts: Vec<&str> = vec![
        "x = 4",
        "4 = x",
        "x + x = 6",
        "2 = x + x + x",
        "x + 3 = x + 5", // contradiction
        "x = 1\nx = 2",
        "x + y = 3", // undetermined
        "x = y + 1\ny = x + 1",
        "x + y = 10\nx = y + 2",
        "a = b + c\nb = 1\nc = 2\n\n",
        "x = x", // x never constrained
        "5 = 5",
        "5 = 6",
        "",
        "x + 1 = 1",
    ];
    let mut expecteds: Vec<Option<BTreeMap<String, Fraction>>> = Vec::new();
    expecteds.push(Some(expect(&[("x", whole(4))])));
    expecteds.push(Some(expect(&[("x", whole(4))])));
    expecteds.push(Some(expect(&[("x", whole(3))])));
    expecteds.push(Some(expect(&[("x", Fraction::of_ratio(2, 3).unwrap())])));
    expecteds.push(None);
    expecteds.push(None);
    expecteds.push(None);
    expecteds.push(None);
    expecteds.push(Some(expect(&[("x", whole(6)), ("y", whole(4))])));
    expecteds.push(Some(expect(&[("a", whole(3)), ("b", whole(1)), ("c", whole(2))])));
    expecteds.push(None);
    expecteds.push(Some(expect(&[])));
    expecteds.push(None);
    expecteds.push(Some(expect(&[])));
    expecteds.push(Some(expect(&[("x", whole(0))])));
    let mut number: u32 = 1;
    for i in 0..texts.len() {
        number += 1;
        result = solve(texts[i]);
        let expected: &Option<BTreeMap<String, Fraction>> = &expecteds[i];
        let ok = *expected == result;
        t.check(
            number,
            ok,
            &format!("{} | Expected: {}, Got: {}", show(texts[i]), fmt_map(expected), fmt_map(&result)),
        );
    }

    number += 1;
    let malformed: Vec<&str> = vec![
        "x",
        "x = ",
        " = 3",
        "x == 3",
        "x = 3 = 4",
        "x + = 3",
        "x * 2 = 4",
        "3x = 6",
        "x = -",
        "x y = 3",
    ];
    let mut accepted: Vec<String> = Vec::new();
    for text in &malformed {
        if solve_equations(text).is_ok() {
            accepted.push(text.to_string());
        }
    }
    t.check(
        number,
        accepted.is_empty(),
        &format!("malformed lines are rejected (Err) | Accepted: {:?}", accepted),
    );

    number += 1;
    let mut rng = Rng::new(180);
    let mut bad: Vec<String> = Vec::new();
    let mut solved: u32 = 0;
    let mut unsolved: u32 = 0;
    for round in 0..300 {
        let mut pool: Vec<String> = vec![
            String::from("a"),
            String::from("b"),
            String::from("c"),
            String::from("d"),
        ];
        // Fisher-Yates shuffle
        let mut idx: usize = pool.len();
        while idx > 1 {
            let j = rng.next_int(idx);
            pool.swap(idx - 1, j);
            idx -= 1;
        }
        let name_count: usize = 1 + rng.next_int(3);
        let names: Vec<String> = pool[..name_count].to_vec();
        let mut hidden: HashMap<String, i32> = HashMap::new();
        for name in &names {
            hidden.insert(name.clone(), rng.next_int(7) as i32);
        }
        let mut lines: Vec<String> = Vec::new();
        let equation_count: usize = 1 + rng.next_int(4);
        for _ in 0..equation_count {
            let term_count: usize = 1 + rng.next_int(3);
            let mut terms: Vec<String> = Vec::new();
            let mut total: i32 = 0;
            for _ in 0..term_count {
                let term: String = names[rng.next_int(names.len())].clone();
                total += hidden[&term];
                terms.push(term);
            }
            let extra: i32 = rng.next_int(4) as i32;
            let sum: String = terms.join(" + ");
            if rng.next_f64() < 0.5 {
                lines.push(format!("{} = {} + {}", total + extra, sum, extra));
            } else {
                lines.push(format!("{} + {} = {}", sum, extra, total + extra));
            }
        }
        let text: String = lines.join("\n");
        let ours: Option<BTreeMap<String, Fraction>> = solve_equations(&text).unwrap();
        let theirs: Option<BTreeMap<String, Fraction>> = solve_by_brute_force_default(&text).unwrap();
        let mut mentioned: Vec<String> = Vec::new();
        for name in &names {
            if text.contains(name.as_str()) {
                mentioned.push(name.clone());
            }
        }
        match &ours {
            None => {
                unsolved += 1;
            }
            Some(found) => {
                solved += 1;
                let mut truth: BTreeMap<String, Fraction> = BTreeMap::new();
                for name in &mentioned {
                    truth.insert(name.clone(), Fraction::of(hidden[name] as i128));
                }
                if *found != truth {
                    bad.push(text.clone());
                }
            }
        }
        // unique-in-range search must agree with the exact solver
        if ours != theirs {
            bad.push(text.clone());
        }
    }
    let first_bad: String = if bad.is_empty() { String::from("[]") } else { show(&bad[0]) };
    t.check(
        number,
        bad.is_empty() && solved > 30 && unsolved > 30,
        &format!(
            "300 seeded random systems built from a hidden solution ({} determined, {} not): the exact solver returns the hidden solution (or None) and agrees with the unique-solution search over -8..8 | Bad: {}",
            solved, unsolved, first_bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
