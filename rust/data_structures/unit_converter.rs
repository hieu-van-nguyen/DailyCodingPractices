// This problem was asked by Jane Street.
//
// The United States uses the imperial system of weights and measures, which
// means that there are many different, seemingly arbitrary units to measure
// distance. There are 12 inches in a foot, 3 feet in a yard, 22 yards in a
// chain, and so on.
//
// Create a data structure that can efficiently convert a certain quantity of
// one unit to the correct amount of any other unit. You should also allow for
// additional units to be added to the system.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::collections::{HashMap, HashSet};
use std::fmt;

// ---------------------------------------------------------------------------------------------------------
// Minimal arbitrary-precision unsigned integer (the Java used BigInteger; 2^19999 appears in the tests).
// Little-endian u32 limbs, always normalised (no high zero limbs; zero is the empty vector).
// ---------------------------------------------------------------------------------------------------------

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigUint {
    limbs: Vec<u32>,
}

fn gcd_u64(a: u64, b: u64) -> u64 {
    let mut x: u64 = a;
    let mut y: u64 = b;
    while y != 0 {
        let r: u64 = x % y;
        x = y;
        y = r;
    }
    x
}

impl BigUint {
    pub fn zero() -> BigUint {
        BigUint { limbs: Vec::new() }
    }

    pub fn one() -> BigUint {
        BigUint { limbs: vec![1u32] }
    }

    pub fn from_u64(v: u64) -> BigUint {
        let mut limbs: Vec<u32> = Vec::new();
        let low: u32 = (v & 0xffff_ffff) as u32;
        let high: u32 = (v >> 32) as u32;
        limbs.push(low);
        limbs.push(high);
        let mut r = BigUint { limbs };
        r.normalize();
        r
    }

    fn normalize(&mut self) {
        while let Some(&last) = self.limbs.last() {
            if last == 0 {
                self.limbs.pop();
            } else {
                break;
            }
        }
    }

    pub fn is_zero(&self) -> bool {
        self.limbs.is_empty()
    }

    pub fn is_one(&self) -> bool {
        self.limbs.len() == 1 && self.limbs[0] == 1
    }

    /// Only valid when the value has at most two limbs.
    fn to_u64(&self) -> u64 {
        let mut v: u64 = 0;
        if self.limbs.len() > 0 {
            v |= self.limbs[0] as u64;
        }
        if self.limbs.len() > 1 {
            v |= (self.limbs[1] as u64) << 32;
        }
        v
    }

    fn compare(&self, other: &BigUint) -> Ordering {
        if self.limbs.len() != other.limbs.len() {
            return self.limbs.len().cmp(&other.limbs.len());
        }
        let mut i = self.limbs.len();
        while i > 0 {
            i -= 1;
            if self.limbs[i] != other.limbs[i] {
                return self.limbs[i].cmp(&other.limbs[i]);
            }
        }
        Ordering::Equal
    }

    pub fn mul(&self, other: &BigUint) -> BigUint {
        if self.is_zero() || other.is_zero() {
            return BigUint::zero();
        }
        let a: &Vec<u32> = &self.limbs;
        let b: &Vec<u32> = &other.limbs;
        let mut res: Vec<u32> = vec![0u32; a.len() + b.len()];
        for i in 0..a.len() {
            let mut carry: u64 = 0;
            let ai: u64 = a[i] as u64;
            for j in 0..b.len() {
                let cur: u64 = (res[i + j] as u64) + ai * (b[j] as u64) + carry;
                res[i + j] = (cur & 0xffff_ffff) as u32;
                carry = cur >> 32;
            }
            res[i + b.len()] = carry as u32;
        }
        let mut r = BigUint { limbs: res };
        r.normalize();
        r
    }

    /// self - other, requires self >= other.
    fn sub(&self, other: &BigUint) -> BigUint {
        let mut res: Vec<u32> = Vec::with_capacity(self.limbs.len());
        let mut borrow: i64 = 0;
        for i in 0..self.limbs.len() {
            let a: i64 = self.limbs[i] as i64;
            let b: i64 = if i < other.limbs.len() { other.limbs[i] as i64 } else { 0 };
            let mut d: i64 = a - b - borrow;
            if d < 0 {
                d += 1i64 << 32;
                borrow = 1;
            } else {
                borrow = 0;
            }
            res.push(d as u32);
        }
        let mut r = BigUint { limbs: res };
        r.normalize();
        r
    }

