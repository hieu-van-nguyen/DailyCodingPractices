// This problem was asked by Wayfair.
//
// You are given a 2 x N board, and instructed to completely cover the board
// with the following shapes:
//
// Dominoes, or 2 x 1 rectangles.
// Trominoes, or L-shapes.
// For example, if N = 4, here is one possible configuration, where A is a
// domino, and B and C are trominoes.
//
// A B B C
// A B C C
// Given an integer N, determine in how many ways this task is possible.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

const BASE: u64 = 1_000_000_000;

/// Minimal unsigned big integer (the Java used BigInteger): little-endian limbs in base 10^9 with no
/// leading zero limbs, so zero is the empty vector. Only what the solution and tests need: add, doubling,
/// compare and decimal output.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigUint {
    limbs: Vec<u32>,
}

impl BigUint {
    pub fn from_u64(value: u64) -> BigUint {
        let mut limbs: Vec<u32> = Vec::new();
        let mut v: u64 = value;
        while v > 0 {
            limbs.push((v % BASE) as u32);
            v /= BASE;
        }
        BigUint { limbs }
    }

    /// 10^exp.
    pub fn pow10(exp: usize) -> BigUint {
        let mut limbs: Vec<u32> = vec![0; exp / 9];
        let mut top: u32 = 1;
        for _i in 0..(exp % 9) {
            top *= 10;
        }
        limbs.push(top);
        BigUint { limbs }
    }

    pub fn add(&self, other: &BigUint) -> BigUint {
        let len: usize = if self.limbs.len() > other.limbs.len() {
            self.limbs.len()
        } else {
            other.limbs.len()
        };
        let mut limbs: Vec<u32> = Vec::with_capacity(len + 1);
        let mut carry: u64 = 0;
        for i in 0..len {
            let x: u64 = if i < self.limbs.len() { self.limbs[i] as u64 } else { 0 };
            let y: u64 = if i < other.limbs.len() { other.limbs[i] as u64 } else { 0 };
            let sum: u64 = x + y + carry;
            limbs.push((sum % BASE) as u32);
            carry = sum / BASE;
        }
        if carry > 0 {
            limbs.push(carry as u32);
        }
        BigUint { limbs }
    }

    /// Multiply by two (Java `shiftLeft(1)`).
    pub fn shl1(&self) -> BigUint {
        self.add(self)
    }

    pub fn cmp_big(&self, other: &BigUint) -> Ordering {
        if self.limbs.len() != other.limbs.len() {
            return self.limbs.len().cmp(&other.limbs.len());
        }
        let mut i: usize = self.limbs.len();
        while i > 0 {
            i -= 1;
            if self.limbs[i] != other.limbs[i] {
                return self.limbs[i].cmp(&other.limbs[i]);
            }
        }
        Ordering::Equal
    }

    pub fn to_dec(&self) -> String {
        if self.limbs.is_empty() {
            return String::from("0");
        }
        let mut s: String = String::new();
        let mut i: usize = self.limbs.len();
        let mut first: bool = true;
        while i > 0 {
            i -= 1;
            if first {
                s.push_str(&format!("{}", self.limbs[i]));
                first = false;
            } else {
                s.push_str(&format!("{:09}", self.limbs[i]));
            }
        }
        s
    }
}

/// Let f(n) be the number of ways to tile a 2 x n board (dominoes may lie flat or upright, trominoes may be
/// turned any of four ways; the letters A, B, C in the prompt are only labels, so tilings that differ just in
/// the naming are the same). Look at the leftmost column:
///
/// - an upright domino covers it: f(n - 1) ways for the rest;
/// - two flat dominoes cover the first two columns: f(n - 2);
/// - otherwise a tromino covers it. Its extra cell sticks into column 2, and the cell next to that extra
///   cell can only be filled by a flat domino sticking out further (or by a closing tromino). The forced shape
///   is: a tromino, then k >= 0 staggered flat dominoes, then a closing tromino, which fills a 2 x (k + 3)
///   block in exactly 2 ways (the mirror image), leaving f(n - 3 - k): 2 * (f(n-3) + ... + f(0)).
///
/// So f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)). Subtracting that same formula written for n - 1
/// collapses it to f(n) = 2 * f(n - 1) + f(n - 3), f(0) = 1, f(1) = 1, f(2) = 2, giving 1, 2, 5, 11, 24, 53,
/// 117, ... for n = 1, 2, 3, ...; the prompt's board has f(4) = 11 tilings.
///
/// n = 0 (an empty board) has exactly one tiling; negative n returns `Err` (the Java threw
/// IllegalArgumentException). Results are exact big integers.
///
/// Time Complexity: O(n) big-integer additions
/// Space Complexity: O(1) big integers
pub fn count_tilings(n: i32) -> Result<BigUint, String> {
    if n < 0 {
        return Err(String::from("n must not be negative"));
    }
    let mut a: BigUint = BigUint::from_u64(1); // f(0)
    let mut b: BigUint = BigUint::from_u64(1); // f(1)
    let mut c: BigUint = BigUint::from_u64(2); // f(2)
    if n < 3 {
        return Ok(if n == 0 {
            a
        } else if n == 1 {
            b
        } else {
            c
        });
    }
    for _i in 3..=n {
        let next: BigUint = c.shl1().add(&a);
        a = b;
        b = c;
        c = next;
    }
    Ok(c)
}

