// This problem was asked by Triplebyte.
//
// Implement a data structure which carries out the following operations
// without resizing the underlying array:
//
// add(value): Add a value to the set of values.
// check(value): Check whether a value is in the set.
// The check method may return occasional false positives (in other words,
// incorrectly identifying an element as part of the set), but should always
// correctly identify a true element.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

// ---------------------------------------------------------------------------
// SHA-256 (std has no hash function with a stable specification)
// ---------------------------------------------------------------------------

fn first_primes(count: usize) -> Vec<u64> {
    let mut primes: Vec<u64> = Vec::new();
    let mut candidate: u64 = 2;
    while primes.len() < count {
        let mut is_prime = true;
        for &p in primes.iter() {
            if p * p > candidate {
                break;
            }
            if candidate % p == 0 {
                is_prime = false;
                break;
            }
        }
        if is_prime {
            primes.push(candidate);
        }
        candidate += 1;
    }
    primes
}

/// floor(cbrt(value)) for value < 2^126, by binary search.
fn integer_cube_root(value: u128) -> u128 {
    let mut low: u128 = 0;
    let mut high: u128 = 1u128 << 42;
    while low < high {
        let mid = (low + high + 1) / 2;
        if mid * mid * mid <= value {
            low = mid;
        } else {
            high = mid - 1;
        }
    }
    low
}

/// floor(sqrt(value)) for value < 2^126, by binary search.
fn integer_square_root(value: u128) -> u128 {
    let mut low: u128 = 0;
    let mut high: u128 = 1u128 << 63;
    while low < high {
        let mid = (low + high + 1) / 2;
        if mid * mid <= value {
            low = mid;
        } else {
            high = mid - 1;
        }
    }
    low
}

/// SHA-256 round constants: the first 32 bits of the fractional parts of the cube roots of the first 64
/// primes, and the initial hash values: the same for the square roots of the first 8 primes. They are derived
/// with exact integer arithmetic instead of being typed in.
fn sha256_constants() -> (Vec<u32>, Vec<u32>) {
    let primes = first_primes(64);
    let mut k: Vec<u32> = Vec::new();
    for &p in primes.iter() {
        // cbrt(p) * 2^32 = cbrt(p * 2^96)
        let root = integer_cube_root((p as u128) << 96);
        k.push((root & 0xFFFF_FFFFu128) as u32);
    }
    let mut h: Vec<u32> = Vec::new();
    for &p in primes.iter().take(8) {
        // sqrt(p) * 2^32 = sqrt(p * 2^64)
        let root = integer_square_root((p as u128) << 64);
        h.push((root & 0xFFFF_FFFFu128) as u32);
    }
    (k, h)
}

pub fn sha256(data: &[u8]) -> [u8; 32] {
    let (k, init) = sha256_constants();
    let mut h: [u32; 8] = [0; 8];
    for i in 0..8 {
        h[i] = init[i];
    }

    let mut message: Vec<u8> = data.to_vec();
    let bit_length: u64 = (data.len() as u64).wrapping_mul(8);
    message.push(0x80);
    while message.len() % 64 != 56 {
        message.push(0);
    }
    for i in 0..8 {
        message.push((bit_length >> (56 - 8 * i)) as u8);
    }

    let mut offset = 0;
    while offset < message.len() {
        let mut w: [u32; 64] = [0; 64];
        for i in 0..16 {
            let b = offset + i * 4;
            w[i] = ((message[b] as u32) << 24)
                | ((message[b + 1] as u32) << 16)
                | ((message[b + 2] as u32) << 8)
                | (message[b + 3] as u32);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16]
                .wrapping_add(s0)
                .wrapping_add(w[i - 7])
                .wrapping_add(s1);
        }

        let mut a = h[0];
        let mut b = h[1];
        let mut c = h[2];
        let mut d = h[3];
        let mut e = h[4];
        let mut f = h[5];
        let mut g = h[6];
        let mut hh = h[7];
        for i in 0..64 {
            let big_s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let temp1 = hh
                .wrapping_add(big_s1)
                .wrapping_add(ch)
                .wrapping_add(k[i])
                .wrapping_add(w[i]);
            let big_s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let temp2 = big_s0.wrapping_add(maj);
            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(temp1);
            d = c;
            c = b;
            b = a;
            a = temp1.wrapping_add(temp2);
        }
        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
        offset += 64;
    }

    let mut digest: [u8; 32] = [0; 32];
    for i in 0..8 {
        digest[i * 4] = (h[i] >> 24) as u8;
        digest[i * 4 + 1] = (h[i] >> 16) as u8;
        digest[i * 4 + 2] = (h[i] >> 8) as u8;
        digest[i * 4 + 3] = h[i] as u8;
    }
    digest
}

