// This problem was asked by Two Sigma.
//
// Alice wants to join her school's Probability Student Club. Membership
// dues are computed via one of two simple probabilistic games.
//
// The first game: roll a die repeatedly. Stop rolling once you get a five
// followed by a six. Your number of rolls is the amount you pay, in
// dollars.
//
// The second game: same, except that the stopping condition is a five
// followed by a five.
//
// Which of the two games should Alice elect to play? Does it even matter?
// Write a program to simulate the two games and calculate their expected
// value.
//
// Answer: it matters. Game 1 (five then six) costs 36 dollars on average;
// game 2 (five then five) costs 42. Alice should choose the first game.
// Both patterns occur at the same long-run rate (one position in 36), but
// "55" can overlap itself (555 contains it twice) so its matches arrive in
// clumps and the first one takes longer. Concretely, after rolling a 5, a
// miss in game 1 can still be a 5, which keeps the partial match alive; a
// miss in game 2 is never a 5, so progress always resets to zero.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;
use std::fmt;

/// Exact rational number (i128 numerator / positive denominator, always in lowest terms), playing the
/// role of Python's `fractions.Fraction` for the Gaussian elimination below. The magnitudes involved
/// (patterns of length <= 4 over a six-sided die) comfortably fit in i128.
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
    pub const ZERO: Fraction = Fraction { num: 0, den: 1 };
    pub const ONE: Fraction = Fraction { num: 1, den: 1 };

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

    pub fn of(numerator: i64, denominator: i64) -> Fraction {
        Fraction::new(numerator as i128, denominator as i128)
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

/// Closed form for the expected number of rolls until `pattern` first appears as a consecutive run: the
/// sum of faces^k over every k for which the pattern's first k symbols equal its last k symbols (including
/// k = len(pattern) itself). Self-overlap adds terms, which is exactly why "55" takes longer than "56".
/// The result is an i64; an `Err` is returned if it would overflow (Java threw ArithmeticException).
///
/// Time Complexity: O(len(pattern)^2)
/// Space Complexity: O(1)
pub fn expected_rolls_formula(pattern: &[i32], faces: i64) -> Result<i64, String> {
    let n = pattern.len();
    let mut total: i64 = 0;
    let mut power: i64 = 1;
    for k in 1..=n {
        power = match power.checked_mul(faces) {
            Some(v) => v,
            None => return Err("long overflow".to_string()),
        };
        if &pattern[..k] == &pattern[n - k..] {
            total = match total.checked_add(power) {
                Some(v) => v,
                None => return Err("long overflow".to_string()),
            };
        }
    }
    Ok(total)
}

/// Same as `expected_rolls_formula` with a standard six-sided die.
pub fn expected_rolls_formula_d6(pattern: &[i32]) -> Result<i64, String> {
    expected_rolls_formula(pattern, 6)
}

/// Independent exact computation, by solving the linear equations of the pattern-matching automaton: state i
/// means "the last i rolls match the first i symbols of the pattern". E[i] = 1 + sum over each face of
/// (1/faces) * E[next state], with E[len(pattern)] = 0. The system is solved with Gaussian elimination in exact
/// fractions. All faces that do not occur in the pattern behave identically and are lumped into one "other"
/// symbol that always resets the state to 0.
pub fn expected_rolls_exact(pattern: &[i32], faces: i64) -> Result<Fraction, String> {
    let n = pattern.len();
    if n == 0 {
        return Err("pattern must not be empty".to_string());
    }
    let mut distinct: BTreeSet<i32> = BTreeSet::new();
    for &symbol in pattern.iter() {
        distinct.insert(symbol);
    }
    let other_faces: i64 = faces - distinct.len() as i64;

    // Equations: E[i] - sum_s w[s] * E[next(i, s)] = 1 for i < n; E[n] = 0.
    let mut matrix: Vec<Vec<Fraction>> = vec![vec![Fraction::ZERO; n + 1]; n];
    for i in 0..n {
        matrix[i][i] = matrix[i][i].plus(Fraction::ONE);
        for &symbol in distinct.iter() {
            let j = next_state(pattern, i, symbol);
            if j < n {
                matrix[i][j] = matrix[i][j].minus(Fraction::of(1, faces));
            }
        }
        // the "other" symbol always resets to state 0
        matrix[i][0] = matrix[i][0].minus(Fraction::of(other_faces, faces));
        matrix[i][n] = Fraction::ONE;
    }

    for col in 0..n {
        let mut pivot: i64 = -1;
        for r in col..n {
            if !matrix[r][col].is_zero() {
                pivot = r as i64;
                break;
            }
        }
        if pivot < 0 {
            return Err("singular system".to_string());
        }
        matrix.swap(col, pivot as usize);
        let scale = matrix[col][col];
        for c in 0..=n {
            matrix[col][c] = matrix[col][c].divided_by(scale);
        }
        for r in 0..n {
            if r != col && !matrix[r][col].is_zero() {
                let factor = matrix[r][col];
                for c in 0..=n {
                    let prod = factor.times(matrix[col][c]);
                    matrix[r][c] = matrix[r][c].minus(prod);
                }
            }
        }
    }
    Ok(matrix[0][n])
}

pub fn expected_rolls_exact_d6(pattern: &[i32]) -> Result<Fraction, String> {
    expected_rolls_exact(pattern, 6)
}

/// Automaton transition: longest prefix of the pattern that is a suffix of (first `state` symbols + symbol).
fn next_state(pattern: &[i32], state: usize, symbol: i32) -> usize {
    let n = pattern.len();
    let mut text: Vec<i32> = pattern[..state + 1].to_vec();
    text[state] = symbol;
    let max_len = if text.len() < n { text.len() } else { n };
    let mut length = max_len;
    while length >= 1 {
        let mut matches = true;
        let mut i = 0;
        while i < length && matches {
            matches = text[text.len() - length + i] == pattern[i];
            i += 1;
        }
        if matches {
            return length;
        }
        length -= 1;
    }
    0
}

/// Small splitmix64 generator (no external crates); Java used java.util.Random with a seed.
pub struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
    }
}

