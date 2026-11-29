// This problem was asked by Two Sigma.
//
// A knight is placed on a given square on an 8 x 8 chessboard. It is then
// moved randomly several times, where each move is a standard knight move. If
// the knight jumps off the board at any point, however, it is not allowed to
// jump back on.
//
// After k moves, what is the probability that the knight remains on the
// board?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::fmt;

const KNIGHT_MOVES: [(i32, i32); 8] = [
    (-2, -1),
    (-2, 1),
    (-1, -2),
    (-1, 2),
    (1, -2),
    (1, 2),
    (2, -1),
    (2, 1),
];

/// Minimal unsigned big integer: little-endian base 2^32 limbs, always trimmed (no trailing zero limbs), so the
/// derived equality is value equality. (Java used BigInteger; no bignum in std.)
#[derive(Debug, Clone, PartialEq, Eq)]
struct BigUint {
    limbs: Vec<u32>,
}

impl BigUint {
    fn zero() -> BigUint {
        BigUint { limbs: Vec::new() }
    }

    fn from_u64(value: u64) -> BigUint {
        let mut v: u64 = value;
        let mut limbs: Vec<u32> = Vec::new();
        while v > 0 {
            limbs.push((v & 0xFFFF_FFFF) as u32);
            v >>= 32;
        }
        BigUint { limbs }
    }

    fn is_zero(&self) -> bool {
        self.limbs.is_empty()
    }

    fn is_even(&self) -> bool {
        self.limbs.is_empty() || (self.limbs[0] & 1) == 0
    }

    fn trim(&mut self) {
        while self.limbs.last() == Some(&0) {
            self.limbs.pop();
        }
    }

    fn add(&self, other: &BigUint) -> BigUint {
        let n: usize = if self.limbs.len() > other.limbs.len() { self.limbs.len() } else { other.limbs.len() };
        let mut out: Vec<u32> = Vec::with_capacity(n + 1);
        let mut carry: u64 = 0;
        for i in 0..n {
            let a: u64 = if i < self.limbs.len() { self.limbs[i] as u64 } else { 0 };
            let b: u64 = if i < other.limbs.len() { other.limbs[i] as u64 } else { 0 };
            let s: u64 = a + b + carry;
            out.push((s & 0xFFFF_FFFF) as u32);
            carry = s >> 32;
        }
        if carry > 0 {
            out.push(carry as u32);
        }
        let mut result = BigUint { limbs: out };
        result.trim();
        result
    }

    fn mul_small(&self, m: u32) -> BigUint {
        let mut out: Vec<u32> = Vec::with_capacity(self.limbs.len() + 1);
        let mut carry: u64 = 0;
        for i in 0..self.limbs.len() {
            let cur: u64 = (self.limbs[i] as u64) * (m as u64) + carry;
            out.push((cur & 0xFFFF_FFFF) as u32);
            carry = cur >> 32;
        }
        if carry > 0 {
            out.push(carry as u32);
        }
        let mut result = BigUint { limbs: out };
        result.trim();
        result
    }

    /// self * 2^bits
    fn shl_bits(&self, bits: u32) -> BigUint {
        let mut result: BigUint = self.clone();
        for _ in 0..bits {
            result = result.mul_small(2);
        }
        result
    }

    fn shr1(&mut self) {
        let mut carry: u32 = 0;
        let mut i: usize = self.limbs.len();
        while i > 0 {
            i -= 1;
            let v: u32 = self.limbs[i];
            self.limbs[i] = (v >> 1) | (carry << 31);
            carry = v & 1;
        }
        self.trim();
    }

