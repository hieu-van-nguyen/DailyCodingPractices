// This problem was asked by Yahoo.
//
// Write a function that returns the bitwise AND of all integers between M and
// N, inclusive.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Returns the bitwise AND of all integers from m to n inclusive.
///
/// Walking from M up to N, every bit position that changes at some point ends up AND-ed with a 0 at some
/// number in the range, so only the bits that never change survive: the COMMON LEFT PREFIX of M and N in binary
/// (the lower bits all flip somewhere between them, and the first differing bit position forces everything
/// below it to be both 0 and 1 within the range). So drop the low bits of both numbers until they are equal,
/// then put the zeros back.
///
/// Needs 0 <= M <= N (otherwise Err). Supported range: any non-negative `i64`; see `range_bitwise_and_big`
/// for the wider i128 variant (the Java version used BigInteger; every value in the tests fits in i128).
/// Never loops over the range itself.
///
/// Time Complexity: O(log N)
/// Space Complexity: O(1)
pub fn range_bitwise_and(m: i64, n: i64) -> Result<i64, String> {
    if m < 0 || m > n {
        return Err("need 0 <= M <= N".to_string());
    }
    let mut m: i64 = m;
    let mut n: i64 = n;
    let mut shift: u32 = 0;
    while m != n {
        m >>= 1;
        n >>= 1;
        shift += 1;
    }
    Ok(m << shift)
}

/// Same as `range_bitwise_and` for the wider non-negative i128 range (stands in for Java's BigInteger).
///
/// Time Complexity: O(log N)
/// Space Complexity: O(1)
pub fn range_bitwise_and_big(m: i128, n: i128) -> Result<i128, String> {
    if m < 0 || m > n {
        return Err("need 0 <= M <= N".to_string());
    }
    let mut m: i128 = m;
    let mut n: i128 = n;
    let mut shift: u32 = 0;
    while m != n {
        m >>= 1;
        n >>= 1;
        shift += 1;
    }
    Ok(m << shift)
}

/// Independent method: Brian Kernighan's trick n & (n - 1) clears the lowest set bit; clearing the lowest
/// set bits of N until it is no longer above M leaves exactly the common prefix.
///
/// Supported range: non-negative `i64`.
pub fn range_bitwise_and_kernighan(m: i64, n: i64) -> Result<i64, String> {
    if m < 0 || m > n {
        return Err("need 0 <= M <= N".to_string());
    }
    let mut n: i64 = n;
    while n > m {
        n &= n - 1;
    }
    Ok(n)
}

/// i128 variant of `range_bitwise_and_kernighan`.
pub fn range_bitwise_and_kernighan_big(m: i128, n: i128) -> Result<i128, String> {
    if m < 0 || m > n {
        return Err("need 0 <= M <= N".to_string());
    }
    let mut n: i128 = n;
    while n > m {
        n &= n - 1;
    }
    Ok(n)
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

/// Small seeded generator (splitmix64) used in place of java.util.Random.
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

    /// Uniform-ish value in [0, bound).
    fn next_int(&mut self, bound: u32) -> u32 {
        (self.next_u64() % (bound as u64)) as u32
    }

    /// Random non-negative integer with at most `bits` bits (0 <= bits <= 100).
    fn next_bits(&mut self, bits: u32) -> i128 {
        if bits == 0 {
            return 0;
        }
        let hi: u128 = self.next_u64() as u128;
        let lo: u128 = self.next_u64() as u128;
        let full: u128 = (hi << 64) | lo;
        (full >> (128 - bits)) as i128
    }
}

fn pow2(e: u32) -> i128 {
    1i128 << e
}

fn direct(m: i64, n: i64) -> i64 {
    let mut acc: i64 = m;
    let mut v: i64 = m + 1;
    while v <= n {
        acc &= v;
        v += 1;
    }
    acc
}

fn direct_big(m: i128, n: i128) -> i128 {
    let mut acc: i128 = m;
    let mut v: i128 = m + 1;
    while v <= n {
        acc &= v;
        v += 1;
    }
    acc
}

/// Result of the i64 version, with -1 as a sentinel for Err (never a valid answer, which is non-negative).
fn rba(m: i64, n: i64) -> i64 {
    range_bitwise_and(m, n).unwrap_or(-1)
}

