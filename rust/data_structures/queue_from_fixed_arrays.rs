// This problem was asked by Netflix.
//
// Implement a queue using a set of fixed-length arrays.
//
// The queue should support enqueue, dequeue, and get_size operations.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::VecDeque;

/// One fixed-length array ("block") plus a link to the next block. The blocks live in an arena (`Vec<Block<T>>`)
/// and the link is an index, which is the safe-Rust equivalent of the Java `Block next` reference.
struct Block<T> {
    slots: Vec<Option<T>>, // exactly block_size slots, created once and never resized
    next: Option<usize>,
}

/// A linked chain of fixed-length arrays ("blocks") -- the Rust port of the Python `FixedArrayQueue`. Every
/// block is an array of exactly block_size slots, created once and never resized, plus a link to the next block.
/// - enqueue writes at the tail position of the last block; when that block is full a new fixed-length block is
///   linked on.
/// - dequeue reads from the head position of the first block, clears the slot, and drops the block once all of
///   its slots are consumed (it goes onto a free list for reuse, so memory follows the queue size).
/// - when the queue becomes empty both positions are reset so the remaining block is reused.
///
/// At most ceil(size / block_size) + 1 blocks exist at any time. The size is tracked explicitly, so an item
/// that looks "null" or zero-like is a perfectly valid item.
///
/// Time Complexity: O(1) per operation (amortised over the cheap block allocation)
/// Space Complexity: O(n) for n queued items
pub struct QueueFromFixedArrays<T> {
    block_size: usize,
    blocks: Vec<Block<T>>,
    free: Vec<usize>,
    head: usize,
    tail: usize,
    head_index: usize, // next slot to read in the head block
    tail_index: usize, // next slot to write in the tail block
    size: usize,
}

impl<T> QueueFromFixedArrays<T> {
    pub fn new() -> QueueFromFixedArrays<T> {
        match QueueFromFixedArrays::with_block_size(4) {
            Ok(q) => q,
            Err(_) => panic!("default block size 4 is valid"),
        }
    }

    /// Returns Err unless block_size is at least 1.
    pub fn with_block_size(block_size: i64) -> Result<QueueFromFixedArrays<T>, String> {
        if block_size < 1 {
            return Err("block_size must be a positive integer".to_string());
        }
        let bs = block_size as usize;
        let mut q = QueueFromFixedArrays {
            block_size: bs,
            blocks: Vec::new(),
            free: Vec::new(),
            head: 0,
            tail: 0,
            head_index: 0,
            tail_index: 0,
            size: 0,
        };
        let first = q.new_block();
        q.head = first;
        q.tail = first;
        Ok(q)
    }

    /// Allocates a fixed-length block (reusing one from the free list when possible) and returns its index.
    fn new_block(&mut self) -> usize {
        if let Some(idx) = self.free.pop() {
            for slot in self.blocks[idx].slots.iter_mut() {
                *slot = None;
            }
            self.blocks[idx].next = None;
            return idx;
        }
        let mut slots: Vec<Option<T>> = Vec::new();
        for _ in 0..self.block_size {
            slots.push(None);
        }
        self.blocks.push(Block { slots: slots, next: None });
        self.blocks.len() - 1
    }

    pub fn enqueue(&mut self, item: T) {
        if self.tail_index == self.block_size {
            let block = self.new_block();
            let old_tail = self.tail;
            self.blocks[old_tail].next = Some(block);
            self.tail = block;
            self.tail_index = 0;
        }
        let t = self.tail;
        let ti = self.tail_index;
        self.blocks[t].slots[ti] = Some(item);
        self.tail_index += 1;
        self.size += 1;
    }

    /// Removes and returns the oldest item; returns None when the queue is empty.
    pub fn dequeue(&mut self) -> Option<T> {
        if self.size == 0 {
            return None;
        }
        let h = self.head;
        let hi = self.head_index;
        let item: Option<T> = self.blocks[h].slots[hi].take(); // do not keep the item alive
        self.head_index += 1;
        self.size -= 1;
        if self.size == 0 {
            self.head = self.tail; // reuse the last block from the start
            self.head_index = 0;
            self.tail_index = 0;
        } else if self.head_index == self.block_size {
            let next: Option<usize> = self.blocks[h].next;
            if let Some(n) = next {
                self.head = n;
            }
            self.head_index = 0;
            self.free.push(h);
        }
        item
    }

    pub fn get_size(&self) -> usize {
        self.size
    }

    /// Lengths of the arrays currently in use (all equal to block_size).
    pub fn block_lengths(&self) -> Vec<usize> {
        let mut lengths: Vec<usize> = Vec::new();
        let mut current: Option<usize> = Some(self.head);
        while let Some(b) = current {
            lengths.push(self.blocks[b].slots.len());
            current = self.blocks[b].next;
        }
        lengths
    }
}

// --- Test Suite ---