    fn compare(&self, other: &BigUint) -> Ordering {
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

    /// Divides in place by d (d > 0) and returns the remainder.
    fn divmod_small(&mut self, d: u32) -> u32 {
        let mut rem: u64 = 0;
        let mut i: usize = self.limbs.len();
        while i > 0 {
            i -= 1;
            let cur: u64 = (rem << 32) | (self.limbs[i] as u64);
            self.limbs[i] = (cur / (d as u64)) as u32;
            rem = cur % (d as u64);
        }
        self.trim();
        rem as u32
    }

    fn to_decimal(&self) -> String {
        if self.is_zero() {
            return String::from("0");
        }
        let mut copy: BigUint = self.clone();
        let mut parts: Vec<u32> = Vec::new();
        while !copy.is_zero() {
            parts.push(copy.divmod_small(1_000_000_000));
        }
        let mut s = String::new();
        let mut i: usize = parts.len();
        let mut first: bool = true;
        while i > 0 {
            i -= 1;
            if first {
                s.push_str(&format!("{}", parts[i]));
                first = false;
            } else {
                s.push_str(&format!("{:09}", parts[i]));
            }
        }
        s
    }

    fn to_f64(&self) -> f64 {
        let mut acc: f64 = 0.0;
        let mut i: usize = self.limbs.len();
        while i > 0 {
            i -= 1;
            acc = acc * 4294967296.0 + (self.limbs[i] as f64);
        }
        acc
    }
}

/// Exact rational number, always in lowest terms; it plays the role of Python's `fractions.Fraction`.
/// Every probability in this problem has a power-of-two denominator (jumps are chosen with probability
/// 1/8), so the value is stored as `num / 2^exp` and normalised so that num is odd unless exp == 0.
/// Because of that restriction, `Fraction::of` and `divided_by` only accept power-of-two denominators.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Fraction {
    num: BigUint,
    exp: u32,
}

impl Fraction {
    fn normalized(num: BigUint, exp: u32) -> Fraction {
        let mut n: BigUint = num;
        let mut e: u32 = exp;
        if n.is_zero() {
            return Fraction { num: n, exp: 0 };
        }
        while e > 0 && n.is_even() {
            n.shr1();
            e -= 1;
        }
        Fraction { num: n, exp: e }
    }

    pub fn zero() -> Fraction {
        Fraction { num: BigUint::zero(), exp: 0 }
    }

    pub fn one() -> Fraction {
        Fraction { num: BigUint::from_u64(1), exp: 0 }
    }

    /// Builds numerator / denominator for a power-of-two denominator; a zero denominator is an error.
    pub fn of(numerator: u64, denominator: u64) -> Result<Fraction, String> {
        if denominator == 0 {
            return Err(String::from("zero denominator"));
        }
        if denominator & (denominator - 1) != 0 {
            return Err(String::from("only power-of-two denominators are supported"));
        }
        Ok(Fraction::normalized(BigUint::from_u64(numerator), denominator.trailing_zeros()))
    }

    /// Builds numerator / 8^k exactly (numerator given as u64).
    fn of_over_pow8(numerator: u64, k: u32) -> Fraction {
        Fraction::normalized(BigUint::from_u64(numerator), 3 * k)
    }

    pub fn plus(&self, other: &Fraction) -> Fraction {
        let e: u32 = if self.exp > other.exp { self.exp } else { other.exp };
        let a: BigUint = self.num.shl_bits(e - self.exp);
        let b: BigUint = other.num.shl_bits(e - other.exp);
        Fraction::normalized(a.add(&b), e)
    }

    /// Divides by a power-of-two divisor; zero is an error.
    pub fn divided_by(&self, divisor: u64) -> Result<Fraction, String> {
        if divisor == 0 {
            return Err(String::from("division by zero"));
        }
        if divisor & (divisor - 1) != 0 {
            return Err(String::from("only power-of-two divisors are supported"));
        }
        Ok(Fraction::normalized(self.num.clone(), self.exp + divisor.trailing_zeros()))
    }

    pub fn is_zero(&self) -> bool {
        self.num.is_zero()
    }

    /// Decimal digits of the denominator 2^exp.
    pub fn denominator(&self) -> String {
        let mut d: BigUint = BigUint::from_u64(1);
        d = d.shl_bits(self.exp);
        d.to_decimal()
    }

    /// True if the denominator divides 8^k (the denominator is 2^exp, so this means exp <= 3k).
    pub fn denominator_divides_pow8(&self, k: u32) -> bool {
        self.exp <= 3 * k
    }

    pub fn compare_to(&self, other: &Fraction) -> Ordering {
        let e: u32 = if self.exp > other.exp { self.exp } else { other.exp };
        let a: BigUint = self.num.shl_bits(e - self.exp);
        let b: BigUint = other.num.shl_bits(e - other.exp);
        a.compare(&b)
    }

    pub fn double_value(&self) -> f64 {
        self.num.to_f64() * 2f64.powi(-(self.exp as i32))
    }
}

impl fmt::Display for Fraction {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if self.exp == 0 {
            write!(f, "{}", self.num.to_decimal())
        } else {
            write!(f, "{}/{}", self.num.to_decimal(), self.denominator())
        }
    }
}

