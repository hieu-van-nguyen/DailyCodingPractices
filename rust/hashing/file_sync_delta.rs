// This problem was asked by Google.
//
// Implement a file syncing algorithm for two computers over a low-bandwidth
// network. What if we know the files in the two computers are mostly the
// same?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

pub const BLOCK_SIZE: usize = 4;

/// Whether an instruction copies an old block or carries literal bytes.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Action {
    Copy,
    Literal,
}

/// One instruction of a sync plan: either `Copy(index)` (take block `index` of the data the receiver
/// already has) or `Literal(bytes)` (the raw bytes, which must be transmitted).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Instruction {
    Copy(usize),
    Literal(Vec<u8>),
}

impl Instruction {
    pub fn action(&self) -> Action {
        match self {
            Instruction::Copy(_) => Action::Copy,
            Instruction::Literal(_) => Action::Literal,
        }
    }
}

// ---------------------------------------------------------------------------
// Compact SHA-256 (std has no hash functions with stable output).
// ---------------------------------------------------------------------------

const K256: [u32; 64] = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

fn sha256(data: &[u8]) -> [u8; 32] {
    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];

    let mut msg: Vec<u8> = data.to_vec();
    let bit_len: u64 = (data.len() as u64).wrapping_mul(8);
    msg.push(0x80);
    while msg.len() % 64 != 56 {
        msg.push(0);
    }
    let len_bytes: [u8; 8] = bit_len.to_be_bytes();
    for b in len_bytes.iter() {
        msg.push(*b);
    }

    let mut offset: usize = 0;
    while offset < msg.len() {
        let mut w: [u32; 64] = [0; 64];
        for i in 0..16 {
            let p: usize = offset + i * 4;
            w[i] = ((msg[p] as u32) << 24)
                | ((msg[p + 1] as u32) << 16)
                | ((msg[p + 2] as u32) << 8)
                | (msg[p + 3] as u32);
        }
        for i in 16..64 {
            let s0: u32 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1: u32 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16]
                .wrapping_add(s0)
                .wrapping_add(w[i - 7])
                .wrapping_add(s1);
        }

        let mut a: u32 = h[0];
        let mut b: u32 = h[1];
        let mut c: u32 = h[2];
        let mut d: u32 = h[3];
        let mut e: u32 = h[4];
        let mut f: u32 = h[5];
        let mut g: u32 = h[6];
        let mut hh: u32 = h[7];
        for i in 0..64 {
            let big_s1: u32 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch: u32 = (e & f) ^ ((!e) & g);
            let temp1: u32 = hh
                .wrapping_add(big_s1)
                .wrapping_add(ch)
                .wrapping_add(K256[i])
                .wrapping_add(w[i]);
            let big_s0: u32 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj: u32 = (a & b) ^ (a & c) ^ (b & c);
            let temp2: u32 = big_s0.wrapping_add(maj);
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

    let mut out: [u8; 32] = [0; 32];
    for i in 0..8 {
        let bytes: [u8; 4] = h[i].to_be_bytes();
        for j in 0..4 {
            out[i * 4 + j] = bytes[j];
        }
    }
    out
}

fn hash_block(block: &[u8]) -> String {
    let digest: [u8; 32] = sha256(block);
    let mut hex = String::new();
    for b in digest.iter() {
        hex.push_str(&format!("{:02x}", b));
    }
    hex
}

/// Callers must make sure block_size >= 1.
fn split(data: &[u8], block_size: usize) -> Vec<Vec<u8>> {
    let mut blocks: Vec<Vec<u8>> = Vec::new();
    let mut i: usize = 0;
    while i < data.len() {
        let end: usize = std::cmp::min(data.len(), i + block_size);
        blocks.push(data[i..end].to_vec());
        i += block_size;
    }
    blocks
}