    fn shl(&self, bits: usize) -> BigUint {
        if self.is_zero() {
            return BigUint::zero();
        }
        let limb_shift: usize = bits / 32;
        let bit_shift: u32 = (bits % 32) as u32;
        let mut res: Vec<u32> = vec![0u32; limb_shift];
        if bit_shift == 0 {
            res.extend_from_slice(&self.limbs);
        } else {
            let mut carry: u32 = 0;
            for &l in self.limbs.iter() {
                res.push((l << bit_shift) | carry);
                carry = l >> (32 - bit_shift);
            }
            if carry != 0 {
                res.push(carry);
            }
        }
        let mut r = BigUint { limbs: res };
        r.normalize();
        r
    }

    fn shr(&self, bits: usize) -> BigUint {
        let limb_shift: usize = bits / 32;
        if limb_shift >= self.limbs.len() {
            return BigUint::zero();
        }
        let bit_shift: u32 = (bits % 32) as u32;
        let src: &[u32] = &self.limbs[limb_shift..];
        let mut res: Vec<u32> = Vec::with_capacity(src.len());
        if bit_shift == 0 {
            res.extend_from_slice(src);
        } else {
            for i in 0..src.len() {
                let lo: u32 = src[i] >> bit_shift;
                let hi: u32 = if i + 1 < src.len() { src[i + 1] << (32 - bit_shift) } else { 0 };
                res.push(lo | hi);
            }
        }
        let mut r = BigUint { limbs: res };
        r.normalize();
        r
    }

    fn trailing_zeros(&self) -> usize {
        for i in 0..self.limbs.len() {
            if self.limbs[i] != 0 {
                return i * 32 + self.limbs[i].trailing_zeros() as usize;
            }
        }
        0
    }

    fn bit_len(&self) -> usize {
        if self.limbs.is_empty() {
            return 0;
        }
        let top: u32 = self.limbs[self.limbs.len() - 1];
        (self.limbs.len() - 1) * 32 + (32 - top.leading_zeros() as usize)
    }

    fn bit(&self, i: usize) -> bool {
        ((self.limbs[i / 32] >> ((i % 32) as u32)) & 1) == 1
    }

    /// In-place self = self * 2 + bit.
    fn shl1_or(&mut self, bit: u32) {
        let mut carry: u32 = bit;
        for l in self.limbs.iter_mut() {
            let next: u32 = *l >> 31;
            *l = (*l << 1) | carry;
            carry = next;
        }
        if carry != 0 {
            self.limbs.push(carry);
        }
    }

    /// Divides by a divisor that fits in a u64 (non-zero). Returns (quotient, remainder).
    fn divmod_small(&self, d: u64) -> (BigUint, u64) {
        let divisor: u128 = d as u128;
        let mut q: Vec<u32> = vec![0u32; self.limbs.len()];
        let mut rem: u128 = 0;
        let mut i = self.limbs.len();
        while i > 0 {
            i -= 1;
            let cur: u128 = (rem << 32) | (self.limbs[i] as u128);
            q[i] = (cur / divisor) as u32;
            rem = cur % divisor;
        }
        let mut quotient = BigUint { limbs: q };
        quotient.normalize();
        (quotient, rem as u64)
    }

    /// Division with remainder; the divisor must be non-zero.
    fn divmod(&self, d: &BigUint) -> (BigUint, BigUint) {
        if self.compare(d) == Ordering::Less {
            return (BigUint::zero(), self.clone());
        }
        if d.limbs.len() <= 2 {
            let (q, r) = self.divmod_small(d.to_u64());
            return (q, BigUint::from_u64(r));
        }
        // bitwise shift-subtract long division (only reached for big divisors)
        let mut q: Vec<u32> = vec![0u32; self.limbs.len()];
        let mut r = BigUint::zero();
        let mut i = self.bit_len();
        while i > 0 {
            i -= 1;
            let b: u32 = if self.bit(i) { 1 } else { 0 };
            r.shl1_or(b);
            if r.compare(d) != Ordering::Less {
                r = r.sub(d);
                q[i / 32] |= 1u32 << ((i % 32) as u32);
            }
        }
        let mut quotient = BigUint { limbs: q };
        quotient.normalize();
        (quotient, r)
    }

