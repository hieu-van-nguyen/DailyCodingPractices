// This problem was asked by Twitter.
//
// The 24 game is played as follows. You are given a list of four integers,
// each between 1 and 9, in a fixed order. By placing the operators +, -, *,
// and / between the numbers, and grouping them with parentheses, determine
// whether it is possible to reach the value 24.
//
// For example, given the input [5, 2, 7, 8], you should return true, since (5
// * 2 - 7) * 8 = 24.
//
// Write a function that plays the 24 game

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::fmt;

/// Exact rational number (i128 numerator / positive denominator, always in lowest terms), playing the
/// role of Python's `fractions.Fraction`. It has value-based equality/hash so it can be a map key.
/// (The inputs are small digits, so i128 never overflows for the lengths used here.)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct Fraction {
    num: i128,
    den: i128,
}

fn gcd_i128(a: i128, b: i128) -> i128 {
    let mut x: i128 = a.abs();
    let mut y: i128 = b.abs();
    while y != 0 {
        let t = x % y;
        x = y;
        y = t;
    }
    x
}

impl Fraction {
    fn new(numerator: i128, denominator: i128) -> Fraction {
        if denominator == 0 {
            panic!("zero denominator");
        }
        let mut n: i128 = numerator;
        let mut d: i128 = denominator;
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

    pub fn of(value: i64) -> Fraction {
        Fraction::new(value as i128, 1)
    }

    pub fn plus(self, o: Fraction) -> Fraction {
        Fraction::new(self.num * o.den + o.num * self.den, self.den * o.den)
    }

    pub fn minus(self, o: Fraction) -> Fraction {
        Fraction::new(self.num * o.den - o.num * self.den, self.den * o.den)
    }

    pub fn times(self, o: Fraction) -> Fraction {
        Fraction::new(self.num * o.num, self.den * o.den)
    }

    /// Division; callers must not pass a zero divisor (it would panic like Java's ArithmeticException).
    pub fn divided_by(self, o: Fraction) -> Fraction {
        Fraction::new(self.num * o.den, self.den * o.num)
    }

    pub fn is_zero(self) -> bool {
        self.num == 0
    }
}

impl fmt::Display for Fraction {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if self.den == 1 {
            write!(f, "{}", self.num)
        } else {
            write!(f, "{}/{}", self.num, self.den)
        }
    }
}

/// Insertion-ordered map from a reachable value to one expression string producing it
/// (Java used a LinkedHashMap with putIfAbsent).
pub struct OrderedMap {
    entries: Vec<(Fraction, String)>,
    index: HashMap<Fraction, usize>,
}

impl OrderedMap {
    fn new() -> OrderedMap {
        OrderedMap { entries: Vec::new(), index: HashMap::new() }
    }

    fn contains(&self, key: &Fraction) -> bool {
        self.index.contains_key(key)
    }

    /// Inserts the key with the expression "(left op right)" only if the key is absent (the string is
    /// built lazily, only when needed).
    fn put_if_absent(&mut self, key: Fraction, left: &str, op: &str, right: &str) {
        if !self.index.contains_key(&key) {
            let position = self.entries.len();
            self.index.insert(key, position);
            self.entries.push((key, format!("({} {} {})", left, op, right)));
        }
    }

    fn put_leaf(&mut self, key: Fraction, text: String) {
        if !self.index.contains_key(&key) {
            let position = self.entries.len();
            self.index.insert(key, position);
            self.entries.push((key, text));
        }
    }

    fn get(&self, key: &Fraction) -> Option<String> {
        match self.index.get(key) {
            Some(&i) => Some(self.entries[i].1.clone()),
            None => None,
        }
    }
}

