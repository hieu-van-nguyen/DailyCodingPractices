// This problem was asked by Microsoft.
//
// Write a program to determine how many distinct ways there are to create a
// max heap from a list of N given integers.
//
// For example, if N = 3, and our integers are [1, 2, 3], there are two ways,
// shown below.
//
//   3      3
//  / \    / \
// 1   2  2   1

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::collections::HashMap;
use std::collections::HashSet;
use std::hash::Hash;

// --- Minimal unsigned big integer (stand-in for java.math.BigInteger; std has no bignum) ---

/// Little-endian base 2^32 limbs, no trailing zero limbs (zero is the empty vector).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigUint {
    limbs: Vec<u32>,
}

impl BigUint {
    fn normalize(&mut self) {
        while !self.limbs.is_empty() && self.limbs[self.limbs.len() - 1] == 0 {
            self.limbs.pop();
        }
    }

    pub fn from_u64(value: u64) -> BigUint {
        let mut r = BigUint { limbs: vec![value as u32, (value >> 32) as u32] };
        r.normalize();
        r
    }

    pub fn is_zero(&self) -> bool {
        self.limbs.is_empty()
    }

    pub fn mul_small(&self, m: u32) -> BigUint {
        let mut out: Vec<u32> = Vec::new();
        let mut carry: u64 = 0;
        for i in 0..self.limbs.len() {
            let cur = (self.limbs[i] as u64) * (m as u64) + carry;
            out.push(cur as u32);
            carry = cur >> 32;
        }
        if carry > 0 {
            out.push(carry as u32);
        }
        let mut r = BigUint { limbs: out };
        r.normalize();
        r
    }

    /// Schoolbook multiplication.
    pub fn mul(&self, other: &BigUint) -> BigUint {
        if self.is_zero() || other.is_zero() {
            return BigUint { limbs: Vec::new() };
        }
        let a_len = self.limbs.len();
        let b_len = other.limbs.len();
        let mut res: Vec<u32> = vec![0; a_len + b_len];
        for i in 0..a_len {
            let mut carry: u64 = 0;
            for j in 0..b_len {
                let cur = (res[i + j] as u64) + (self.limbs[i] as u64) * (other.limbs[j] as u64) + carry;
                res[i + j] = cur as u32;
                carry = cur >> 32;
            }
            res[i + b_len] = carry as u32;
        }
        let mut r = BigUint { limbs: res };
        r.normalize();
        r
    }

    /// Quotient and remainder of division by a small non-zero number.
    pub fn divmod_small(&self, d: u32) -> (BigUint, u32) {
        let mut q: Vec<u32> = vec![0; self.limbs.len()];
        let mut rem: u64 = 0;
        let mut i = self.limbs.len();
        while i > 0 {
            i -= 1;
            let cur = (rem << 32) | (self.limbs[i] as u64);
            q[i] = (cur / (d as u64)) as u32;
            rem = cur % (d as u64);
        }
        let mut r = BigUint { limbs: q };
        r.normalize();
        (r, rem as u32)
    }

