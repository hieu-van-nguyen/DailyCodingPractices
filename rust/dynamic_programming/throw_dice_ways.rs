// This problem was asked by Spotify.
//
// Write a function, throw_dice(N, faces, total), that determines how many
// ways it is possible to throw N dice with some number of faces each to get a
// specific total.
//
// For example, throw_dice(3, 6, 7) should equal 15

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::fmt;

/// Minimal unsigned big integer (base 10^9 limbs, little-endian, no trailing zero limbs; zero is the empty
/// vector) standing in for Java's BigInteger: the counts grow like faces^n (the tests use 6^60, which does
/// not fit in u128).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigUint {
    limbs: Vec<u32>,
}

const BASE: u64 = 1_000_000_000;

impl BigUint {
    pub fn zero() -> BigUint {
        BigUint { limbs: Vec::new() }
    }

    pub fn from_u64(value: u64) -> BigUint {
        let mut v = value;
        let mut limbs: Vec<u32> = Vec::new();
        while v > 0 {
            limbs.push((v % BASE) as u32);
            v /= BASE;
        }
        BigUint { limbs }
    }

    fn trim(&mut self) {
        while let Some(&last) = self.limbs.last() {
            if last == 0 {
                self.limbs.pop();
            } else {
                break;
            }
        }
    }

    pub fn add(&self, other: &BigUint) -> BigUint {
        let n = if self.limbs.len() > other.limbs.len() {
            self.limbs.len()
        } else {
            other.limbs.len()
        };
        let mut limbs: Vec<u32> = Vec::with_capacity(n + 1);
        let mut carry: u64 = 0;
        for i in 0..n {
            let a: u64 = if i < self.limbs.len() { self.limbs[i] as u64 } else { 0 };
            let b: u64 = if i < other.limbs.len() { other.limbs[i] as u64 } else { 0 };
            let s = a + b + carry;
            limbs.push((s % BASE) as u32);
            carry = s / BASE;
        }
        if carry > 0 {
            limbs.push(carry as u32);
        }
        BigUint { limbs }
    }

    /// Requires self >= other.
    pub fn sub(&self, other: &BigUint) -> BigUint {
        let mut limbs: Vec<u32> = Vec::with_capacity(self.limbs.len());
        let mut borrow: i64 = 0;
        for i in 0..self.limbs.len() {
            let a: i64 = self.limbs[i] as i64;
            let b: i64 = if i < other.limbs.len() { other.limbs[i] as i64 } else { 0 };
            let mut d = a - b - borrow;
            if d < 0 {
                d += BASE as i64;
                borrow = 1;
            } else {
                borrow = 0;
            }
            limbs.push(d as u32);
        }
        let mut r = BigUint { limbs };
        r.trim();
        r
    }

    pub fn mul_small(&self, m: u32) -> BigUint {
        let mut limbs: Vec<u32> = Vec::with_capacity(self.limbs.len() + 2);
        let mut carry: u64 = 0;
        for &l in self.limbs.iter() {
            let p = (l as u64) * (m as u64) + carry;
            limbs.push((p % BASE) as u32);
            carry = p / BASE;
        }
        while carry > 0 {
            limbs.push((carry % BASE) as u32);
            carry /= BASE;
        }
        let mut r = BigUint { limbs };
        r.trim();
        r
    }

    pub fn pow_small(base: u32, exp: u32) -> BigUint {
        let mut r = BigUint::from_u64(1);
        for _ in 0..exp {
            r = r.mul_small(base);
        }
        r
    }
}

impl fmt::Display for BigUint {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if self.limbs.is_empty() {
            return write!(f, "0");
        }
        let mut s = String::new();
        let last = self.limbs.len() - 1;
        s.push_str(&format!("{}", self.limbs[last]));
        for i in (0..last).rev() {
            s.push_str(&format!("{:09}", self.limbs[i]));
        }
        write!(f, "{}", s)
    }
}

/// Counts ordered outcomes (the dice are distinguishable: 1+2 and 2+1 are different throws), which is what
/// gives 15 for three six-sided dice summing to 7.
///
/// DP over the number of dice: ways[t] = number of ways the dice thrown so far sum to t. One more die adds a
/// value 1..faces, so
///
/// ```text
/// new[t] = ways[t-1] + ways[t-2] + ... + ways[t-faces],
/// ```
///
/// a window sum maintained incrementally (add the entering entry, drop the leaving one) instead of re-summed,
/// so one die costs O(total) rather than O(total * faces). Sums above `total` are never needed and are
/// not stored. The counts are `BigUint`s because they grow like faces^n (the tests use 6^60).
///
/// n = 0 dice has exactly one way to make a total of 0 and none to make anything else. Returns `Err` for
/// negative n or faces; a negative total has 0 ways. The table holds total + 1 entries.
///
/// Time Complexity: O(n * total)
/// Space Complexity: O(total)
pub fn throw_dice(n: i32, faces: i32, total: i32) -> Result<BigUint, String> {
    if n < 0 || faces < 0 {
        return Err("n and faces must not be negative".to_string());
    }
    if total < 0 {
        return Ok(BigUint::zero());
    }
    let total_u = total as usize;
    let faces_u = faces as usize;

    let mut ways: Vec<BigUint> = vec![BigUint::zero(); total_u + 1];
    ways[0] = BigUint::from_u64(1);
    for _die in 0..n {
        let mut next: Vec<BigUint> = Vec::with_capacity(total_u + 1);
        let mut window = BigUint::zero(); // sum of ways[t - faces .. t - 1]
        for t in 0..=total_u {
            next.push(window.clone());
            window = window.add(&ways[t]);
            if t >= faces_u {
                window = window.sub(&ways[t - faces_u]);
            }
        }
        ways = next;
    }
    Ok(ways[total_u].clone())
}