/// Java's java.util.Random (48-bit LCG) so the seeded streams match the Java tests.
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: i64) -> Rng {
        Rng { seed: ((seed as u64) ^ 0x5DEECE66Du64) & ((1u64 << 48) - 1) }
    }

    fn next_bits(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66Du64).wrapping_add(0xBu64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if (bound & bound.wrapping_neg()) == bound {
            return (((bound as i64) * (self.next_bits(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
    }

    fn next_double(&mut self) -> f64 {
        let a: i64 = (self.next_bits(26) as i64) << 27;
        let b: i64 = self.next_bits(27) as i64;
        ((a + b) as f64) * (1.0 / ((1u64 << 53) as f64))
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

/// Items of mixed "falsy-looking" kinds; the derived PartialEq compares both the variant (type) and the value.
#[derive(Debug, Clone, PartialEq)]
enum Item {
    Null,
    Int(i32),
    Bool(bool),
    Str(String),
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut queue: QueueFromFixedArrays<i32> = QueueFromFixedArrays::with_block_size(3).unwrap();
    for value in 1..=8 {
        queue.enqueue(value);
    }
    let mut first: Vec<i32> = Vec::new();
    for _ in 0..3 {
        first.push(queue.dequeue().unwrap());
    }
    t.check(
        1,
        first == vec![1, 2, 3] && queue.get_size() == 5,
        &format!("enqueue 1..8 then dequeue 3 (FIFO order, size 5) | Got: {:?}, size {}", first, queue.get_size()),
    );

    let mut fresh: QueueFromFixedArrays<i32> = QueueFromFixedArrays::new();
    let mut ok = fresh.get_size() == 0;
    if fresh.dequeue().is_some() {
        ok = false;
    }
    t.check(2, ok, "a new queue has size 0 and dequeue on it returns None");

    let mut mixed: QueueFromFixedArrays<Item> = QueueFromFixedArrays::with_block_size(2).unwrap();
    let items: Vec<Item> = vec![
        Item::Null,
        Item::Int(0),
        Item::Bool(false),
        Item::Str(String::new()),
        Item::Null,
    ];
    for item in items.iter() {
        mixed.enqueue(item.clone());
    }
    let mut got: Vec<Item> = Vec::new();
    for _ in 0..items.len() {
        match mixed.dequeue() {
            Some(x) => got.push(x),
            None => break,
        }
    }
    let same = got == items;
    t.check(
        3,
        same,
        &format!(
            "null, 0, false and \"\" are real items, returned with their types (size is tracked, not inferred from slots) | Got: {:?}",
            got
        ),
    );

    let mut accepted: Vec<i64> = Vec::new();
    for bad in vec![0i64, -1i64, i32::MIN as i64] {
        let attempt: Result<QueueFromFixedArrays<i32>, String> = QueueFromFixedArrays::with_block_size(bad);
        if attempt.is_ok() {
            accepted.push(bad);
        }
    }
    // The Python test also feeds 2.5, "3", True and None; those wrong types cannot be expressed with an integer parameter.
    t.check(
        4,
        accepted.is_empty(),
        &format!("invalid block sizes are rejected with Err | Accepted: {:?}", accepted),
    );

    let mut test_number: u32 = 4;
    for block_size in vec![1usize, 2, 3, 7, 64] {
        test_number += 1;
        let mut rng = Rng::new(160 + block_size as i64);
        let mut q: QueueFromFixedArrays<i32> = QueueFromFixedArrays::with_block_size(block_size as i64).unwrap();
        let mut oracle: VecDeque<i32> = VecDeque::new();
        let mut bad: Option<String> = None;
        for step in 0..6000 {
            if !oracle.is_empty() && rng.next_double() < 0.48 {
                if q.dequeue() != oracle.pop_front() {
                    bad = Some(format!("dequeue differs at step {}", step));
                    break;
                }
            } else {
                let value = rng.next_int(100);
                q.enqueue(value);
                oracle.push_back(value);
            }
            let lengths: Vec<usize> = q.block_lengths();
            let mut all_fixed = true;
            for length in lengths.iter() {
                all_fixed &= *length == block_size;
            }
            if q.get_size() != oracle.len()
                || lengths.len() > (oracle.len() + block_size - 1) / block_size + 1
                || !all_fixed
            {
                bad = Some(format!("size or block invariant broken at step {}", step));
                break;
            }
        }
        let suffix: String = match &bad {
            None => String::new(),
            Some(s) => s.clone(),
        };
        t.check(
            test_number,
            bad.is_none(),
            &format!(
                "block size {}: 6000 seeded random operations match VecDeque; every block stays a fixed-length array and the block count stays within ceil(size/{}) + 1 | {}",
                block_size, block_size, suffix
            ),
        );
    }

    test_number += 1;
    let mut big: QueueFromFixedArrays<i32> = QueueFromFixedArrays::with_block_size(4).unwrap();
    for value in 0..10_000 {
        big.enqueue(value);
    }
    let peak = big.block_lengths().len();
    let mut drained_in_order = true;
    for value in 0..10_000 {
        drained_in_order &= big.dequeue() == Some(value);
    }
    t.check(
        test_number,
        drained_in_order && peak == 2500 && big.block_lengths().len() == 1 && big.get_size() == 0,
        &format!(
            "10000 items use 2500 blocks and drain back to one reusable block | Peak {}, now {}",
            peak,
            big.block_lengths().len()
        ),
    );

    test_number += 1;
    let mut steady: QueueFromFixedArrays<i32> = QueueFromFixedArrays::with_block_size(4).unwrap();
    let mut most: usize = 0;
    for value in 0..100_000 {
        steady.enqueue(value);
        if value >= 2 {
            let _ = steady.dequeue();
        }
        let blocks_now = steady.block_lengths().len();
        if blocks_now > most {
            most = blocks_now;
        }
    }
    t.check(
        test_number,
        most <= 2 && steady.get_size() == 2,
        &format!(
            "100000 enqueue/dequeue pairs on a queue of about 2 items never use more than 2 blocks (memory does not grow with traffic) | Max blocks: {}",
            most
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
