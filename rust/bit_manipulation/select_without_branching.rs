// This problem was asked by Facebook.
//
// Given three 32-bit integers x, y, and b, return x if b is 1 and y if b is
// 0, using only mathematical or bit operations. You can assume b can only
// be 1 or 0.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Returns x if b is 1 and y if b is 0, without any conditional branch.
///
/// Build a mask that is all 1-bits when b == 1 and all 0-bits when b == 0, by negating b (0 -> 0,
/// 1 -> -1, which is all 1-bits in two's complement). ANDing x with the mask and y with its complement,
/// then ORing the two together, selects x or y.
///
/// Works for every 32-bit `i32` value (the result is the same 32 bits as the input, so values with the
/// top bit set come back negative; no extra 32-bit mask is needed because `i32` already is 32
/// bits wide). b must be 0 or 1; any other value gives an unspecified mix of the bits of x and y.
///
/// Time Complexity: O(1)
/// Space Complexity: O(1)
pub fn select(x: i32, y: i32, b: i32) -> i32 {
    let mask: i32 = b.wrapping_neg();
    (x & mask) | (y & !mask)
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

    fn next_i32(&mut self) -> i32 {
        (self.next_u64() >> 32) as u32 as i32
    }

    /// Uniform-ish value in [0, bound).
    fn next_int(&mut self, bound: u32) -> u32 {
        (self.next_u64() % (bound as u64)) as u32
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let cases: Vec<[i32; 4]> = vec![
        [5, 10, 1, 5],
        [5, 10, 0, 10],
        [0, 0, 1, 0],
        [123456789, 987654321, 1, 123456789],
        [123456789, 987654321, 0, 987654321],
    ];

    let mut number: u32 = 0;
    for c in cases.iter() {
        number += 1;
        let result: i32 = select(c[0], c[1], c[2]);
        t.check(
            number,
            result == c[3],
            &format!(
                "select(x={}, y={}, b={}) | Expected: {}, Got: {}",
                c[0], c[1], c[2], c[3], result
            ),
        );
    }

    number += 1;
    let edges: Vec<i32> = vec![i32::MIN, i32::MAX, -1, 0, 1, 0xF0F0F0F0u32 as i32];
    let mut ok: bool = true;
    for &x in edges.iter() {
        for &y in edges.iter() {
            ok &= select(x, y, 1) == x && select(x, y, 0) == y;
        }
    }
    t.check(
        number,
        ok,
        "extreme and negative 32-bit values (top bit set) are selected unchanged",
    );

    number += 1;
    let mut rng: Rng = Rng::new(32);
    let mut bad: u32 = 0;
    for round in 0..5000 {
        let x: i32 = rng.next_i32();
        let y: i32 = rng.next_i32();
        let b: i32 = rng.next_int(2) as i32;
        let oracle: i32 = if b == 1 { x } else { y };
        if select(x, y, b) != oracle {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "5000 seeded random (x, y, b) triples match the ternary oracle | Mismatches: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