    pub fn gcd(a: &BigUint, b: &BigUint) -> BigUint {
        if a.is_zero() {
            return b.clone();
        }
        if b.is_zero() {
            return a.clone();
        }
        if a.is_one() || b.is_one() {
            return BigUint::one();
        }
        if b.limbs.len() <= 2 {
            let bs: u64 = b.to_u64();
            let r: u64 = a.divmod_small(bs).1;
            return BigUint::from_u64(gcd_u64(bs, r));
        }
        if a.limbs.len() <= 2 {
            let as_small: u64 = a.to_u64();
            let r: u64 = b.divmod_small(as_small).1;
            return BigUint::from_u64(gcd_u64(as_small, r));
        }
        // binary gcd
        let kx: usize = a.trailing_zeros();
        let ky: usize = b.trailing_zeros();
        let k: usize = if kx < ky { kx } else { ky };
        let mut x: BigUint = a.shr(kx);
        let mut y: BigUint = b.shr(ky);
        loop {
            match x.compare(&y) {
                Ordering::Equal => break,
                Ordering::Greater => {
                    x = x.sub(&y);
                    let tz: usize = x.trailing_zeros();
                    x = x.shr(tz);
                }
                Ordering::Less => {
                    y = y.sub(&x);
                    let tz: usize = y.trailing_zeros();
                    y = y.shr(tz);
                }
            }
        }
        x.shl(k)
    }

    /// 2^k
    pub fn pow2(k: usize) -> BigUint {
        BigUint::one().shl(k)
    }
}

impl fmt::Display for BigUint {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        if self.is_zero() {
            return write!(f, "0");
        }
        let mut chunks: Vec<u64> = Vec::new();
        let mut cur: BigUint = self.clone();
        while !cur.is_zero() {
            let (q, r) = cur.divmod_small(1_000_000_000);
            chunks.push(r);
            cur = q;
        }
        let mut out = String::new();
        let mut i = chunks.len();
        let mut first = true;
        while i > 0 {
            i -= 1;
            if first {
                out.push_str(&format!("{}", chunks[i]));
                first = false;
            } else {
                out.push_str(&format!("{:09}", chunks[i]));
            }
        }
        write!(f, "{}", out)
    }
}

/// Exact rational number (BigUint numerator and sign / positive denominator, always in lowest terms); it plays
/// the role of Python's `fractions.Fraction`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Fraction {
    neg: bool,
    num: BigUint,
    den: BigUint,
}

impl Fraction {
    pub fn zero() -> Fraction {
        Fraction { neg: false, num: BigUint::zero(), den: BigUint::one() }
    }

    pub fn one() -> Fraction {
        Fraction { neg: false, num: BigUint::one(), den: BigUint::one() }
    }

    /// Builds sign * num / den (den must be non-zero) in lowest terms.
    fn normalized(neg: bool, num: BigUint, den: BigUint) -> Fraction {
        if num.is_zero() {
            return Fraction::zero();
        }
        let g: BigUint = BigUint::gcd(&num, &den);
        if g.is_one() {
            return Fraction { neg, num, den };
        }
        let n: BigUint = num.divmod(&g).0;
        let d: BigUint = den.divmod(&g).0;
        Fraction { neg, num: n, den: d }
    }

    /// Builds numerator / denominator; a zero denominator returns Err (Java: ArithmeticException).
    pub fn of_ratio(numerator: i64, denominator: i64) -> Result<Fraction, String> {
        if denominator == 0 {
            return Err("zero denominator".to_string());
        }
        let neg: bool = (numerator < 0) != (denominator < 0);
        let n: BigUint = BigUint::from_u64(numerator.unsigned_abs());
        let d: BigUint = BigUint::from_u64(denominator.unsigned_abs());
        Ok(Fraction::normalized(neg, n, d))
    }