/// Plays one game and returns the number of rolls it took. The pattern must be non-empty.
pub fn simulate_game(pattern: &[i32], rng: &mut Rng, faces: u32) -> i32 {
    let mut recent: Vec<i32> = vec![0; pattern.len()]; // the last pattern.len() rolls, oldest first
    let mut rolls: i32 = 0;
    loop {
        recent.remove(0);
        recent.push(rng.next_int(faces) as i32 + 1);
        rolls += 1;
        if rolls as usize >= pattern.len() && recent.as_slice() == pattern {
            return rolls;
        }
    }
}

pub fn simulate_expected_rolls(pattern: &[i32], trials: i32, rng: &mut Rng) -> f64 {
    let mut total: i64 = 0;
    for _ in 0..trials {
        total += simulate_game(pattern, rng, 6) as i64;
    }
    total as f64 / trials as f64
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

fn main() {
    let mut t = Tester { failures: 0 };
    let game1: Vec<i32> = vec![5, 6];
    let game2: Vec<i32> = vec![5, 5];

    let result1: i64 = expected_rolls_formula_d6(&game1).unwrap();
    let result2: i64 = expected_rolls_formula_d6(&game2).unwrap();
    t.check(1, result1 == 36, &format!("game 1 (five then six), formula | Expected: 36, Got: {}", result1));
    t.check(2, result2 == 42, &format!("game 2 (five then five), formula | Expected: 42, Got: {}", result2));

    let exact1: Fraction = expected_rolls_exact_d6(&game1).unwrap();
    let exact2: Fraction = expected_rolls_exact_d6(&game2).unwrap();
    t.check(
        3,
        exact1 == Fraction::of(36, 1) && exact2 == Fraction::of(42, 1),
        &format!("exact automaton solve agrees: 36 and 42 | Got: {}, {}", exact1, exact2),
    );

    let others: Vec<Vec<i32>> = vec![
        vec![1],
        vec![1, 2],
        vec![1, 1],
        vec![1, 2, 1],
        vec![3, 3, 3],
        vec![1, 2, 3],
        vec![2, 1, 2, 1],
        vec![4, 4, 5],
    ];
    let mut ok = true;
    for p in others.iter() {
        let formula: i64 = expected_rolls_formula_d6(p).unwrap();
        let exact: Fraction = expected_rolls_exact_d6(p).unwrap();
        ok = ok && Fraction::of(formula, 1) == exact;
    }
    t.check(4, ok, "formula equals the exact solver on 8 other patterns, incl. overlapping ones");

    t.check(5, result1 < result2, "game 1 is cheaper, so Alice should pick it");

    // Single-symbol check with a known answer: waiting for one specific face takes 6 rolls on average.
    let single: Vec<i32> = vec![3];
    t.check(6, expected_rolls_formula_d6(&single) == Ok(6), "one specific face: 6 rolls");

    // Seeded Monte Carlo: deterministic, loose tolerance against the exact answers.
    let mut rng = Rng::new(2026);
    let sim1: f64 = simulate_expected_rolls(&game1, 30000, &mut rng);
    let sim2: f64 = simulate_expected_rolls(&game2, 30000, &mut rng);
    ok = (sim1 - 36.0).abs() < 1.5 && (sim2 - 42.0).abs() < 1.5 && sim1 < sim2;
    t.check(
        7,
        ok,
        &format!("seeded simulation (30000 games each) is near 36 and 42 | Got: {:.2}, {:.2}", sim1, sim2),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