fn rba_big(m: i128, n: i128) -> i128 {
    range_bitwise_and_big(m, n).unwrap_or(-1)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let ranges: Vec<(i64, i64)> = vec![
        (5, 7),
        (0, 0),
        (5, 5),
        (12, 15),
        (1, 2),
        (6, 7),
        (26, 30),
        (0, 1000),
        (8, 15),
        (8, 16),
    ];
    let expected: Vec<i64> = vec![4, 0, 5, 12, 0, 6, 24, 0, 8, 0];
    let mut number: u32 = 0;
    for i in 0..ranges.len() {
        number += 1;
        let m: i64 = ranges[i].0;
        let n: i64 = ranges[i].1;
        let result: i64 = rba(m, n);
        t.check(
            number,
            result == expected[i],
            &format!("M={}, N={} | Expected: {}, Got: {}", m, n, expected[i], result),
        );
    }

    number += 1;
    let mut first_bad: Option<String> = None;
    for m in 0..130i64 {
        if first_bad.is_some() {
            break;
        }
        for n in m..140i64 {
            if rba(m, n) != direct(m, n) {
                first_bad = Some(format!("({}, {})", m, n));
                break;
            }
        }
    }
    t.check(
        number,
        first_bad.is_none(),
        &format!(
            "every 0 <= M <= N < 140 equals the AND of the whole range computed directly | Bad: {}",
            first_bad.clone().unwrap_or("null".to_string())
        ),
    );

    number += 1;
    let mut rng: Rng = Rng::new(130);
    let mut bad: u32 = 0;
    for round in 0..600 {
        let m_bits: u32 = 1 + rng.next_int(80);
        let m: i128 = rng.next_bits(m_bits);
        let extra_bits: u32 = rng.next_int(81);
        let n: i128 = m + rng.next_bits(extra_bits);
        let result: i128 = rba_big(m, n);
        let mut ok: bool = result == range_bitwise_and_kernighan_big(m, n).unwrap_or(-1);
        if ok && n - m <= 2000 {
            ok = direct_big(m, n) == result;
        }
        if !ok {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "600 seeded random ranges with up to 160-bit numbers: the shift method equals Kernighan's, and equals the direct AND when the range is short | Bad: {}",
            bad
        ),
    );

    number += 1;
    let huge: bool = rba_big(pow2(70) + 5, pow2(70) + 9) == pow2(70)
        && rba_big(pow2(70) + 4, pow2(70) + 5) == pow2(70) + 4
        && rba_big(pow2(62) - 3, pow2(62) + 9) == 0
        && rba_big(pow2(100), pow2(100)) == pow2(100)
        && rba_big(1, 10i128.pow(30)) == 0;
    t.check(
        number,
        huge,
        "huge ranges that cannot be looped over: a shared prefix survives, a range crossing a power of two gives 0",
    );

    number += 1;
    let bad_inputs: Vec<(i64, i64)> = vec![(5, 3), (-1, 4), (-5, -2)];
    let mut accepted: u32 = 0;
    for p in bad_inputs.iter() {
        if range_bitwise_and(p.0, p.1).is_ok() {
            accepted += 1;
        }
        if range_bitwise_and_big(p.0 as i128, p.1 as i128).is_ok() {
            accepted += 1;
        }
    }
    t.check(
        number,
        accepted == 0,
        &format!(
            "M > N and negative inputs return Err (i64 and i128) | Accepted: {}",
            accepted
        ),
    );

    number += 1;
    let top: i64 = i64::MAX;
    t.check(
        number,
        rba(top - 3, top) == top - 3
            && rba(top - 4, top) == top - 7
            && rba(1i64 << 62, top) == 1i64 << 62
            && rba(0, top) == 0
            && rba(top, top) == top,
        "i64 extremes near i64::MAX keep their common prefix without overflow",
    );

    number += 1;
    bad = 0;
    for round in 0..2000 {
        let raw_m: u64 = rng.next_u64();
        let shift_m: u32 = 1 + rng.next_int(63);
        let m: i64 = (raw_m >> shift_m) as i64;
        let raw_add: u64 = rng.next_u64();
        let shift_add: u32 = 1 + rng.next_int(63);
        let add: i64 = (raw_add >> shift_add) as i64;
        let mut n: i64 = m.wrapping_add(add);
        if n < m {
            n = i64::MAX;
        }
        let result: i64 = rba(m, n);
        if result != range_bitwise_and_kernighan(m, n).unwrap_or(-2)
            || (result as i128) != rba_big(m as i128, n as i128)
        {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "2000 seeded random 63-bit ranges: i64 shift, i64 Kernighan and i128 versions agree | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