    pub fn of(value: i64) -> Fraction {
        Fraction::normalized(value < 0, BigUint::from_u64(value.unsigned_abs()), BigUint::one())
    }

    pub fn of_big(value: BigUint) -> Fraction {
        Fraction::normalized(false, value, BigUint::one())
    }

    pub fn multiply(&self, other: &Fraction) -> Fraction {
        Fraction::normalized(
            self.neg != other.neg,
            self.num.mul(&other.num),
            self.den.mul(&other.den),
        )
    }

    /// A zero divisor returns Err (Java: ArithmeticException).
    pub fn divide(&self, other: &Fraction) -> Result<Fraction, String> {
        if other.num.is_zero() {
            return Err("division by zero".to_string());
        }
        Ok(Fraction::normalized(
            self.neg != other.neg,
            self.num.mul(&other.den),
            self.den.mul(&other.num),
        ))
    }

    pub fn signum(&self) -> i32 {
        if self.num.is_zero() {
            0
        } else if self.neg {
            -1
        } else {
            1
        }
    }

    pub fn compare_to(&self, other: &Fraction) -> Ordering {
        if self.neg != other.neg {
            return if self.neg { Ordering::Less } else { Ordering::Greater };
        }
        let left: BigUint = self.num.mul(&other.den);
        let right: BigUint = other.num.mul(&self.den);
        let c: Ordering = left.compare(&right);
        if self.neg {
            c.reverse()
        } else {
            c
        }
    }
}

impl fmt::Display for Fraction {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let sign: &str = if self.neg { "-" } else { "" };
        if self.den.is_one() {
            write!(f, "{}{}", sign, self.num)
        } else {
            write!(f, "{}{}/{}", sign, self.num, self.den)
        }
    }
}

/// Error kinds mirroring the Java exceptions.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ConvError {
    NoSuchElement(String),
    IllegalArgument(String),
    Arithmetic(String),
}

impl From<String> for ConvError {
    fn from(s: String) -> ConvError {
        ConvError::Arithmetic(s)
    }
}

/// Converts between units that are related by fixed ratios, with units added one relationship at a time:
/// add_relation("foot", 12, "inch") records that 1 foot = 12 inch.
///
/// Structure: a weighted union-find forest. Every unit points to a parent and stores `ratio`, the number
/// of PARENT units in one of itself. Units in the same family share a root, and the product of ratios along a
/// unit's path to the root says how many roots equal one of it. A conversion is then just two such products
/// divided: quantity * (from -> root) / (to -> root). Path compression flattens the paths as they are traversed, so
/// repeated conversions are close to O(1) (amortised O(alpha(n)), without having to search a graph for a route
/// each time).
///
/// Everything is kept as exact `Fraction`s, so converting 1 mile to inches and back returns exactly 1,
/// with no floating point drift. Adding a relationship that joins two existing families merges them; one that
/// contradicts what is already known (for example 1 foot = 13 inch) returns `ConvError::IllegalArgument`, as
/// does a non-positive ratio. An unknown unit returns `ConvError::NoSuchElement`.
///
/// Time Complexity: add_relation / convert amortised O(alpha(n)) fraction operations
/// Space Complexity: O(n) units
pub struct UnitConverter {
    parent: HashMap<String, String>,
    ratio: HashMap<String, Fraction>, // how many of the parent unit equal ONE of this unit
}

impl UnitConverter {
    pub fn new() -> UnitConverter {
        UnitConverter { parent: HashMap::new(), ratio: HashMap::new() }
    }

    pub fn contains(&self, unit: &str) -> bool {
        self.parent.contains_key(unit)
    }

    /// All known units in sorted order.
    pub fn units(&self) -> Vec<String> {
        let mut v: Vec<String> = Vec::new();
        for k in self.parent.keys() {
            v.push(k.clone());
        }
        v.sort();
        v
    }