// ---------------------------------------------------------------------------
// Bloom filter
// ---------------------------------------------------------------------------

/// A value that can be added to the filter. Values are keyed by their type and string form, so `Int(1)`,
/// `Str("1")`, `Float(1.0)` and `List(vec![1])` are four different values (the Java version accepted any
/// `Object` and keyed it by class name and `toString()`).
#[derive(Debug, Clone, PartialEq)]
pub enum Value {
    Int(i32),
    Str(String),
    Float(f64),
    List(Vec<i32>),
}

impl Value {
    fn key(&self) -> String {
        match self {
            Value::Int(v) => format!("Integer:{}", v),
            Value::Str(s) => format!("String:{}", s),
            Value::Float(f) => format!("Double:{:?}", f),
            Value::List(items) => format!("List:{:?}", items),
        }
    }
}

/// A Bloom filter: a fixed array of `num_bits` bits and `num_hashes` hash functions. `add` sets
/// the bit at each of the value's hash positions; `check` answers true only if ALL of those bits are set. A
/// value that was added always finds its own bits set, so there are never false negatives; a value that was not
/// added may happen to find every one of its bits set by other values, which is the allowed occasional false
/// positive. The array never grows, and the memory is the same however many values are added (the false-positive
/// rate simply rises as it fills).
///
/// The k positions come from ONE strong hash split into two numbers (double hashing:
/// position_i = h1 + i * h2 mod m). SHA-256 (truncated to 16 bytes) is used so that behaviour is the same
/// between runs. (The Python original uses blake2b, so the exact bit positions differ.)
///
/// add / check: O(num_hashes) time, O(1) extra space.
pub struct BloomFilter {
    num_bits: usize,
    num_hashes: usize,
    bits: Vec<u8>,
    count: usize, // number of add() calls
}

impl BloomFilter {
    pub fn new(num_bits: i32, num_hashes: i32) -> Result<BloomFilter, String> {
        if num_bits < 1 || num_hashes < 1 {
            return Err("num_bits and num_hashes must be at least 1".to_string());
        }
        let bits_len = ((num_bits as usize) + 7) / 8;
        Ok(BloomFilter {
            num_bits: num_bits as usize,
            num_hashes: num_hashes as usize,
            bits: vec![0u8; bits_len],
            count: 0,
        })
    }

    /// Sizes the filter with the standard formulas: m = -n ln p / (ln 2)^2 bits, k = (m / n) ln 2 hashes.
    pub fn for_capacity(expected_items: i32, false_positive_rate: f64) -> Result<BloomFilter, String> {
        if expected_items < 1 || !(false_positive_rate > 0.0 && false_positive_rate < 1.0) {
            return Err("need expected_items >= 1 and 0 < false_positive_rate < 1".to_string());
        }
        let ln2: f64 = 2.0f64.ln();
        let items = expected_items as f64;
        let bit_count: i64 = (-items * false_positive_rate.ln() / (ln2 * ln2)).ceil() as i64;
        if bit_count > (i32::MAX as i64) - 8 {
            return Err("filter would be too large".to_string());
        }
        // rint rounds halves to even, like Python's round().
        let mut hashes: i64 = rint((bit_count as f64) / items * ln2) as i64;
        if hashes < 1 {
            hashes = 1;
        }
        if hashes > (i32::MAX as i64) {
            hashes = i32::MAX as i64;
        }
        BloomFilter::new(bit_count as i32, hashes as i32)
    }