/// A simplified version of the rsync idea: instead of resending the whole file, split the data the
/// receiver already has (old_data) into fixed-size blocks and hash each one. Then walk the
/// sender's new_data in the same fixed-size blocks: if a chunk's hash matches an old block, transmit
/// just a tiny `Copy(index)` reference instead of the raw bytes; otherwise transmit the literal bytes.
/// Only the delta (hashes plus literal/copy instructions) needs to cross the low-bandwidth link, not the whole
/// file.
///
/// Simplification: matches are block-aligned only (no rolling window), so an insertion/deletion that shifts
/// later content out of alignment with the old block boundaries will fall back to literal blocks for
/// everything after the shift. A production implementation (true rsync) uses a rolling checksum to find
/// matches at any byte offset.
///
/// Time Complexity: O(n + m), where n/m are the lengths of old/new data
/// Space Complexity: O(n) for the old-block hash index
pub fn compute_sync_plan(old_data: &[u8], new_data: &[u8]) -> Result<Vec<Instruction>, String> {
    compute_sync_plan_with(old_data, new_data, BLOCK_SIZE)
}

pub fn compute_sync_plan_with(
    old_data: &[u8],
    new_data: &[u8],
    block_size: usize,
) -> Result<Vec<Instruction>, String> {
    if block_size < 1 {
        return Err(String::from("blockSize must be at least 1"));
    }
    let old_blocks: Vec<Vec<u8>> = split(old_data, block_size);
    let mut hash_to_index: HashMap<String, usize> = HashMap::new();
    for index in 0..old_blocks.len() {
        hash_to_index.entry(hash_block(&old_blocks[index])).or_insert(index);
    }

    let mut plan: Vec<Instruction> = Vec::new();
    for chunk in split(new_data, block_size).into_iter() {
        let old_index: Option<usize> = hash_to_index.get(&hash_block(&chunk)).copied();
        match old_index {
            Some(idx) if old_blocks[idx] == chunk => plan.push(Instruction::Copy(idx)),
            _ => plan.push(Instruction::Literal(chunk)),
        }
    }
    Ok(plan)
}

/// Reconstructs the new file on the receiving side: for each `Copy(index)` instruction, pull the
/// corresponding block straight out of the data already on disk; for each `Literal(bytes)` instruction,
/// use the bytes that were actually transmitted. Deliberately independent of `compute_sync_plan`: it must
/// work from the plan alone, the way a real receiver (which never sees new_data) would.
pub fn apply_sync_plan(old_data: &[u8], plan: &[Instruction]) -> Result<Vec<u8>, String> {
    apply_sync_plan_with(old_data, plan, BLOCK_SIZE)
}

pub fn apply_sync_plan_with(
    old_data: &[u8],
    plan: &[Instruction],
    block_size: usize,
) -> Result<Vec<u8>, String> {
    if block_size < 1 {
        return Err(String::from("blockSize must be at least 1"));
    }
    let old_blocks: Vec<Vec<u8>> = split(old_data, block_size);
    let mut result: Vec<u8> = Vec::new();
    for instruction in plan.iter() {
        match instruction {
            Instruction::Copy(index) => {
                if *index >= old_blocks.len() {
                    return Err(format!("copy index {} out of range", index));
                }
                result.extend_from_slice(&old_blocks[*index]);
            }
            Instruction::Literal(bytes) => result.extend_from_slice(bytes),
        }
    }
    Ok(result)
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
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
    }
}

fn bytes(text: &str) -> Vec<u8> {
    text.as_bytes().to_vec()
}

fn all(plan: &[Instruction], action: Action) -> bool {
    for instruction in plan.iter() {
        if instruction.action() != action {
            return false;
        }
    }
    true
}

fn any(plan: &[Instruction], action: Action) -> bool {
    for instruction in plan.iter() {
        if instruction.action() == action {
            return true;
        }
    }
    false
}