    /// Adds a unit with no relationships yet (it can only convert to itself until related to another).
    pub fn add_unit(&mut self, unit: &str) {
        if !self.parent.contains_key(unit) {
            self.parent.insert(unit.to_string(), unit.to_string());
            self.ratio.insert(unit.to_string(), Fraction::one());
        }
    }

    /// Returns the root of the unit's family and flattens the path (iteratively, so very long chains are fine).
    fn find(&mut self, unit: &str) -> Result<String, ConvError> {
        if !self.parent.contains_key(unit) {
            return Err(ConvError::NoSuchElement(format!("unknown unit '{}'", unit)));
        }
        let mut path: Vec<String> = Vec::new();
        let mut current: String = unit.to_string();
        loop {
            let p: String = match self.parent.get(&current) {
                Some(p) => p.clone(),
                None => return Err(ConvError::NoSuchElement(format!("unknown unit '{}'", current))),
            };
            if p == current {
                break;
            }
            path.push(current);
            current = p;
        }
        let root: String = current;
        let mut running: Fraction = Fraction::one();
        let mut i = path.len();
        while i > 0 {
            // from the node nearest the root outward
            i -= 1;
            let node: String = path[i].clone();
            let r: Fraction = match self.ratio.get(&node) {
                Some(r) => r.clone(),
                None => return Err(ConvError::NoSuchElement(format!("unknown unit '{}'", node))),
            };
            running = running.multiply(&r);
            self.ratio.insert(node.clone(), running.clone());
            self.parent.insert(node, root.clone());
        }
        Ok(root)
    }

    /// The unit's root and how many roots equal one of that unit.
    fn to_root(&mut self, unit: &str) -> Result<(String, Fraction), ConvError> {
        let root: String = self.find(unit)?;
        if unit == root.as_str() {
            return Ok((root, Fraction::one()));
        }
        let in_roots: Fraction = match self.ratio.get(unit) {
            Some(r) => r.clone(),
            None => return Err(ConvError::NoSuchElement(format!("unknown unit '{}'", unit))),
        };
        Ok((root, in_roots))
    }

    pub fn add_relation_int(&mut self, unit: &str, amount: i64, other: &str) -> Result<(), ConvError> {
        self.add_relation(unit, &Fraction::of(amount), other)
    }

    /// Records that 1 `unit` = `amount` `other`. Either unit may be new.
    pub fn add_relation(&mut self, unit: &str, amount: &Fraction, other: &str) -> Result<(), ConvError> {
        if amount.signum() <= 0 {
            return Err(ConvError::IllegalArgument("the ratio must be positive".to_string()));
        }
        self.add_unit(unit);
        self.add_unit(other);
        let (u_root, u_in): (String, Fraction) = self.to_root(unit)?;
        let (o_root, o_in): (String, Fraction) = self.to_root(other)?;
        if u_root == o_root {
            if u_in != amount.multiply(&o_in) {
                return Err(ConvError::IllegalArgument(format!(
                    "1 {} = {} {} contradicts the ratios already known",
                    unit, amount, other
                )));
            }
            return Ok(());
        }
        // Attach unit's root under other's root. One unit root equals (amount * otherInRoots / unitInRoots) other roots.
        let new_ratio: Fraction = amount.multiply(&o_in).divide(&u_in)?;
        self.parent.insert(u_root.clone(), o_root);
        self.ratio.insert(u_root, new_ratio);
        Ok(())
    }

    pub fn convert_int(&mut self, quantity: i64, from_unit: &str, to_unit: &str) -> Result<Fraction, ConvError> {
        self.convert(&Fraction::of(quantity), from_unit, to_unit)
    }

    /// `quantity` of `from_unit` expressed in `to_unit`, as an exact Fraction.
    /// `NoSuchElement` if a unit is unknown; `IllegalArgument` if the two units are
    /// not related (for example a length and a weight).
    pub fn convert(&mut self, quantity: &Fraction, from_unit: &str, to_unit: &str) -> Result<Fraction, ConvError> {
        let (from_root, from_in): (String, Fraction) = self.to_root(from_unit)?;
        let (to_root, to_in): (String, Fraction) = self.to_root(to_unit)?;
        if from_root != to_root {
            return Err(ConvError::IllegalArgument(format!(
                "'{}' and '{}' are not related",
                from_unit, to_unit
            )));
        }
        let result: Fraction = quantity.multiply(&from_in).divide(&to_in)?;
        Ok(result)
    }
}