    pub fn compare(&self, other: &BigUint) -> Ordering {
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

    pub fn pow10(exponent: usize) -> BigUint {
        let mut result = BigUint::from_u64(1);
        let mut rem = exponent;
        while rem >= 9 {
            result = result.mul_small(1_000_000_000);
            rem -= 9;
        }
        for _ in 0..rem {
            result = result.mul_small(10);
        }
        result
    }

    pub fn to_decimal(&self) -> String {
        if self.limbs.is_empty() {
            return "0".to_string();
        }
        let mut chunks: Vec<u32> = Vec::new();
        let mut cur = self.clone();
        while !cur.is_zero() {
            let (q, r) = cur.divmod_small(1_000_000_000);
            chunks.push(r);
            cur = q;
        }
        let mut out = String::new();
        let mut idx = chunks.len();
        while idx > 0 {
            idx -= 1;
            if idx == chunks.len() - 1 {
                out.push_str(&format!("{}", chunks[idx]));
            } else {
                out.push_str(&format!("{:09}", chunks[idx]));
            }
        }
        out
    }
}

/// A heap is a COMPLETE binary tree (all levels full except possibly the last, which fills from the left) in
/// which every parent exceeds its children. Its shape is therefore fixed by n, and the number of ways to fill it
/// with n distinct values depends only on n:
///
/// - the largest value must be the root;
/// - the other n - 1 values are split between the left subtree (which has L nodes, determined by the shape)
///   and the right subtree (R = n - 1 - L nodes): choose WHICH L values go left in C(n - 1, L) ways;
/// - each side is then a heap of its own: H(L) and H(R) ways.
///
/// So H(n) = C(n - 1, L) * H(L) * H(R), with H(0) = H(1) = 1. L comes from the heap height h = floor(log2 n):
/// the last level holds n - (2^h - 1) nodes, of which at most 2^(h-1) are in the left subtree.
///
/// The N integers must be distinct for "distinct ways" to mean distinct trees; with repeated values the count
/// would differ, so use `count_max_heaps_for`, which rejects duplicates. N = 0 has one (empty) heap.
/// Results are exact big integers.
///
/// Time Complexity: O(n) (two sub-heaps per level are computed once each, with memoisation over the
/// O(log n) distinct sizes)
/// Space Complexity: O(log n)
///
/// Returns Err if n is negative.
pub fn count_max_heaps(n: i32) -> Result<BigUint, String> {
    if n < 0 {
        return Err("n must not be negative".to_string());
    }
    let mut memo: HashMap<i64, BigUint> = HashMap::new();
    memo.insert(0, BigUint::from_u64(1));
    memo.insert(1, BigUint::from_u64(1));
    Ok(heaps(n as i64, &mut memo))
}

fn left_size(size: i64) -> i64 {
    // size >= 2 here (0 and 1 are memoised)
    let height: u32 = 31 - (size as u32).leading_zeros(); // bit_length(size) - 1
    let last_level: i64 = size - ((1i64 << height) - 1);
    let half: i64 = 1i64 << (height - 1);
    half - 1 + std::cmp::min(last_level, half)
}

fn heaps(size: i64, memo: &mut HashMap<i64, BigUint>) -> BigUint {
    if let Some(cached) = memo.get(&size) {
        return cached.clone();
    }
    let left = left_size(size);
    let right = size - 1 - left;
    let c = comb(size - 1, left);
    let h_left = heaps(left, memo);
    let h_right = heaps(right, memo);
    let result = c.mul(&h_left).mul(&h_right);
    memo.insert(size, result.clone());
    result
}

/// Exact binomial coefficient C(n, k) for 0 <= k <= n.
fn comb(n: i64, k: i64) -> BigUint {
    let kk = std::cmp::min(k, n - k);
    let mut result = BigUint::from_u64(1);
    let mut i: i64 = 1;
    while i <= kk {
        result = result.mul_small((n - kk + i) as u32).divmod_small(i as u32).0;
        i += 1;
    }
    result
}

/// The prompt's form: the number of distinct max heaps built from the given integers (which must be distinct).
///
/// Returns Err if the values contain a duplicate.
pub fn count_max_heaps_for<T: Clone + Eq + Hash>(values: &[T]) -> Result<BigUint, String> {
    let mut seen: HashSet<T> = HashSet::new();
    for v in values.iter() {
        seen.insert(v.clone());
    }
    if seen.len() != values.len() {
        return Err("the integers must be distinct".to_string());
    }
    count_max_heaps(values.len() as i32)
}

/// Independent oracle: try every arrangement of the values in the array layout of a complete binary tree
/// (children of index i at 2i+1 and 2i+2) and count those satisfying the max-heap property. Distinct
/// arrangements are distinct trees (positions are counted, so the values are expected to be distinct).
pub fn count_max_heaps_by_permutations(values: &[i32]) -> i64 {
    let mut arrangement: Vec<i32> = values.to_vec();
    permute(&mut arrangement, 0)
}

fn permute(arrangement: &mut Vec<i32>, index: usize) -> i64 {
    if index == arrangement.len() {
        for i in 1..arrangement.len() {
            if arrangement[(i - 1) / 2] <= arrangement[i] {
                return 0;
            }
        }
        return 1;
    }
    let mut total: i64 = 0;
    for i in index..arrangement.len() {
        arrangement.swap(index, i);
        total += permute(arrangement, index + 1);
        arrangement.swap(index, i);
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

fn main() {
    let mut t = Tester { failures: 0 };

    t.check(
        1,
        count_max_heaps_for(&[1i32, 2, 3]) == Ok(BigUint::from_u64(2)),
        "prompt example [1, 2, 3]: two heaps",
    );

    let mut sequence: Vec<BigUint> = Vec::new();
    for n in 0..=12 {
        sequence.push(count_max_heaps(n).unwrap());
    }
    // N = 0..8 confirmed by the enumeration below
    let expected: Vec<u64> = vec![1, 1, 1, 2, 3, 8, 20, 80, 210, 896, 3360, 19200, 79200];
    let mut same = sequence.len() == expected.len();
    for i in 0..expected.len() {
        if same {
            same = sequence[i] == BigUint::from_u64(expected[i]);
        }
    }
    let shown: Vec<String> = sequence.iter().map(|x| x.to_decimal()).collect();
    t.check(
        2,
        same,
        &format!("the sequence 1, 1, 1, 2, 3, 8, 20, 80, 210, 896, ... | Got: [{}]", shown.join(", ")),
    );

    let mut bad: Vec<i32> = Vec::new();
    for n in 0..=8i32 {
        let mut values: Vec<i32> = Vec::new();
        for i in 0..n {
            values.push(i);
        }
        let by_perm = count_max_heaps_by_permutations(&values);
        if count_max_heaps(n).unwrap() != BigUint::from_u64(by_perm as u64) {
            bad.push(n);
        }
    }
    t.check(
        3,
        bad.is_empty(),
        &format!("N = 0..8 equals counting every valid arrangement of the array | Bad: {:?}", bad),
    );

    t.check(
        4,
        count_max_heaps_for(&[7i32, -3, 100, 5]) == Ok(BigUint::from_u64(3)),
        "the count depends only on how many (distinct) values there are",
    );

    let mut errors: Vec<String> = Vec::new();
    if count_max_heaps_for(&[1i32, 2, 2]).is_ok() {
        errors.push("accepted".to_string());
    }
    if count_max_heaps(-1).is_ok() {
        errors.push("accepted".to_string());
    }
    t.check(5, errors.is_empty(), "duplicate values and negative N raise an Err");

    let value = count_max_heaps(1000).unwrap();
    t.check(
        6,
        value.compare(&BigUint::pow10(1000)) == Ordering::Greater,
        &format!("N = 1000 is an exact {}-digit integer", value.to_decimal().len()),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