/// Same as `knight_stay_probability` for an 8 x 8 board and the corner start (0, 0).
pub fn knight_stay_probability_corner(k: i32) -> Result<Fraction, String> {
    knight_stay_probability(k, 0, 0, 8)
}

/// Same as `knight_stay_probability` for an 8 x 8 board.
pub fn knight_stay_probability_8x8(k: i32, row: i32, col: i32) -> Result<Fraction, String> {
    knight_stay_probability(k, row, col, 8)
}

/// Each move picks one of the 8 knight jumps with probability 1/8 (jumps that leave the board are still
/// chosen, they just end the knight's time on the board for good, since it may not return). So the
/// probability of still being on the board after k moves is the probability mass that has never left.
///
/// DP over moves: `mass[r][c]` is the probability that after j moves the knight is on the board AND
/// standing on (r, c). One more move sends 1/8 of each square's mass to every jump that lands on the board;
/// the mass sent off the board is dropped. The answer is the total mass left after k moves. Fractions keep it
/// exact (the answer is always a multiple of 1/8^k).
///
/// The start is a (row, col) on the size x size board, and k >= 0 (Err otherwise). With k = 0 the answer is 1.
///
/// Time Complexity: O(k * size^2 * 8)
/// Space Complexity: O(size^2)
pub fn knight_stay_probability(k: i32, row: i32, col: i32, size: i32) -> Result<Fraction, String> {
    if k < 0 {
        return Err(String::from("k must not be negative"));
    }
    if !(0 <= row && row < size && 0 <= col && col < size) {
        return Err(String::from("the start square must be on the board"));
    }

    let n: usize = size as usize;
    let mut mass: Vec<Vec<Fraction>> = zeros(n);
    mass[row as usize][col as usize] = Fraction::one();
    for _move in 0..k {
        let mut after: Vec<Vec<Fraction>> = zeros(n);
        for r in 0..size {
            for c in 0..size {
                if !mass[r as usize][c as usize].is_zero() {
                    let share: Fraction = mass[r as usize][c as usize].divided_by(8)?;
                    for d in KNIGHT_MOVES.iter() {
                        let nr: i32 = r + d.0;
                        let nc: i32 = c + d.1;
                        if 0 <= nr && nr < size && 0 <= nc && nc < size {
                            let updated: Fraction = after[nr as usize][nc as usize].plus(&share);
                            after[nr as usize][nc as usize] = updated;
                        }
                    }
                }
            }
        }
        mass = after;
    }
    let mut total: Fraction = Fraction::zero();
    for line in mass.iter() {
        for value in line.iter() {
            total = total.plus(value);
        }
    }
    Ok(total)
}

fn zeros(size: usize) -> Vec<Vec<Fraction>> {
    let mut grid: Vec<Vec<Fraction>> = Vec::new();
    for _ in 0..size {
        let mut line: Vec<Fraction> = Vec::new();
        for _ in 0..size {
            line.push(Fraction::zero());
        }
        grid.push(line);
    }
    grid
}

/// Independent oracle: count the move sequences (out of 8^k) that never leave the board.
pub fn knight_stay_probability_by_paths(k: i32, row: i32, col: i32, size: i32) -> Fraction {
    Fraction::of_over_pow8(count(row, col, k, size), k as u32)
}

pub fn knight_stay_probability_by_paths_8x8(k: i32, row: i32, col: i32) -> Fraction {
    knight_stay_probability_by_paths(k, row, col, 8)
}