/// The chain of units from the prompt, extended with furlongs and miles.
pub fn imperial_lengths() -> UnitConverter {
    let mut converter = UnitConverter::new();
    let _ = converter.add_relation_int("foot", 12, "inch");
    let _ = converter.add_relation_int("yard", 3, "foot");
    let _ = converter.add_relation_int("chain", 22, "yard");
    let _ = converter.add_relation_int("furlong", 10, "chain");
    let _ = converter.add_relation_int("mile", 8, "furlong");
    converter
}

/// One raw relationship: 1 unit = amount other.
#[derive(Debug, Clone)]
pub struct Relation {
    unit: String,
    amount: Fraction,
    other: String,
}

/// Independent oracle: keep the raw relations as a graph (1 a = r b gives the edge a -> b with factor r and
/// b -> a with 1/r) and multiply the factors along a path found by depth-first search.
pub fn convert_by_search(
    relations: &[Relation],
    quantity: &Fraction,
    from_unit: &str,
    to_unit: &str,
) -> Result<Fraction, ConvError> {
    let mut graph: HashMap<String, Vec<(String, Fraction)>> = HashMap::new();
    for r in relations.iter() {
        graph
            .entry(r.unit.clone())
            .or_insert_with(Vec::new)
            .push((r.other.clone(), r.amount.clone()));
        let inverse: Fraction = Fraction::one().divide(&r.amount)?;
        graph
            .entry(r.other.clone())
            .or_insert_with(Vec::new)
            .push((r.unit.clone(), inverse));
    }
    let mut stack: Vec<(String, Fraction)> = Vec::new();
    stack.push((from_unit.to_string(), quantity.clone()));
    let mut seen: HashSet<String> = HashSet::new();
    seen.insert(from_unit.to_string());
    while let Some((unit, value)) = stack.pop() {
        if unit == to_unit {
            return Ok(value);
        }
        if let Some(edges) = graph.get(&unit) {
            for (next, factor) in edges.iter() {
                if seen.insert(next.clone()) {
                    stack.push((next.clone(), value.multiply(factor)));
                }
            }
        }
    }
    Err(ConvError::IllegalArgument("not related".to_string()))
}

// --- Test Suite ---

