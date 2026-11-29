// This problem was asked by Apple.
//
// You are going on a road trip, and would like to create a suitable music
// playlist.
//
// The trip will require N songs, though you only have M songs downloaded,
// where M < N. A valid playlist should select each song at least once, and
// guarantee a buffer of B songs between repeats.
//
// Given N, M, and B, determine the number of valid playlists.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

const BASE: u64 = 1_000_000_000;

/// Small unsigned big integer: little-endian limbs in base 10^9, no trailing
/// zero limbs (zero is the empty vector), so derived equality is value equality.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BigUint {
    limbs: Vec<u32>,
}

impl BigUint {
    pub fn zero() -> BigUint {
        BigUint { limbs: Vec::new() }
    }

    pub fn from_u64(value: u64) -> BigUint {
        let mut v: u64 = value;
        let mut limbs: Vec<u32> = Vec::new();
        while v > 0 {
            limbs.push((v % BASE) as u32);
            v /= BASE;
        }
        BigUint { limbs: limbs }
    }

    pub fn is_zero(&self) -> bool {
        self.limbs.is_empty()
    }

    pub fn add(&self, other: &BigUint) -> BigUint {
        let len: usize = std::cmp::max(self.limbs.len(), other.limbs.len());
        let mut result: Vec<u32> = Vec::new();
        let mut carry: u64 = 0;
        for i in 0..len {
            let a: u64 = if i < self.limbs.len() { self.limbs[i] as u64 } else { 0 };
            let b: u64 = if i < other.limbs.len() { other.limbs[i] as u64 } else { 0 };
            let s: u64 = a + b + carry;
            result.push((s % BASE) as u32);
            carry = s / BASE;
        }
        if carry > 0 {
            result.push(carry as u32);
        }
        BigUint { limbs: result }
    }

    /// Multiplies by a small factor (must be below 2^32).
    pub fn mul_small(&self, factor: u64) -> BigUint {
        if factor == 0 || self.limbs.is_empty() {
            return BigUint::zero();
        }
        let mut result: Vec<u32> = Vec::new();
        let mut carry: u64 = 0;
        for i in 0..self.limbs.len() {
            let p: u64 = (self.limbs[i] as u64) * factor + carry;
            result.push((p % BASE) as u32);
            carry = p / BASE;
        }
        while carry > 0 {
            result.push((carry % BASE) as u32);
            carry /= BASE;
        }
        BigUint { limbs: result }
    }