/// The numbers keep their order, so every expression is a way of cutting the sequence into a left part and a
/// right part, combining each into a value, and applying one operator to the pair: an interval DP. For each run
/// numbers[i..j] collect the SET of values it can produce; the values of a run are {l op r} for every split k,
/// every l in values(i..k), every r in values(k+1..j), and every operator. All arithmetic uses exact Fractions
/// (so 8 / (3 - 8 / 3) = 24 works with no rounding), and a division by zero is skipped.
///
/// Works for any length (not just four) and any target. Returns a fully parenthesised string such as
/// '(((5 * 2) - 7) * 8)' for one solution, or None if impossible. The solution found is the one reached first,
/// not necessarily the simplest.
///
/// Time Complexity: grows quickly with n (Catalan-many groupings); fine for n = 4
/// Space Complexity: O(number of distinct values)
pub fn solve24(numbers: &[i32], target: i32) -> Option<String> {
    let n = numbers.len();
    if n == 0 {
        return None;
    }
    // values[i][j] maps a reachable value to an expression string producing it (insertion-ordered)
    let mut values: Vec<Vec<Option<OrderedMap>>> = Vec::new();
    for i in 0..n {
        let mut row: Vec<Option<OrderedMap>> = Vec::new();
        for j in 0..n {
            row.push(None);
        }
        values.push(row);
    }
    for i in 0..n {
        let mut single = OrderedMap::new();
        single.put_leaf(Fraction::of(numbers[i] as i64), format!("{}", numbers[i]));
        values[i][i] = Some(single);
    }
    for length in 2..=n {
        let mut i = 0;
        while i + length <= n {
            let j = i + length - 1;
            let mut found = OrderedMap::new();
            for k in i..j {
                let left_map: &OrderedMap = values[i][k].as_ref().unwrap();
                let right_map: &OrderedMap = values[k + 1][j].as_ref().unwrap();
                for left in left_map.entries.iter() {
                    for right in right_map.entries.iter() {
                        let l: Fraction = left.0;
                        let r: Fraction = right.0;
                        let ls: &str = left.1.as_str();
                        let rs: &str = right.1.as_str();
                        found.put_if_absent(l.plus(r), ls, "+", rs);
                        found.put_if_absent(l.minus(r), ls, "-", rs);
                        found.put_if_absent(l.times(r), ls, "*", rs);
                        if !r.is_zero() {
                            found.put_if_absent(l.divided_by(r), ls, "/", rs);
                        }
                    }
                }
            }
            values[i][j] = Some(found);
            i += 1;
        }
    }
    values[0][n - 1].as_ref().unwrap().get(&Fraction::of(target as i64))
}

pub fn solve24_default(numbers: &[i32]) -> Option<String> {
    solve24(numbers, 24)
}

/// The yes/no answer the prompt asks for.
pub fn can_make_24(numbers: &[i32]) -> bool {
    solve24_default(numbers).is_some()
}

/// Independent oracle: repeatedly replace two ADJACENT values by the result of an operation on them (a
/// different search from the interval DP), until one value is left.
pub fn can_reach_by_merging(values: &[Fraction], target: Fraction) -> bool {
    if values.len() == 1 {
        return values[0] == target;
    }
    for i in 0..values.len() - 1 {
        let a: Fraction = values[i];
        let b: Fraction = values[i + 1];
        let mut results: Vec<Fraction> = vec![a.plus(b), a.minus(b), a.times(b)];
        if !b.is_zero() {
            results.push(a.divided_by(b));
        }
        for result in results.iter() {
            let mut merged: Vec<Fraction> = values[..i].to_vec();
            merged.push(*result);
            merged.extend_from_slice(&values[i + 2..]);
            if can_reach_by_merging(&merged, target) {
                return true;
            }
        }
    }
    false
}

pub fn can_reach_by_merging_24(values: &[Fraction]) -> bool {
    can_reach_by_merging(values, Fraction::of(24))
}

/// Evaluates a fully parenthesised expression string as produced above (digits, + - * / and brackets), exactly.
pub fn evaluate(expression: &str) -> Fraction {
    let spaced: String = expression.replace("(", " ( ").replace(")", " ) ");
    let mut tokens: Vec<String> = Vec::new();
    for tok in spaced.split_whitespace() {
        tokens.push(tok.to_string());
    }
    let mut position: usize = 0;
    parse(&tokens, &mut position)
}