struct Rng(u64);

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

    fn next_int(&mut self, bound: u64) -> u64 {
        self.next_u64() % bound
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

fn f(n: i64) -> Fraction {
    Fraction::of(n)
}

fn f2(n: i64, d: i64) -> Fraction {
    match Fraction::of_ratio(n, d) {
        Ok(v) => v,
        Err(_) => Fraction::zero(),
    }
}

fn fdiv(a: &Fraction, b: &Fraction) -> Fraction {
    match a.divide(b) {
        Ok(v) => v,
        Err(_) => Fraction::zero(),
    }
}

/// True when converting `q` of `a` into `b` succeeds and equals `expected`.
fn conv_eq(c: &mut UnitConverter, q: i64, a: &str, b: &str, expected: &Fraction) -> bool {
    match c.convert_int(q, a, b) {
        Ok(v) => v == *expected,
        Err(_) => false,
    }
}

fn name_of(i: usize) -> String {
    format!("u{}", i)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut imperial = imperial_lengths();
    let ok1: bool = conv_eq(&mut imperial, 1, "foot", "inch", &f(12))
        && conv_eq(&mut imperial, 1, "yard", "foot", &f(3))
        && conv_eq(&mut imperial, 1, "chain", "yard", &f(22));
    t.check(1, ok1, "the prompt's relationships: 12 in/ft, 3 ft/yd, 22 yd/chain");
    let ok2: bool = conv_eq(&mut imperial, 1, "mile", "inch", &f(63360))
        && conv_eq(&mut imperial, 1, "mile", "foot", &f(5280));
    t.check(2, ok2, "chaining: a mile is 5280 feet and 63360 inches");
    let ok3: bool = conv_eq(&mut imperial, 63360, "inch", "mile", &f(1))
        && conv_eq(&mut imperial, 5280, "foot", "mile", &f(1));
    t.check(3, ok3, "the reverse direction is exact (no floating point drift)");
    let ok4: bool = conv_eq(&mut imperial, 1, "inch", "chain", &f2(1, 792))
        && conv_eq(&mut imperial, 3, "yard", "yard", &f(3));
    t.check(4, ok4, "one inch is exactly 1/792 chain, and a unit converts to itself");

    let _ = imperial.add_relation("rod", &f2(11, 2), "yard");
    let _ = imperial.add_relation_int("league", 3, "mile");
    let ok5: bool = conv_eq(&mut imperial, 4, "rod", "foot", &f(66))
        && conv_eq(&mut imperial, 1, "league", "foot", &f(15840))
        && conv_eq(&mut imperial, 1, "chain", "rod", &f(4));
    t.check(
        5,
        ok5,
        "units can be added later, by relating them to any unit already known (rod = 5.5 yd, league = 3 mi)",
    );

    let mut weights = UnitConverter::new();
    let _ = weights.add_relation_int("pound", 16, "ounce");
    let _ = weights.add_relation_int("stone", 14, "pound");
    let _ = weights.add_relation_int("ton", 160, "stone");
    let mut ok: bool = conv_eq(&mut weights, 1, "ton", "ounce", &f(35840));
    let mut unrelated: bool;
    unrelated = matches!(
        weights.convert_int(1, "pound", "inch"),
        Err(ConvError::NoSuchElement(_))
    );
    t.check(
        6,
        ok && unrelated,
        "weights work too, and an unknown unit returns NoSuchElement",
    );

    let mut separate = UnitConverter::new();
    let _ = separate.add_relation_int("foot", 12, "inch");
    let _ = separate.add_relation_int("pound", 16, "ounce");
    unrelated = matches!(
        separate.convert_int(1, "foot", "ounce"),
        Err(ConvError::IllegalArgument(_))
    );
    let _ = separate.add_relation_int("hand", 4, "inch");
    ok = conv_eq(&mut separate, 3, "foot", "hand", &f(9)) && unrelated;
    t.check(
        7,
        ok,
        "unrelated families return IllegalArgument until a relationship links them (here the families stay apart, then a new unit joins one)",
    );

    let mut merge = UnitConverter::new();
    let _ = merge.add_relation_int("b", 2, "a");
    let _ = merge.add_relation_int("d", 3, "c");
    let _ = merge.add_relation_int("c", 5, "a"); // joins the two families: 1 c = 5 a, so 1 d = 15 a and 1 b = 2 a
    ok = conv_eq(&mut merge, 1, "d", "b", &f2(15, 2)) && conv_eq(&mut merge, 1, "b", "d", &f2(2, 15));
    t.check(8, ok, "a relationship between two existing families merges them (1 d = 7.5 b)");

    let bad_actions: Vec<(&str, i64, &str)> = vec![
        ("foot", 13, "inch"),
        ("inch", 2, "foot"),
        ("yard", 0, "foot"),
        ("yard", -3, "foot"),
        ("mile", 5000, "foot"),
    ];
    let mut errors: Vec<String> = Vec::new();
    for &(unit, amount, other) in bad_actions.iter() {
        match imperial.add_relation_int(unit, amount, other) {
            Err(ConvError::IllegalArgument(_)) => {}
            _ => errors.push("accepted".to_string()),
        }
    }
    ok = errors.is_empty()
        && conv_eq(&mut imperial, 1, "foot", "inch", &f(12))
        && conv_eq(&mut imperial, 1, "mile", "foot", &f(5280));
    t.check(
        9,
        ok,
        "contradictory or non-positive relationships return IllegalArgument and leave the existing ratios intact",
    );

    let mut rng = Rng::new(136);
    let mut bad: Vec<String> = Vec::new();
    for round in 0..300u32 {
        let count: usize = 2 + rng.next_int(8) as usize;
        let mut value: Vec<Fraction> = Vec::new(); // each unit's hidden size
        for i in 0..count {
            let n: i64 = 1 + rng.next_int(12) as i64;
            let d: i64 = 1 + rng.next_int(12) as i64;
            value.push(f2(n, d));
        }
        let mut converter = UnitConverter::new();
        let mut relations: Vec<Relation> = Vec::new();
        let mut order: Vec<usize> = Vec::new();
        for i in 0..count {
            order.push(i);
        }
        // Fisher-Yates shuffle (the Java used Collections.shuffle with the seeded Random)
        let mut k = order.len();
        while k > 1 {
            let j: usize = rng.next_int(k as u64) as usize;
            order.swap(k - 1, j);
            k -= 1;
        }
        for index in 1..order.len() {
            let unit: usize = order[index];
            let other: usize = order[rng.next_int(index as u64) as usize];
            let r: Fraction = fdiv(&value[unit], &value[other]);
            relations.push(Relation { unit: name_of(unit), amount: r.clone(), other: name_of(other) });
            if converter.add_relation(&name_of(unit), &r, &name_of(other)).is_err() {
                bad.push(format!("add {}->{}", name_of(unit), name_of(other)));
            }
        }
        for extra in 0..5u32 {
            // extra, consistent relationships between known units
            let i: usize = rng.next_int(count as u64) as usize;
            let j: usize = (i + 1 + rng.next_int((count - 1) as u64) as usize) % count;
            let r: Fraction = fdiv(&value[i], &value[j]);
            if converter.add_relation(&name_of(i), &r, &name_of(j)).is_err() {
                bad.push(format!("extra {}->{}", name_of(i), name_of(j)));
            }
        }
        for q in 0..20u32 {
            let i: usize = rng.next_int(count as u64) as usize;
            let j: usize = (i + 1 + rng.next_int((count - 1) as u64) as usize) % count;
            let a: String = name_of(i);
            let b: String = name_of(j);
            let qn: i64 = 1 + rng.next_int(50) as i64;
            let qd: i64 = 1 + rng.next_int(7) as i64;
            let quantity: Fraction = f2(qn, qd);
            let got: Fraction = match converter.convert(&quantity, &a, &b) {
                Ok(v) => v,
                Err(_) => {
                    bad.push(format!("{}->{}", a, b));
                    continue;
                }
            };
            let by_search: Option<Fraction> = match convert_by_search(&relations, &quantity, &a, &b) {
                Ok(v) => Some(v),
                Err(_) => None,
            };
            let truth: Fraction = fdiv(&quantity.multiply(&value[i]), &value[j]);
            if by_search != Some(got.clone()) || got != truth {
                bad.push(format!("{}->{}", a, b));
            }
        }
    }
    let shown: &[String] = &bad[0..std::cmp::min(2, bad.len())];
    t.check(
        10,
        bad.is_empty(),
        &format!(
            "300 seeded random unit systems (added in random order, with consistent extras): every conversion equals both a graph search and the hidden true ratio | Bad: {:?}",
            shown
        ),
    );

    let mut chain = UnitConverter::new();
    let mut chain_ok: bool = true;
    for i in 1..20_000usize {
        let unit: String = format!("u{}", i);
        let other: String = format!("u{}", i - 1);
        if chain.add_relation_int(&unit, 2, &other).is_err() {
            chain_ok = false;
        }
    }
    let power: BigUint = BigUint::pow2(19999);
    let forward: bool = match chain.convert_int(1, "u19999", "u0") {
        Ok(v) => v == Fraction::of_big(power.clone()),
        Err(_) => false,
    };
    let backward: bool = match chain.convert(&Fraction::of_big(power.clone()), "u0", "u19999") {
        Ok(v) => v == f(1),
        Err(_) => false,
    };
    ok = chain_ok && forward && backward;
    t.check(
        11,
        ok,
        "a chain of 20000 units converts end to end (and the paths get compressed on the way)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