    pub fn compare(&self, other: &BigUint) -> Ordering {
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

    pub fn to_decimal_string(&self) -> String {
        if self.limbs.is_empty() {
            return "0".to_string();
        }
        let mut out: String = String::new();
        let top: usize = self.limbs.len() - 1;
        out.push_str(&format!("{}", self.limbs[top]));
        let mut i: usize = top;
        while i > 0 {
            i -= 1;
            out.push_str(&format!("{:09}", self.limbs[i]));
        }
        out
    }
}

/// Counts ordered playlists of N slots over M distinct songs such that
/// every song is used at least once and two plays of the same song always
/// have at least B other songs between them (so equal songs are at least
/// B + 1 positions apart).
///
/// DP over the slots, tracking j, the number of DISTINCT songs used so far.
/// Let ways[j] count playlists of the slots filled so far that have used
/// exactly j distinct songs. The next slot is either
/// - a song not used yet: M - j choices (from a state with j used, to
///   j + 1 used); or
/// - a repeat: the song must not be among the last B played. Those last
///   B plays are B distinct songs whenever j > B (anything closer would
///   already have broken the buffer), so there are j - B eligible songs
///   (none if j <= B).
///
/// After N slots the answer is ways[M]: all M songs used. The counts are
/// exact big integers (no modulus).
///
/// If N < M, a playlist cannot use every song, so there are 0. Negative
/// arguments return Err.
///
/// Time Complexity: O(N * M)
/// Space Complexity: O(M)
pub fn count_playlists(n: i32, m: i32, b: i32) -> Result<BigUint, String> {
    if n < 0 || m < 0 || b < 0 {
        return Err("N, M and B must not be negative".to_string());
    }
    let m_size: usize = m as usize;
    let mut ways: Vec<BigUint> = vec![BigUint::zero(); m_size + 1];
    ways[0] = BigUint::from_u64(1);
    for _slot in 0..n {
        let mut next: Vec<BigUint> = vec![BigUint::zero(); m_size + 1];
        for used in 0..=m_size {
            if ways[used].is_zero() {
                continue;
            }
            if used < m_size {
                let add_new: BigUint = ways[used].mul_small((m_size - used) as u64);
                next[used + 1] = next[used + 1].add(&add_new);
            }
            if (used as i64) > (b as i64) {
                let add_repeat: BigUint = ways[used].mul_small((used as i64 - b as i64) as u64);
                next[used] = next[used].add(&add_repeat);
            }
        }
        ways = next;
    }
    Ok(ways[m_size].clone())
}

/// Independent oracle: build every sequence of N songs out of M and test the two rules directly.
pub fn count_playlists_by_enumeration(n: i32, m: i32, b: i32) -> u64 {
    let mut playlist: Vec<usize> = vec![0; n as usize];
    enumerate(&mut playlist, 0, m as usize, b as i64)
}

fn enumerate(playlist: &mut Vec<usize>, position: usize, m: usize, b: i64) -> u64 {
    if position == playlist.len() {
        let mut seen: Vec<bool> = vec![false; m];
        let mut distinct: usize = 0;
        for &song in playlist.iter() {
            if !seen[song] {
                seen[song] = true;
                distinct += 1;
            }
        }
        if distinct != m {
            return 0;
        }
        let mut last_seen: Vec<i64> = vec![-1; m];
        for p in 0..playlist.len() {
            let song: usize = playlist[p];
            if last_seen[song] >= 0 && (p as i64) - last_seen[song] <= b {
                return 0;
            }
            last_seen[song] = p as i64;
        }
        return 1;
    }
    let mut count: u64 = 0;
    for song in 0..m {
        playlist[position] = song;
        count += enumerate(playlist, position + 1, m, b);
    }
    count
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

    let test_cases: Vec<(i32, i32, i32, u64)> = vec![
        (3, 3, 1, 6),  // no repeats possible: every ordering of the three songs
        (3, 2, 0, 6),  // with no buffer, any sequence that uses both songs
        (3, 2, 1, 2),  // a repeat needs one song between: ABA and BAB
        (2, 3, 1, 0),  // fewer slots than songs: cannot use them all
        (0, 0, 0, 1),  // nothing to play, nothing to choose
        (4, 2, 1, 2),  // ABAB, BABA
        (4, 2, 2, 0),  // a buffer of 2 cannot be kept with only 2 songs
        (5, 3, 1, 42),
        (1, 1, 5, 1),
    ];
    let mut test_number: u32 = 0;
    for tc in test_cases.iter() {
        test_number += 1;
        let result: BigUint = count_playlists(tc.0, tc.1, tc.2).unwrap();
        let oracle: u64 = count_playlists_by_enumeration(tc.0, tc.1, tc.2);
        t.check(
            test_number,
            result == BigUint::from_u64(tc.3) && tc.3 == oracle,
            &format!(
                "N={}, M={}, B={} | Expected: {}, Got: {}, enumeration: {}",
                tc.0,
                tc.1,
                tc.2,
                tc.3,
                result.to_decimal_string(),
                oracle
            ),
        );
    }

    test_number += 1;
    let mut bad: Vec<String> = Vec::new();
    for m in 0..5i32 {
        for n in 0..8i32 {
            for b in 0..4i32 {
                if (m as f64).powi(n) <= 20_000.0
                    && count_playlists(n, m, b).unwrap()
                        != BigUint::from_u64(count_playlists_by_enumeration(n, m, b))
                {
                    bad.push(format!("({}, {}, {})", n, m, b));
                }
            }
        }
    }
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "every N < 8, M <= 4, B <= 3 (where M^N <= 20000) matches full enumeration | Bad: {:?}",
            &bad[..std::cmp::min(3, bad.len())]
        ),
    );

    test_number += 1;
    let mut ok: bool = true;
    let mut factorial: BigUint = BigUint::from_u64(1);
    for m in 0..12i32 {
        if m > 0 {
            factorial = factorial.mul_small(m as u64);
        }
        for b in 0..14i32 {
            ok &= count_playlists(m, m, b).unwrap() == factorial;
        }
    }
    t.check(
        test_number,
        ok,
        "with N = M (each song exactly once) the answer is M! whatever the buffer",
    );

    test_number += 1;
    let value: BigUint = count_playlists(200, 100, 20).unwrap();
    let mut ten_pow_300: BigUint = BigUint::from_u64(1);
    for _i in 0..300 {
        ten_pow_300 = ten_pow_300.mul_small(10);
    }
    t.check(
        test_number,
        value.compare(&ten_pow_300) == Ordering::Greater && count_playlists(200, 100, 20).unwrap() == value,
        &format!(
            "N = 200, M = 100, B = 20 is an exact {}-digit integer",
            value.to_decimal_string().len()
        ),
    );

    test_number += 1;
    let invalid: Vec<(i32, i32, i32)> = vec![(-1, 2, 1), (3, -2, 1), (3, 2, -1)];
    let mut accepted: Vec<String> = Vec::new();
    for args3 in invalid.iter() {
        if count_playlists(args3.0, args3.1, args3.2).is_ok() {
            accepted.push(format!("[{}, {}, {}]", args3.0, args3.1, args3.2));
        }
    }
    t.check(
        test_number,
        accepted.is_empty(),
        &format!("negative arguments return an error | Accepted: {:?}", accepted),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