fn main() {
    let mut t = Tester { failures: 0 };

    let old_data: Vec<u8> = bytes("the quick brown fox jumps over the lazy dog");

    // Identical files: every block should be a copy reference.
    let plan1: Vec<Instruction> = compute_sync_plan(&old_data, &old_data).unwrap();
    let reconstructed1: Vec<u8> = apply_sync_plan(&old_data, &plan1).unwrap();
    t.check(
        1,
        all(&plan1, Action::Copy) && reconstructed1 == old_data,
        "Identical files -> all copy instructions, round-trips",
    );

    // Completely different file: every block should be literal.
    let new_data2: Vec<u8> = bytes("zzzz!!!!####^^^^@@@@&&&&****~~~~");
    let plan2: Vec<Instruction> = compute_sync_plan(&old_data, &new_data2).unwrap();
    let reconstructed2: Vec<u8> = apply_sync_plan(&old_data, &plan2).unwrap();
    t.check(
        2,
        all(&plan2, Action::Literal) && reconstructed2 == new_data2,
        "Completely different file -> all literal, round-trips",
    );

    // Mostly-same file with a block-aligned change in the middle: the unaffected blocks before/after should
    // still be copies.
    let new_data3: Vec<u8> = bytes("the quick GREEN fox jumps over the lazy dog");
    let plan3: Vec<Instruction> = compute_sync_plan(&old_data, &new_data3).unwrap();
    let reconstructed3: Vec<u8> = apply_sync_plan(&old_data, &plan3).unwrap();
    let has_mix: bool = any(&plan3, Action::Copy) && any(&plan3, Action::Literal);
    t.check(
        3,
        has_mix && reconstructed3 == new_data3,
        "Partial change -> mix of copy/literal, round-trips",
    );

    // Empty old file: nothing to copy from, everything must be literal.
    let empty: Vec<u8> = Vec::new();
    let plan4: Vec<Instruction> = compute_sync_plan(&empty, &new_data2).unwrap();
    let reconstructed4: Vec<u8> = apply_sync_plan(&empty, &plan4).unwrap();
    t.check(
        4,
        all(&plan4, Action::Literal) && reconstructed4 == new_data2,
        "Empty old file -> all literal, round-trips",
    );

    // Empty new file: empty plan, empty reconstruction.
    let plan5: Vec<Instruction> = compute_sync_plan(&old_data, &empty).unwrap();
    let reconstructed5: Vec<u8> = apply_sync_plan(&old_data, &plan5).unwrap();
    t.check(
        5,
        plan5.is_empty() && reconstructed5.is_empty(),
        "Empty new file -> empty plan, empty round-trip",
    );

    // Extra checks: a shifted insertion still round-trips, and bad block sizes are rejected.
    let mut shifted: Vec<u8> = bytes("XX");
    shifted.extend_from_slice(&old_data);
    let plan6: Vec<Instruction> = compute_sync_plan(&old_data, &shifted).unwrap();
    t.check(
        6,
        apply_sync_plan(&old_data, &plan6).unwrap() == shifted,
        "an insertion that shifts block alignment still round-trips (via literals)",
    );

    let mut rng = Rng(77);
    let mut bad: u32 = 0;
    for _round in 0..300 {
        let before_len: usize = rng.next_int(40) as usize;
        let mut before: Vec<u8> = Vec::new();
        for _i in 0..before_len {
            before.push(b'a' + rng.next_int(3) as u8);
        }
        let mut after: Vec<u8> = before.clone();
        for i in 0..after.len() {
            if rng.next_int(10) == 0 {
                after[i] = b'a' + rng.next_int(3) as u8;
            }
        }
        let block_size: usize = 1 + rng.next_int(6) as usize;
        let plan: Vec<Instruction> = compute_sync_plan_with(&before, &after, block_size).unwrap();
        let rebuilt: Result<Vec<u8>, String> = apply_sync_plan_with(&before, &plan, block_size);
        if rebuilt != Ok(after.clone()) {
            bad += 1;
        }
    }
    t.check(
        7,
        bad == 0,
        &format!("300 seeded random edits with random block sizes all round-trip | Bad: {}", bad),
    );

    let rejected: bool = compute_sync_plan_with(&old_data, &old_data, 0).is_err();
    t.check(8, rejected, "block size < 1 raises IllegalArgumentException (returns Err)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