    pub fn num_bits(&self) -> usize {
        self.num_bits
    }

    pub fn num_hashes(&self) -> usize {
        self.num_hashes
    }

    /// Number of add() calls so far.
    pub fn count(&self) -> usize {
        self.count
    }

    fn positions(&self, value: &Value) -> Vec<usize> {
        let key = value.key();
        let digest = sha256(key.as_bytes());
        let mut first: u64 = 0;
        let mut step: u64 = 0;
        for i in 0..8 {
            first = (first << 8) | (digest[i] as u64);
            step = (step << 8) | (digest[8 + i] as u64);
        }
        step |= 1; // odd, so it never gets stuck on a short cycle
        let m: u64 = self.num_bits as u64;
        let first_mod: u64 = first % m;
        let step_mod: u64 = step % m;
        let mut result: Vec<usize> = Vec::new();
        for i in 0..self.num_hashes {
            // both factors < 2^31, so no overflow
            let position = (first_mod + ((i as u64) % m) * step_mod) % m;
            result.push(position as usize);
        }
        result
    }

    pub fn add(&mut self, value: &Value) {
        let positions = self.positions(value);
        for position in positions {
            self.bits[position >> 3] |= 1u8 << (position & 7);
        }
        self.count += 1;
    }

    /// True if the value may be in the set (never a false negative); false if it is definitely not.
    pub fn check(&self, value: &Value) -> bool {
        let positions = self.positions(value);
        for position in positions {
            if (self.bits[position >> 3] >> (position & 7)) & 1 == 0 {
                return false;
            }
        }
        true
    }

    /// Same as `check`, the counterpart of Python's `in` operator.
    pub fn contains(&self, value: &Value) -> bool {
        self.check(value)
    }

    /// The theoretical chance that a value NOT in the set is reported present, given what was added so far.
    pub fn expected_false_positive_rate(&self) -> f64 {
        let k = self.num_hashes as f64;
        (1.0 - (-k * (self.count as f64) / (self.num_bits as f64)).exp()).powf(k)
    }

    pub fn bits_set(&self) -> u32 {
        let mut total: u32 = 0;
        for &b in self.bits.iter() {
            total += b.count_ones();
        }
        total
    }
}

/// Round half to even (Java's Math.rint).
fn rint(x: f64) -> f64 {
    let floor = x.floor();
    let diff = x - floor;
    if diff < 0.5 {
        floor
    } else if diff > 0.5 {
        floor + 1.0
    } else if (floor / 2.0).floor() * 2.0 == floor {
        floor
    } else {
        floor + 1.0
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

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }
}

fn s(text: &str) -> Value {
    Value::Str(text.to_string())
}

