// This problem was asked by Salesforce.
//
// Given an array of integers, find the maximum XOR of any two elements

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Binary trie node stored in an arena: `child[bit]` is an index into the arena, 0 means "no child"
/// (index 0 is the root, which is never anybody's child).
struct Node {
    child: [usize; 2],
}

/// Binary trie. Insert every number as a fixed-width string of bits, most significant bit first. To find the
/// best partner for x, walk down the trie and at each level prefer the child holding the OPPOSITE bit (it makes
/// that bit of the XOR a 1, and a high bit outweighs all lower ones); fall back to the same bit only when the
/// opposite one doesn't exist. The best XOR over all x is the answer.
///
/// The two elements must be different positions of the array (equal values at two positions XOR to 0).
/// Fewer than two elements, or a negative number, give `Err`.
/// Values are i64 (non-negative, so at most 63 bits and the answer always fits).
///
/// Time Complexity: O(n * b) for b bits per number
/// Space Complexity: O(n * b)
pub fn max_xor_pair(nums: &[i64]) -> Result<i64, String> {
    if nums.len() < 2 {
        return Err("need at least two elements".to_string());
    }
    let mut largest: i64 = 0;
    for &x in nums.iter() {
        if x < 0 {
            return Err("numbers must be non-negative".to_string());
        }
        if x > largest {
            largest = x;
        }
    }

    let mut bits: u32 = 64 - (largest as u64).leading_zeros();
    if bits < 1 {
        bits = 1;
    }
    let mut arena: Vec<Node> = Vec::new();
    arena.push(Node { child: [0, 0] });
    let mut best: i64 = 0;

    insert(&mut arena, nums[0], bits);
    for i in 1..nums.len() {
        // compare against earlier elements only: distinct positions
        let candidate = best_partner_xor(&arena, nums[i], bits);
        if candidate > best {
            best = candidate;
        }
        insert(&mut arena, nums[i], bits);
    }
    Ok(best)
}

fn insert(arena: &mut Vec<Node>, x: i64, bits: u32) {
    let mut node: usize = 0;
    let mut shift: i32 = bits as i32 - 1;
    while shift >= 0 {
        let bit: usize = ((x >> (shift as u32)) & 1) as usize;
        if arena[node].child[bit] == 0 {
            arena.push(Node { child: [0, 0] });
            let new_index: usize = arena.len() - 1;
            arena[node].child[bit] = new_index;
        }
        node = arena[node].child[bit];
        shift -= 1;
    }
}

fn best_partner_xor(arena: &Vec<Node>, x: i64, bits: u32) -> i64 {
    let mut node: usize = 0;
    let mut result: i64 = 0;
    let mut shift: i32 = bits as i32 - 1;
    while shift >= 0 {
        let bit: usize = ((x >> (shift as u32)) & 1) as usize;
        if arena[node].child[1 - bit] != 0 {
            result |= 1i64 << (shift as u32);
            node = arena[node].child[1 - bit];
        } else {
            node = arena[node].child[bit];
        }
        shift -= 1;
    }
    result
}

/// Independent oracle: every pair of positions. Requires at least two elements.
pub fn max_xor_pair_brute_force(nums: &[i64]) -> Result<i64, String> {
    if nums.len() < 2 {
        return Err("need at least two elements".to_string());
    }
    let mut best: i64 = i64::MIN;
    for i in 0..nums.len() {
        for j in (i + 1)..nums.len() {
            let v: i64 = nums[i] ^ nums[j];
            if v > best {
                best = v;
            }
        }
    }
    Ok(best)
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

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i64>> = vec![
        vec![3, 10, 5, 25, 2, 8], // 5 ^ 25
        vec![1, 2],
        vec![5, 5],
        vec![0, 0],
        vec![7, 7, 7],
        vec![8, 1],
        vec![14, 70, 53, 83, 49, 91, 36, 80, 92, 51, 66, 70],
        vec![1, 2, 4, 8, 16], // 8 ^ 16
        vec![1i64 << 40, 1],
    ];
    let expecteds: Vec<i64> = vec![28, 3, 0, 0, 0, 9, 127, 24, (1i64 << 40) + 1];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: i64 = max_xor_pair(&inputs[i]).unwrap_or(-1);
        t.check(
            number,
            result == expecteds[i],
            &format!("nums={:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    number += 1;
    let mut rng = Rng::new(68);
    let mut bad: u32 = 0;
    for _round in 0..500 {
        let len: usize = 2 + rng.next_int(14) as usize;
        let mut nums: Vec<i64> = vec![0; len];
        let exponent: u32 = 1 + rng.next_int(12) as u32;
        for i in 0..len {
            nums[i] = rng.next_int((1u64 << exponent) + 1) as i64;
        }
        if max_xor_pair(&nums) != max_xor_pair_brute_force(&nums) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("500 seeded random arrays match the all-pairs scan | Bad: {}", bad),
    );

    number += 1;
    let mut big: Vec<i64> = vec![0; 20000];
    for i in 0..big.len() {
        big[i] = rng.next_int(1u64 << 30) as i64;
    }
    let result: i64 = max_xor_pair(&big).unwrap_or(-1);
    let mut best_with_first: i64 = 0;
    for i in 1..big.len() {
        let v: i64 = big[0] ^ big[i];
        if v > best_with_first {
            best_with_first = v;
        }
    }
    let ok: bool = result >= best_with_first && result < (1i64 << 30);
    t.check(
        number,
        ok,
        &format!(
            "20000 thirty-bit numbers handled quickly and the answer is at least the best pair involving the first element | Got: {}",
            result
        ),
    );

    let bad_inputs: Vec<Vec<i64>> = vec![vec![5], vec![], vec![1, -2]];
    for bad_input in bad_inputs.iter() {
        number += 1;
        let raised: bool = max_xor_pair(bad_input).is_err();
        t.check(number, raised, &format!("{:?} raises an error (IllegalArgumentException in Java)", bad_input));
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