/// The pieces as lists of [row, column] cells.
fn pieces() -> Vec<Vec<[i32; 2]>> {
    vec![
        vec![[0, 0], [1, 0]],         // upright domino
        vec![[0, 0], [0, 1]],         // flat domino (one shape: the row it lies in is decided by the position)
        vec![[0, 0], [0, 1], [1, 0]], // L-trominoes in all four turnings
        vec![[0, 0], [0, 1], [1, 1]],
        vec![[0, 0], [1, 0], [1, 1]],
        vec![[0, 1], [1, 0], [1, 1]],
    ]
}

/// Independent oracle: backtracking over the actual board. Take the first empty cell (scanning column by
/// column, top before bottom) and try every piece in every position that covers exactly that cell as its
/// first cell; count the ways to complete the board.
pub fn count_tilings_by_search(n: usize) -> u64 {
    let mut filled: Vec<Vec<bool>> = vec![vec![false; n]; 2];
    let all_pieces: Vec<Vec<[i32; 2]>> = pieces();
    search(&mut filled, n, &all_pieces)
}

fn search(filled: &mut Vec<Vec<bool>>, n: usize, all_pieces: &Vec<Vec<[i32; 2]>>) -> u64 {
    let mut target_row: i32 = -1;
    let mut target_col: i32 = -1;
    'outer: for c in 0..n {
        for r in 0..2usize {
            if !filled[r][c] {
                target_row = r as i32;
                target_col = c as i32;
                break 'outer;
            }
        }
    }
    if target_row < 0 {
        return 1;
    }
    let mut total: u64 = 0;
    for piece in all_pieces.iter() {
        let anchor: [i32; 2] = first_cell(piece);
        let shift_row: i32 = target_row - anchor[0];
        let shift_col: i32 = target_col - anchor[1];
        let mut fits: bool = true;
        for cell in piece.iter() {
            let r: i32 = cell[0] + shift_row;
            let c: i32 = cell[1] + shift_col;
            if r < 0 || r >= 2 || c < 0 || c >= n as i32 || filled[r as usize][c as usize] {
                fits = false;
                break;
            }
        }
        if !fits {
            continue;
        }
        for cell in piece.iter() {
            filled[(cell[0] + shift_row) as usize][(cell[1] + shift_col) as usize] = true;
        }
        total += search(filled, n, all_pieces);
        for cell in piece.iter() {
            filled[(cell[0] + shift_row) as usize][(cell[1] + shift_col) as usize] = false;
        }
    }
    total
}

/// The cell with the smallest (column, row).
fn first_cell(piece: &Vec<[i32; 2]>) -> [i32; 2] {
    let mut best: [i32; 2] = piece[0];
    for cell in piece.iter() {
        if cell[1] < best[1] || (cell[1] == best[1] && cell[0] < best[0]) {
            best = *cell;
        }
    }
    best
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

fn f(n: i32) -> BigUint {
    match count_tilings(n) {
        Ok(v) => v,
        Err(_) => BigUint::from_u64(0),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let result: BigUint = f(4);
    t.check(
        1,
        result == BigUint::from_u64(11),
        &format!("the prompt's 2 x 4 board | Expected: 11, Got: {}", result.to_dec()),
    );

    let first_terms: Vec<u64> = vec![1, 1, 2, 5, 11, 24, 53, 117];
    let mut sequence: String = String::from("[");
    let mut terms_ok: bool = true;
    for n in 0..=10i32 {
        if n > 0 {
            sequence.push_str(", ");
        }
        sequence.push_str(&f(n).to_dec());
        if (n as usize) < first_terms.len() && f(n) != BigUint::from_u64(first_terms[n as usize]) {
            terms_ok = false;
        }
    }
    sequence.push_str("]");
    t.check(
        2,
        terms_ok,
        &format!("the first terms 1, 1, 2, 5, 11, 24, 53, 117 | Got: {}", sequence),
    );

    let mut bad: String = String::new();
    for n in 0..=8i32 {
        if f(n) != BigUint::from_u64(count_tilings_by_search(n as usize)) {
            bad.push_str(&format!("{} ", n));
        }
    }
    t.check(
        3,
        bad.is_empty(),
        &format!("n = 0..8 equals exhaustive placement of every piece on the real board | Bad: {}", bad),
    );

    bad = String::new();
    for n in 3..60i32 {
        let mut sum: BigUint = BigUint::from_u64(0);
        for k in 0..=(n - 3) {
            sum = sum.add(&f(k));
        }
        if f(n) != f(n - 1).add(&f(n - 2)).add(&sum.shl1()) {
            bad.push_str(&format!("{} ", n));
        }
    }
    t.check(
        4,
        bad.is_empty(),
        &format!(
            "the closed recurrence agrees with f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)) up to n = 59 | Bad: {}",
            bad
        ),
    );

    t.check(
        5,
        f(0) == BigUint::from_u64(1) && f(1) == BigUint::from_u64(1) && f(2) == BigUint::from_u64(2),
        "tiny boards: an empty board has one tiling, 2 x 1 one, 2 x 2 two (two upright, two flat)",
    );

    let value: BigUint = f(1000);
    t.check(
        6,
        value.cmp_big(&BigUint::pow10(300)) == Ordering::Greater
            && value == f(999).shl1().add(&f(997)),
        &format!("n = 1000 is an exact {}-digit integer", value.to_dec().len()),
    );

    match count_tilings(-1) {
        Ok(_) => t.check(7, false, "n = -1 | Expected: Err"),
        Err(_) => t.check(7, true, "negative n returns Err"),
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
