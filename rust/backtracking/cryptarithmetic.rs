// This problem was asked by Google.
//
// A cryptarithmetic puzzle is a mathematical game where the digits of some
// numbers are represented by letters. Each letter represents a unique digit.
//
// For example, a puzzle of the form:
//
//   SEND
// + MORE
// --------
//  MONEY
//
// may have the solution:
//
// {'S': 9, 'E': 5, 'N': 6, 'D': 7, 'M': 1, 'O', 0, 'R': 8, 'Y': 2}
//
// Given a three-word puzzle like the one above, create an algorithm that
// finds a solution.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeMap, BTreeSet, HashSet};

/// Finds digits for the letters so that first + second = result, with different letters getting different
/// digits and no multi-letter word starting with 0. Returns a map {letter -> digit}, or `None` if there
/// is no solution.
///
/// Column-by-column backtracking. Letters are assigned in the order they appear when reading the columns
/// from the rightmost (units) column leftwards. As soon as every letter of a column and all the columns to its
/// right are known, that column's sum (plus the carry from the column before) is checked against its result
/// digit, so wrong choices are cut off after only a few letters instead of after all of them. That is what
/// makes 8 letters (about 1.8 million digit assignments) quick.
///
/// Words are upper-cased first. If several solutions exist, one is returned. More than 10 distinct letters
/// can never work (`None`).
///
/// Time Complexity: exponential in the number of letters, heavily pruned
/// Space Complexity: O(letters)
pub fn solve_cryptarithm(first: &str, second: &str, result: &str) -> Option<BTreeMap<char, i32>> {
    let a: Vec<char> = first.to_uppercase().chars().collect();
    let b: Vec<char> = second.to_uppercase().chars().collect();
    let c: Vec<char> = result.to_uppercase().chars().collect();
    let words: Vec<Vec<char>> = vec![a.clone(), b.clone(), c.clone()];
    let width: usize = c.len();
    if a.len() > width || b.len() > width {
        return None; // the sum cannot be shorter than an addend
    }

    let mut order: Vec<char> = Vec::new();
    for column in 0..width {
        for word in words.iter() {
            if column < word.len() {
                let letter: char = word[word.len() - 1 - column];
                if !order.contains(&letter) {
                    order.push(letter);
                }
            }
        }
    }
    if order.len() > 10 {
        return None;
    }

    let mut first_letters: HashSet<char> = HashSet::new();
    for word in words.iter() {
        if word.len() > 1 {
            first_letters.insert(word[0]);
        }
    }

    // how many columns are fully known after each letter
    let mut assigned_columns: Vec<i32> = vec![-1; order.len()];
    let mut known: HashSet<char> = HashSet::new();
    for i in 0..order.len() {
        known.insert(order[i]);
        let mut complete: i32 = -1;
        for column in 0..width {
            let mut all_known = true;
            for word in words.iter() {
                if column < word.len() && !known.contains(&word[word.len() - 1 - column]) {
                    all_known = false;
                }
            }
            if all_known {
                complete = column as i32;
            } else {
                break;
            }
        }
        assigned_columns[i] = complete;
    }

    let mut solver = Solver {
        a: a,
        b: b,
        c: c,
        width: width,
        order: order,
        first_letters: first_letters,
        assigned_columns: assigned_columns,
        values: BTreeMap::new(),
        used: [false; 10],
    };
    if solver.place(0) {
        Some(solver.values.clone())
    } else {
        None
    }
}

struct Solver {
    a: Vec<char>,
    b: Vec<char>,
    c: Vec<char>,
    width: usize,
    order: Vec<char>,
    first_letters: HashSet<char>,
    assigned_columns: Vec<i32>,
    values: BTreeMap<char, i32>,
    used: [bool; 10],
}

fn digit_at(values: &BTreeMap<char, i32>, word: &[char], column: usize) -> i32 {
    if column < word.len() {
        let letter: char = word[word.len() - 1 - column];
        match values.get(&letter) {
            Some(&d) => d,
            None => 0,
        }
    } else {
        0
    }
}