/// Independent oracle: enumerate every outcome (a plain recursion over the dice).
pub fn throw_dice_brute_force(n: i32, faces: i32, total: i32) -> i64 {
    if n == 0 {
        return if total == 0 { 1 } else { 0 };
    }
    let mut count: i64 = 0;
    for face in 1..=faces {
        count += throw_dice_brute_force(n - 1, faces, total - face);
    }
    count
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!(
            "Test {}: {} | {}",
            number,
            if ok { "PASS" } else { "FAIL" },
            description
        );
        if !ok {
            self.failures += 1;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let cases: Vec<[i32; 3]> = vec![
        [3, 6, 7],
        [2, 6, 7],
        [1, 6, 3],
        [1, 6, 7],
        [2, 6, 12],
        [2, 6, 13],
        [3, 6, 10],
        [3, 6, 3],
        [3, 6, 18],
        [3, 6, 2],
        [4, 6, 14],
        [2, 2, 3],
        [5, 1, 5],
        [0, 6, 0],
        [0, 6, 1],
        [3, 0, 0],
        [2, 6, -1],
    ];
    let expecteds: Vec<u64> = vec![15, 6, 1, 0, 1, 0, 27, 1, 1, 0, 146, 2, 1, 1, 0, 0, 0];
    let mut number: u32 = 0;
    for i in 0..cases.len() {
        number += 1;
        let result: BigUint = throw_dice(cases[i][0], cases[i][1], cases[i][2]).unwrap();
        t.check(
            number,
            result == BigUint::from_u64(expecteds[i]),
            &format!(
                "throw_dice({}, {}, {}) | Expected: {}, Got: {}",
                cases[i][0], cases[i][1], cases[i][2], expecteds[i], result
            ),
        );
    }

    number += 1;
    let mut bad: Vec<String> = Vec::new();
    for n in 0..5 {
        for faces in 0..6 {
            for total in -1..27 {
                let fast: BigUint = throw_dice(n, faces, total).unwrap();
                let slow: BigUint = BigUint::from_u64(throw_dice_brute_force(n, faces, total) as u64);
                if fast != slow {
                    bad.push(format!("({}, {}, {})", n, faces, total));
                }
            }
        }
    }
    let shown1: &[String] = &bad[..bad.len().min(3)];
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "n 0..4, faces 0..5, every total: matches full enumeration | Bad: {:?}",
            shown1
        ),
    );

    number += 1;
    let mut bad2: Vec<String> = Vec::new();
    for n in 1..7 {
        for faces in 1..8 {
            for total in 0..(n * faces + 3) {
                let a: BigUint = throw_dice(n, faces, total).unwrap();
                let b: BigUint = throw_dice(n, faces, n * (faces + 1) - total).unwrap();
                if a != b {
                    bad2.push(format!("({}, {}, {})", n, faces, total));
                }
            }
        }
    }
    let shown2: &[String] = &bad2[..bad2.len().min(3)];
    t.check(
        number,
        bad2.is_empty(),
        &format!(
            "symmetry: total t and N*(faces+1) - t have equally many ways | Bad: {:?}",
            shown2
        ),
    );

    number += 1;
    let n: i32 = 60;
    let faces: i32 = 6;
    let mut everything = BigUint::zero();
    for total in 0..=(n * faces) {
        let part: BigUint = throw_dice(n, faces, total).unwrap();
        everything = everything.add(&part);
    }
    t.check(
        number,
        everything == BigUint::pow_small(faces as u32, n as u32),
        "60 dice: counts over all totals add up to exactly 6^60",
    );

    number += 1;
    let invalid_args: Vec<[i32; 3]> = vec![[-1, 6, 3], [2, -1, 3]];
    for args2 in &invalid_args {
        let label = format!("({}, {}, {})", args2[0], args2[1], args2[2]);
        match throw_dice(args2[0], args2[1], args2[2]) {
            Ok(_) => {
                t.check(number, false, &format!("{} | Expected: Err", label));
            }
            Err(_) => {
                t.check(number, true, &format!("{} returns Err", label));
            }
        }
        number += 1;
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
