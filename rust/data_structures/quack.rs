// This problem was asked by Google.
//
// A quack is a data structure combining properties of both stacks and queues. It can be viewed as a list of elements written left to right such that three operations are possible:
//
// push(x): add a new item x to the left end of the list
// pop(): remove and return the item on the left end of the list
// pull(): remove the item on the right end of the list.
// Implement a quack using three stacks and O(1) additional memory, so that the amortized time for any push, pop, or pull operation is O(1)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::VecDeque;

/// Read as a list from left to right, the quack is: left stack (top = left end), then right stack
/// (bottom -> top = left -> right). push and pop work on the left stack, pull on the right stack, so each is O(1)
/// while its stack has items. When one side runs dry, the third (helper) stack lets us rebalance using only stack
/// moves (pop one, push onto another) and a few integer counters (O(1) extra memory): all the items are on the
/// other stack, and we deal the half of them nearest the empty end across to the empty stack, lifting the other
/// half out of the way onto the helper and back. After that both sides hold about half, so at least n/2 cheap
/// operations must happen before the next rebalance of that size: the O(n) rebalance is paid for by those
/// operations, giving O(1) amortised cost (potential = | left size - right size |). The helper is empty between
/// operations.
///
/// pull returns the removed item too (the prompt only says to remove it). pop or pull on an empty quack returns
/// None (the Java NoSuchElementException / Python IndexError). Items may be anything, including `None` when T is
/// an `Option` (the stacks are Vecs used only at their end).
///
/// Time Complexity: O(1) amortised for push, pop and pull
/// Space Complexity: O(n) for the items, O(1) beyond the three stacks
pub struct Quack<T> {
    left: Vec<T>,
    right: Vec<T>,
    helper: Vec<T>,
    moves: u64, // element transfers, to measure the amortised cost
}

impl<T> Quack<T> {
    pub fn new() -> Quack<T> {
        Quack { left: Vec::new(), right: Vec::new(), helper: Vec::new(), moves: 0 }
    }

    fn mv(source: &mut Vec<T>, target: &mut Vec<T>, moves: &mut u64) {
        if let Some(item) = source.pop() {
            target.push(item);
            *moves += 1;
        }
    }

    /// Adds a new item to the left end of the list.
    pub fn push(&mut self, item: T) {
        self.left.push(item);
    }

    /// Removes and returns the item on the left end of the list (None when empty).
    pub fn pop(&mut self) -> Option<T> {
        if self.left.is_empty() {
            if self.right.is_empty() {
                return None;
            }
            Quack::rebalance(&mut self.right, &mut self.left, &mut self.helper, &mut self.moves);
        }
        self.left.pop()
    }

    /// Removes and returns the item on the right end of the list (None when empty).
    pub fn pull(&mut self) -> Option<T> {
        if self.right.is_empty() {
            if self.left.is_empty() {
                return None;
            }
            Quack::rebalance(&mut self.left, &mut self.right, &mut self.helper, &mut self.moves);
        }
        self.right.pop()
    }

    /// Move the half of `full` that is nearest to the empty side onto `empty`, keeping the order of
    /// everything. In `full` that half is the BOTTOM part, because the empty side's end of the list is at
    /// the bottom of the full stack.
    fn rebalance(full: &mut Vec<T>, empty: &mut Vec<T>, helper: &mut Vec<T>, moves: &mut u64) {
        let n = full.len();
        let keep_top = n / 2; // items staying in `full` (the far half)
        for _ in 0..keep_top {
            Quack::mv(full, helper, moves); // lift the far half out of the way
        }
        while !full.is_empty() {
            Quack::mv(full, empty, moves); // deal the near half across (this reverses it, as needed)
        }
        while !helper.is_empty() {
            Quack::mv(helper, full, moves); // put the far half back, order restored
        }
    }

    /// Number of items.
    pub fn size(&self) -> usize {
        self.left.len() + self.right.len()
    }

    /// Number of element transfers between stacks so far (for measuring the amortised cost).
    pub fn moves(&self) -> u64 {
        self.moves
    }

    /// For tests: the helper stack must be empty between operations.
    pub fn helper_is_empty(&self) -> bool {
        self.helper.is_empty()
    }
}