fn count(r: i32, c: i32, moves_left: i32, size: i32) -> u64 {
    if moves_left == 0 {
        return 1;
    }
    let mut total: u64 = 0;
    for d in KNIGHT_MOVES.iter() {
        let nr: i32 = r + d.0;
        let nc: i32 = c + d.1;
        if 0 <= nr && nr < size && 0 <= nc && nc < size {
            total += count(nr, nc, moves_left - 1, size);
        }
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

/// Valid-input helper for tests: 8 x 8 board.
fn p(k: i32, row: i32, col: i32) -> Fraction {
    knight_stay_probability_8x8(k, row, col).unwrap()
}

fn main() {
    let mut t = Tester { failures: 0 };

    t.check(
        1,
        p(0, 3, 4) == Fraction::one(),
        "with no moves the knight is certainly still on the board",
    );
    t.check(
        2,
        p(1, 0, 0) == Fraction::of(1, 4).unwrap(),
        "one move from a corner: only 2 of 8 jumps stay on the board",
    );
    t.check(
        3,
        p(1, 3, 3) == Fraction::one(),
        "one move from a central square: all 8 jumps stay on",
    );
    t.check(
        4,
        p(1, 0, 3) == Fraction::of(1, 2).unwrap(),
        &format!("one move from the middle of an edge: 4 of 8 stay | Got: {}", p(1, 0, 3)),
    );

    let starts: Vec<(i32, i32)> = vec![(0, 0), (0, 3), (1, 1), (3, 3), (2, 5), (7, 7)];
    let mut bad: Vec<String> = Vec::new();
    for k in 0..6 {
        for s in starts.iter() {
            if p(k, s.0, s.1) != knight_stay_probability_by_paths_8x8(k, s.0, s.1) {
                bad.push(format!("({}, {},{})", k, s.0, s.1));
            }
        }
    }
    t.check(
        5,
        bad.is_empty(),
        &format!("k up to 5 from six different squares: equals counting all 8^k move sequences | Bad: {:?}", bad),
    );

    let mut values: Vec<Fraction> = Vec::new();
    for k in 0..12 {
        values.push(p(k, 0, 0));
    }
    let mut non_increasing: bool = true;
    for i in 0..values.len() - 1 {
        non_increasing = non_increasing && values[i].compare_to(&values[i + 1]) != Ordering::Less;
    }
    t.check(
        6,
        non_increasing && values[11].compare_to(&values[1]) == Ordering::Less,
        "the probability never increases as k grows",
    );

    let symmetric: bool = p(4, 0, 0) == p(4, 0, 7) && p(4, 0, 0) == p(4, 7, 0) && p(4, 0, 0) == p(4, 7, 7);
    let m: Fraction = p(5, 2, 6);
    let mirrored: bool = m == p(5, 5, 1) && m == p(5, 2, 1) && m == p(5, 5, 6);
    t.check(
        7,
        symmetric && mirrored,
        "the four corners (and mirror-image squares) give identical answers",
    );

    let result: Fraction = p(7, 4, 4);
    let denominator_ok: bool = result.denominator_divides_pow8(7);
    t.check(
        8,
        denominator_ok
            && result.compare_to(&Fraction::zero()) == Ordering::Greater
            && result.compare_to(&Fraction::one()) == Ordering::Less,
        &format!("exact result for k = 7: a fraction with denominator dividing 8^7 | Got: {}", result),
    );

    let after100: f64 = p(100, 3, 3).double_value();
    t.check(
        9,
        0.0 < after100 && after100 < 1e-6,
        &format!("after 100 moves the knight has almost surely fallen off ({:.3e})", after100),
    );

    let mut bad10: Vec<String> = Vec::new();
    for size in 3..=5i32 {
        let size_starts: Vec<(i32, i32)> = vec![(0, 0), (1, 1), (size - 1, 1)];
        for k in 0..5 {
            for s in size_starts.iter() {
                let got: Fraction = knight_stay_probability(k, s.0, s.1, size).unwrap();
                if got != knight_stay_probability_by_paths(k, s.0, s.1, size) {
                    bad10.push(format!("({}, {}, {},{})", size, k, s.0, s.1));
                }
            }
        }
    }
    let ok: bool = bad10.is_empty()
        && knight_stay_probability(1, 1, 1, 3).unwrap() == Fraction::zero()
        && knight_stay_probability(1, 0, 0, 5).unwrap() == Fraction::of(1, 4).unwrap();
    t.check(
        10,
        ok,
        &format!(
            "other board sizes (3, 4, 5) match path counting; on a 3 x 3 board no jump from the centre stays on | Bad: {:?}",
            bad10
        ),
    );

    let invalid: Vec<(i32, i32, i32)> = vec![(-1, 0, 0), (1, 8, 0), (1, 0, -1)];
    let mut errors: Vec<String> = Vec::new();
    for a in invalid.iter() {
        if knight_stay_probability_8x8(a.0, a.1, a.2).is_ok() {
            errors.push(format!("({}, {},{})", a.0, a.1, a.2));
        }
    }
    t.check(
        11,
        errors.is_empty(),
        &format!("negative k or an off-board start returns an error | Accepted: {:?}", errors),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