fn parse(tokens: &[String], position: &mut usize) -> Fraction {
    let token: String = tokens[*position].clone();
    *position += 1;
    if token.as_str() != "(" {
        return Fraction::of(token.parse::<i64>().unwrap());
    }
    let left = parse(tokens, position);
    let operator: String = tokens[*position].clone();
    *position += 1;
    let right = parse(tokens, position);
    *position += 1; // the closing bracket
    match operator.as_str() {
        "+" => left.plus(right),
        "-" => left.minus(right),
        "*" => left.times(right),
        _ => left.divided_by(right),
    }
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

fn fractions(numbers: &[i32]) -> Vec<Fraction> {
    let mut result: Vec<Fraction> = Vec::new();
    for &x in numbers.iter() {
        result.push(Fraction::of(x as i64));
    }
    result
}

fn main() {
    let mut t = Tester { failures: 0 };

    let expression: Option<String> = solve24_default(&[5, 2, 7, 8]);
    let expr_ok = match &expression {
        Some(e) => evaluate(e.as_str()) == Fraction::of(24),
        None => false,
    };
    t.check(1, expr_ok, &format!("prompt example [5, 2, 7, 8] | Got: {:?}", expression));

    let number_lists: Vec<Vec<i32>> = vec![
        vec![8, 8, 3, 3],
        vec![4, 7, 8, 8],
        vec![1, 1, 1, 1],
        vec![6, 6, 6, 6],
        vec![1, 2, 3, 4],
        vec![9, 9, 9, 9],
        vec![3, 3, 8, 8], // 8 / (3 - 8 / 3) needs the order 8, 3, 8, 3: the fixed order matters
        vec![8, 3, 8, 3], // 8 / (3 - 8 / 3) = 24
        vec![1, 5, 5, 5], // (5 - 1/5) * 5 would need 1 in the middle
        vec![5, 1, 5, 5],
    ];
    let expecteds: Vec<bool> = vec![false, true, false, true, true, false, false, true, false, true];
    let mut number: u32 = 1;
    for i in 0..number_lists.len() {
        number += 1;
        let result: bool = can_make_24(&number_lists[i]);
        let oracle: bool = can_reach_by_merging_24(&fractions(&number_lists[i]));
        t.check(
            number,
            result == expecteds[i] && expecteds[i] == oracle,
            &format!(
                "{:?} | Expected: {}, Got: {}, adjacent-merge search: {}",
                number_lists[i], expecteds[i], result, oracle
            ),
        );
    }

    number += 1;
    let mut bad: Vec<String> = Vec::new();
    let mut solvable: i32 = 0;
    let mut numbers: Vec<i32> = vec![0; 4];
    for code in 0..6561usize {
        let mut c: usize = code;
        for p in (0..4usize).rev() {
            numbers[p] = (c % 9 + 1) as i32;
            c /= 9;
        }
        let solution: Option<String> = solve24_default(&numbers);
        if solution.is_some() {
            solvable += 1;
        }
        if solution.is_some() != can_reach_by_merging_24(&fractions(&numbers)) {
            bad.push(format!("{:?}", numbers));
        } else if let Some(s) = &solution {
            if evaluate(s.as_str()) != Fraction::of(24) {
                bad.push(format!("{:?} {}", numbers, s));
            }
        }
    }
    let shown = if bad.len() < 2 { bad.len() } else { 2 };
    t.check(
        number,
        bad.is_empty() && 1000 < solvable && solvable < 6561,
        &format!(
            "all 6561 inputs of four digits 1-9: same verdict as the independent search, and every expression returned evaluates to 24 ({} solvable) | Bad: {:?}",
            solvable,
            &bad[..shown]
        ),
    );

    number += 1;
    t.check(
        number,
        solve24_default(&[12]).is_none()
            && solve24_default(&[24]) == Some("24".to_string())
            && solve24_default(&[]).is_none(),
        "one number or none",
    );

    number += 1;
    t.check(
        number,
        !can_make_24(&[2, 3, 5]) && solve24(&[2, 3, 5], 25).is_some(),
        "other lengths and targets work (2, 3, 5 cannot give 24 but can give 25)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