fn main() {
    let mut t = Tester { failures: 0 };

    let empty = BloomFilter::new(1024, 4).unwrap();
    let mut any_present = false;
    for v in 0..1000 {
        any_present |= empty.check(&Value::Int(v));
    }
    t.check(1, !any_present && empty.bits_set() == 0, "a new filter reports nothing as present");

    let mut bloom = BloomFilter::new(256, 3).unwrap();
    for word in ["apple", "banana", "cherry"].iter() {
        bloom.add(&s(word));
    }
    t.check(
        2,
        bloom.contains(&s("apple")) && bloom.contains(&s("banana")) && bloom.contains(&s("cherry")),
        "values that were added are found",
    );

    t.check(3, !bloom.check(&s("durian")), "a value that was not added is (here) correctly absent");

    bloom = BloomFilter::new(2048, 3).unwrap();
    bloom.add(&Value::Int(1));
    t.check(
        4,
        bloom.check(&Value::Int(1))
            && !bloom.check(&s("1"))
            && !bloom.check(&Value::Float(1.0))
            && !bloom.check(&Value::List(vec![1])),
        "1, \"1\", 1.0 and [1] are different values",
    );

    let mut rng = Rng(118);
    bloom = BloomFilter::new(4096, 4).unwrap();
    let mut items: Vec<String> = Vec::new();
    for _i in 0..5000 {
        let n: u64 = rng.next_u64() & ((1u64 << 40) - 1);
        items.push(format!("user-{}", n));
    }
    for item in items.iter() {
        bloom.add(&Value::Str(item.clone()));
    }
    let mut missed: Vec<String> = Vec::new();
    for item in items.iter() {
        if !bloom.check(&Value::Str(item.clone())) {
            missed.push(item.clone());
        }
    }
    let shown: Vec<String> = missed.iter().take(2).cloned().collect();
    t.check(
        5,
        missed.is_empty(),
        &format!(
            "no false negatives, even when the filter is badly overfilled (5000 values in 4096 bits) | Missed: {:?}",
            shown
        ),
    );

    bloom = BloomFilter::new(64, 3).unwrap();
    let storage_ptr = bloom.bits.as_ptr();
    let size = bloom.bits.len();
    for i in 0..10_000 {
        bloom.add(&Value::Int(i));
    }
    t.check(
        6,
        bloom.bits.as_ptr() == storage_ptr && bloom.bits.len() == size && size == 8,
        &format!("the underlying array is never resized or replaced ({} bytes before and after 10000 adds)", size),
    );

    let mut all_yes = true;
    for i in 2000..3000 {
        all_yes &= bloom.check(&Value::Int(i));
    }
    t.check(
        7,
        all_yes && bloom.check(&s("never added")),
        "a saturated filter says yes to everything: false positives are the price of the fixed size",
    );

    bloom = BloomFilter::for_capacity(1000, 0.01).unwrap();
    let mut members: Vec<String> = Vec::new();
    for i in 0..1000 {
        members.push(format!("member-{}", i));
    }
    for member in members.iter() {
        bloom.add(&Value::Str(member.clone()));
    }
    let strangers: u32 = 20_000;
    let mut false_positives: u32 = 0;
    for i in 0..strangers {
        if bloom.check(&Value::Str(format!("stranger-{}", i))) {
            false_positives += 1;
        }
    }
    let measured: f64 = (false_positives as f64) / (strangers as f64);
    let predicted: f64 = bloom.expected_false_positive_rate();
    let mut all_members = true;
    for member in members.iter() {
        all_members &= bloom.check(&Value::Str(member.clone()));
    }
    let ok = all_members && measured < 0.02 && (measured - predicted).abs() < 0.01;
    t.check(
        8,
        ok,
        &format!(
            "sized for 1000 values at 1%: {} bits, {} hashes; measured false-positive rate {:.4} vs predicted {:.4}",
            bloom.num_bits(),
            bloom.num_hashes(),
            measured,
            predicted
        ),
    );

    let mut first = BloomFilter::new(500, 3).unwrap();
    let mut second = BloomFilter::new(500, 3).unwrap();
    for v in 0..50 {
        first.add(&Value::Int(v));
        second.add(&Value::Int(v));
    }
    t.check(
        9,
        first.bits == second.bits,
        "the same adds give the same bits in every run (hashing is not randomised)",
    );

    let mut errors: Vec<String> = Vec::new();
    let bad_sizes: [(i32, i32); 2] = [(0, 3), (10, 0)];
    for &(bits, hashes) in bad_sizes.iter() {
        if BloomFilter::new(bits, hashes).is_ok() {
            errors.push(format!("[{}, {}]", bits, hashes));
        }
    }
    let bad_items: [i32; 3] = [0, 10, 10];
    let bad_rates: [f64; 3] = [0.01, 0.0, 1.0];
    for i in 0..bad_items.len() {
        if BloomFilter::for_capacity(bad_items[i], bad_rates[i]).is_ok() {
            errors.push(format!("({}, {:?})", bad_items[i], bad_rates[i]));
        }
    }
    if BloomFilter::for_capacity(10, f64::NAN).is_ok() {
        errors.push("NaN rate".to_string());
    }
    t.check(
        10,
        errors.is_empty(),
        &format!("invalid sizes are rejected (Err, the Java IllegalArgumentException) | Accepted: {:?}", errors),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