impl<T: Clone> Quack<T> {
    /// Left to right (for inspection and tests).
    pub fn to_list(&self) -> Vec<T> {
        let mut result: Vec<T> = Vec::new();
        let mut i = self.left.len();
        while i > 0 {
            i -= 1;
            result.push(self.left[i].clone());
        }
        for item in self.right.iter() {
            result.push(item.clone());
        }
        result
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

    let mut quack: Quack<i32> = Quack::new();
    for value in 1..=4 {
        quack.push(value); // list is now 4 3 2 1 (left to right)
    }
    let mut ok = quack.to_list() == vec![4, 3, 2, 1]
        && quack.pop() == Some(4)
        && quack.pull() == Some(1)
        && quack.to_list() == vec![3, 2];
    t.check(
        1,
        ok,
        &format!("push 1..4 gives 4 3 2 1; pop returns 4, pull removes 1, leaving 3 2 | Got: {:?}", quack.to_list()),
    );

    quack = Quack::new();
    ok = quack.size() == 0;
    if quack.pop().is_some() {
        ok = false;
    }
    if quack.pull().is_some() {
        ok = false;
    }
    t.check(2, ok, "pop and pull on an empty quack return None");

    quack = Quack::new();
    for value in 1..=7 {
        quack.push(value);
    }
    let mut pulled: Vec<i32> = Vec::new();
    for _ in 0..7 {
        pulled.push(quack.pull().unwrap());
    }
    t.check(
        3,
        pulled == vec![1, 2, 3, 4, 5, 6, 7] && quack.size() == 0,
        &format!("pulling everything returns the oldest first (queue behaviour) | Got: {:?}", pulled),
    );

    quack = Quack::new();
    for value in 1..=7 {
        quack.push(value);
    }
    let mut popped: Vec<i32> = Vec::new();
    for _ in 0..7 {
        popped.push(quack.pop().unwrap());
    }
    t.check(
        4,
        popped == vec![7, 6, 5, 4, 3, 2, 1],
        &format!("popping everything returns the newest first (stack behaviour) | Got: {:?}", popped),
    );

    let mut test_number: u32 = 4;
    let configs: Vec<(i64, i32, i32, i32)> = vec![(167, 1, 1, 1), (168, 3, 1, 1), (169, 1, 3, 1), (170, 1, 1, 3)];
    for config in configs.iter() {
        test_number += 1;
        let mut rng = Rng::new(config.0);
        let total: i32 = config.1 + config.2 + config.3;
        let mut subject: Quack<i32> = Quack::new();
        let mut oracle: VecDeque<i32> = VecDeque::new();
        let mut bad: Option<String> = None;
        for step in 0..5000i32 {
            let roll = rng.next_int(total);
            // push, pop, pull
            let action: i32 = if roll < config.1 {
                0
            } else if roll < config.1 + config.2 {
                1
            } else {
                2
            };
            if action == 0 {
                subject.push(step);
                oracle.push_front(step);
            } else if oracle.is_empty() {
                continue;
            } else if action == 1 {
                if subject.pop() != oracle.pop_front() {
                    bad = Some(format!("pop mismatch at step {}", step));
                    break;
                }
            } else {
                if subject.pull() != oracle.pop_back() {
                    bad = Some(format!("pull mismatch at step {}", step));
                    break;
                }
            }
            let expected_list: Vec<i32> = oracle.iter().cloned().collect();
            if !subject.helper_is_empty() || subject.to_list() != expected_list {
                bad = Some(format!("state mismatch or helper not empty at step {}", step));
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
                "5000 seeded random operations (weights push/pop/pull = {}, {}, {}) match a VecDeque; the helper stack is empty after every operation | {}",
                config.1, config.2, config.3, suffix
            ),
        );
    }

    test_number += 1;
    let mut measured: Quack<i32> = Quack::new();
    let mut operations: u64 = 0;
    for value in 0..20_000 {
        measured.push(value);
        operations += 1;
    }
    for _ in 0..10_000 {
        let _ = measured.pull();
        let _ = measured.pop();
        operations += 2;
    }
    t.check(
        test_number,
        measured.moves() <= 4 * operations,
        &format!(
            "alternating pull and pop after 20000 pushes: {} element moves over {} operations (amortised under 4 per operation)",
            measured.moves(),
            operations
        ),
    );

    test_number += 1;
    measured = Quack::new();
    operations = 0;
    for value in 0..1000 {
        measured.push(value);
        operations += 1;
    }
    for _ in 0..200_000 {
        // a pull then a push, over and over, from a full queue-like state
        let _ = measured.pull();
        measured.push(0);
        operations += 2;
    }
    for _ in 0..200_000 {
        // then a pop and a pull alternating on the same quack
        let _ = measured.pop();
        let _ = measured.pull();
        measured.push(0);
        measured.push(0);
        operations += 4;
    }
    t.check(
        test_number,
        measured.moves() <= 4 * operations,
        &format!(
            "repeated worst-case patterns stay amortised O(1): {} moves over {} operations",
            measured.moves(),
            operations
        ),
    );

    // Extra Java case: null items (None) are ordinary items.
    test_number += 1;
    let mut with_nulls: Quack<Option<String>> = Quack::new();
    with_nulls.push(None);
    with_nulls.push(Some("x".to_string()));
    with_nulls.push(None);
    ok = with_nulls.size() == 3;
    ok = ok && with_nulls.pull() == Some(None);
    ok = ok && with_nulls.pull() == Some(Some("x".to_string()));
    ok = ok && with_nulls.pop() == Some(None);
    ok = ok && with_nulls.size() == 0;
    t.check(test_number, ok, "null items are stored and returned like any other item");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