impl Solver {
    fn columns_hold(&self, upto: usize) -> bool {
        let mut carry: i32 = 0;
        for column in 0..=upto {
            let total: i32 = digit_at(&self.values, &self.a, column)
                + digit_at(&self.values, &self.b, column)
                + carry;
            if total % 10 != digit_at(&self.values, &self.c, column) {
                return false;
            }
            carry = total / 10;
        }
        upto + 1 < self.width || carry == 0
    }

    fn place(&mut self, index: usize) -> bool {
        if index == self.order.len() {
            return true;
        }
        let letter: char = self.order[index];
        for digit in 0..10usize {
            if self.used[digit] || (digit == 0 && self.first_letters.contains(&letter)) {
                continue;
            }
            self.values.insert(letter, digit as i32);
            self.used[digit] = true;
            let assigned: i32 = self.assigned_columns[index];
            let holds: bool = assigned < 0 || self.columns_hold(assigned as usize);
            if holds && self.place(index + 1) {
                return true;
            }
            self.used[digit] = false;
            self.values.remove(&letter);
        }
        false
    }
}

/// Numeric value of a word under the given letter-to-digit map; an empty word (or a letter without a
/// digit) returns `Err`.
pub fn evaluate(word: &str, values: &BTreeMap<char, i32>) -> Result<i64, String> {
    if word.is_empty() {
        return Err("empty word".to_string());
    }
    let mut value: i64 = 0;
    for ch in word.to_uppercase().chars() {
        match values.get(&ch) {
            Some(&d) => {
                value = value * 10 + d as i64;
            }
            None => return Err(format!("no digit for letter {}", ch)),
        }
    }
    Ok(value)
}

/// Independent oracle (only for few letters): try every injective assignment of digits.
pub fn solve_by_permutations(first: &str, second: &str, result: &str) -> Option<BTreeMap<char, i32>> {
    let words: Vec<String> = vec![first.to_uppercase(), second.to_uppercase(), result.to_uppercase()];
    let mut letter_set: BTreeSet<char> = BTreeSet::new();
    for word in words.iter() {
        for ch in word.chars() {
            letter_set.insert(ch);
        }
    }
    if letter_set.len() > 10 {
        return None;
    }
    let letters: Vec<char> = letter_set.iter().cloned().collect();
    let mut values: BTreeMap<char, i32> = BTreeMap::new();
    let mut used: [bool; 10] = [false; 10];
    permute(&words, &letters, 0, &mut values, &mut used)
}

fn permute(
    words: &[String],
    letters: &[char],
    index: usize,
    values: &mut BTreeMap<char, i32>,
    used: &mut [bool; 10],
) -> Option<BTreeMap<char, i32>> {
    if index == letters.len() {
        for w in words.iter() {
            if w.chars().count() > 1 {
                let lead: char = w.chars().next().unwrap();
                if values.get(&lead) == Some(&0) {
                    return None;
                }
            }
        }
        let x = evaluate(&words[0], values);
        let y = evaluate(&words[1], values);
        let z = evaluate(&words[2], values);
        if let (Ok(xv), Ok(yv), Ok(zv)) = (x, y, z) {
            if xv + yv == zv {
                return Some(values.clone());
            }
        }
        return None;
    }
    for digit in 0..10usize {
        if used[digit] {
            continue;
        }
        used[digit] = true;
        values.insert(letters[index], digit as i32);
        let found = permute(words, letters, index + 1, values, used);
        values.remove(&letters[index]);
        used[digit] = false;
        if found.is_some() {
            return found;
        }
    }
    None
}

/// True when the solution adds up, uses distinct digits and gives no multi-letter word a leading zero.
fn is_valid_solution(puzzle: &[String], solution: &Option<BTreeMap<char, i32>>) -> bool {
    let sol: &BTreeMap<char, i32> = match solution {
        Some(m) => m,
        None => return false,
    };
    let x: i64 = evaluate(&puzzle[0], sol).unwrap_or(-1);
    let y: i64 = evaluate(&puzzle[1], sol).unwrap_or(-1);
    let z: i64 = evaluate(&puzzle[2], sol).unwrap_or(-1);
    let distinct: HashSet<i32> = sol.values().cloned().collect();
    let mut ok = x >= 0 && y >= 0 && z >= 0 && x + y == z && distinct.len() == sol.len();
    for w in puzzle.iter() {
        if w.chars().count() > 1 {
            let lead: char = w.chars().next().unwrap();
            if sol.get(&lead) == Some(&0) {
                ok = false;
            }
        }
    }
    ok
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

fn matches_expected(solution: &Option<BTreeMap<char, i32>>, expected: &BTreeMap<char, i32>) -> bool {
    match solution {
        Some(m) => m == expected,
        None => false,
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut solution: Option<BTreeMap<char, i32>> = solve_cryptarithm("SEND", "MORE", "MONEY");
    let mut expected: BTreeMap<char, i32> = BTreeMap::new();
    expected.insert('S', 9);
    expected.insert('E', 5);
    expected.insert('N', 6);
    expected.insert('D', 7);
    expected.insert('M', 1);
    expected.insert('O', 0);
    expected.insert('R', 8);
    expected.insert('Y', 2);
    t.check(
        1,
        matches_expected(&solution, &expected),
        &format!("SEND + MORE = MONEY, the prompt's solution | Got: {:?}", solution),
    );

    let puzzles: Vec<Vec<String>> = vec![
        vec!["TWO".to_string(), "TWO".to_string(), "FOUR".to_string()],
        vec!["CROSS".to_string(), "ROADS".to_string(), "DANGER".to_string()],
        vec!["A".to_string(), "B".to_string(), "C".to_string()],
    ];
    let mut number: u32 = 1;
    for puzzle in puzzles.iter() {
        number += 1;
        solution = solve_cryptarithm(&puzzle[0], &puzzle[1], &puzzle[2]);
        t.check(
            number,
            is_valid_solution(puzzle, &solution),
            &format!(
                "{} + {} = {} has a valid solution | Got: {:?}",
                puzzle[0], puzzle[1], puzzle[2], solution
            ),
        );
    }

    t.check(
        5,
        solve_cryptarithm("AA", "BB", "CCC").is_none(),
        "AA + BB = CCC is impossible | Expected: None",
    );
    t.check(
        6,
        solve_cryptarithm("ABC", "D", "EF").is_none(),
        "the sum is shorter than an addend | Expected: None",
    );
    t.check(
        7,
        solve_cryptarithm("ABCDEF", "GHIJKL", "MNOPQRS").is_none(),
        "13 distinct letters cannot get distinct digits | Expected: None",
    );
    t.check(
        8,
        solve_cryptarithm("A", "A", "B").is_some(),
        "A + A = B (solutions exist, e.g. 1 + 1 = 2)",
    );

    solution = solve_cryptarithm("send", "more", "money");
    t.check(9, matches_expected(&solution, &expected), "lower-case input is accepted");

    let mut rng = Rng(69);
    let mut bad: Vec<String> = Vec::new();
    let mut saw_solvable = false;
    let mut saw_unsolvable = false;
    let alphabet: Vec<char> = vec!['A', 'B', 'C', 'D', 'E'];
    for _round in 0..80 {
        let mut words: Vec<String> = Vec::new();
        for _w in 0..3 {
            let mut sb = String::new();
            let length: usize = 1 + rng.next_int(3);
            for _i in 0..length {
                sb.push(alphabet[rng.next_int(5)]);
            }
            words.push(sb);
        }
        let ours = solve_cryptarithm(&words[0], &words[1], &words[2]);
        let theirs = solve_by_permutations(&words[0], &words[1], &words[2]);
        if theirs.is_some() {
            saw_solvable = true;
        } else {
            saw_unsolvable = true;
        }
        let valid = ours.is_none() || is_valid_solution(&words, &ours);
        if ours.is_none() != theirs.is_none() || !valid {
            bad.push(words.join(" "));
        }
    }
    let ok = bad.is_empty() && saw_solvable && saw_unsolvable;
    let shown: &[String] = &bad[..std::cmp::min(2, bad.len())];
    t.check(
        10,
        ok,
        &format!(
            "80 seeded random puzzles agree with the all-assignments search on solvable vs not, and every solution is valid | Bad: {:?}",
            shown
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
