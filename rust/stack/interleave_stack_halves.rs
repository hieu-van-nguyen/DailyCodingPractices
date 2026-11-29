// This problem was asked by Google.
//
// Given a stack of N elements, interleave the first half of the stack with the second half reversed using only one other queue. This should be done in-place.
//
// Recall that you can only push or pop from a stack, and enqueue or dequeue from a queue.
//
// For example, if the stack is [1, 2, 3, 4, 5], it should become [1, 5, 2, 4, 3]. If the stack is [1, 2, 3, 4], it should become [1, 4, 2, 3].
//
// Hint: Try working backwards from the end state.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::VecDeque;

/// The only operations the algorithm may use on the stack: push, pop and size.
pub trait Stack {
    type Item;

    fn push(&mut self, item: Self::Item);

    fn pop(&mut self) -> Option<Self::Item>;

    fn size(&self) -> usize;
}

/// A `VecDeque` used as a stack (top = front: push/pop work at the head). This is the counterpart of the
/// Java `Deque` overload.
impl<T> Stack for VecDeque<T> {
    type Item = T;

    fn push(&mut self, item: T) {
        self.push_front(item);
    }

    fn pop(&mut self) -> Option<T> {
        self.pop_front()
    }

    fn size(&self) -> usize {
        self.len()
    }
}

/// Interleaves the stack in place. Stacks are written bottom to top, so [1, 2, 3, 4, 5] has 5 on top. The only
/// operations used are push, pop and size on the stack, plus enqueue and dequeue on one helper queue. Working
/// backwards from the end state [1, 5, 2, 4, 3] (bottom to top), the pushes must happen in the order
/// s0, s(n-1), s1, s(n-2), ... : alternately the ORIGINAL BOTTOM and the ORIGINAL TOP of what is left.
///
/// 1. Pop everything into the queue. The queue now reads, front to back, from the old top to the old bottom:
///    s(n-1), ..., s1, s0.
/// 2. Repeat until the queue is empty: the back of the queue is the next element still at the bottom end, so
///    rotate the queue (dequeue the front, enqueue it again) size - 1 times to bring it to the front, dequeue it
///    and push it; the front is then the next element of the old top end: dequeue it and push it (if any is
///    left).
///
/// For [1, 2, 3, 4, 5]: queue 5 4 3 2 1; push 1, then 5; queue 4 3 2: push 2, then 4; queue 3: push 3. The
/// stack reads 1 5 2 4 3. Reaching the back of a queue costs a rotation, so the whole thing is O(n^2) queue
/// operations, with no memory besides the one queue.
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(n) for the queue (the stack itself is reused)
pub fn interleave_stack<S: Stack>(stack: &mut S) {
    // used only as a queue: push_back = enqueue, pop_front = dequeue
    let mut queue: VecDeque<S::Item> = VecDeque::new();
    while stack.size() > 0 {
        if let Some(item) = stack.pop() {
            queue.push_back(item);
        }
    }
    while !queue.is_empty() {
        // bring the back element to the front: rotate size - 1 times
        for _ in 1..queue.len() {
            if let Some(front) = queue.pop_front() {
                queue.push_back(front);
            }
        }
        if let Some(item) = queue.pop_front() {
            stack.push(item);
        }
        if !queue.is_empty() {
            if let Some(item) = queue.pop_front() {
                stack.push(item);
            }
        }
    }
}

/// Convenience wrapper for a `VecDeque` used as a stack (top = front).
pub fn interleave_deque<T>(stack: &mut VecDeque<T>) {
    interleave_stack(stack);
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

/// Small deterministic generator (splitmix64) standing in for java.util.Random.
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

/// Builds a stack from bottom-to-top items (the last item ends up on top).
fn stack_of<T: Clone>(bottom_to_top_items: &[T]) -> VecDeque<T> {
    let mut stack: VecDeque<T> = VecDeque::new();
    for item in bottom_to_top_items {
        stack.push_front(item.clone());
    }
    stack
}

/// The stack's contents read bottom to top.
fn bottom_to_top<T: Clone>(stack: &VecDeque<T>) -> Vec<T> {
    let mut items: Vec<T> = Vec::new();
    for item in stack.iter() {
        // iteration runs top to bottom
        items.push(item.clone());
    }
    items.reverse();
    items
}

/// A stack that offers only push, pop and size (nothing else can even be called on it).
struct StackOnly<T> {
    items: Vec<T>,
}

impl<T> Stack for StackOnly<T> {
    type Item = T;

    fn push(&mut self, item: T) {
        self.items.push(item);
    }

    fn pop(&mut self) -> Option<T> {
        self.items.pop()
    }

    fn size(&self) -> usize {
        self.items.len()
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut stack: VecDeque<i32> = stack_of(&[1, 2, 3, 4, 5]);
    interleave_stack(&mut stack);
    let got1: Vec<i32> = bottom_to_top(&stack);
    t.check(
        1,
        got1 == vec![1, 5, 2, 4, 3],
        &format!("prompt example, odd length | Expected: [1, 5, 2, 4, 3], Got: {:?}", got1),
    );

    let mut stack2: VecDeque<i32> = stack_of(&[1, 2, 3, 4]);
    interleave_stack(&mut stack2);
    let got2: Vec<i32> = bottom_to_top(&stack2);
    t.check(
        2,
        got2 == vec![1, 4, 2, 3],
        &format!("prompt example, even length | Expected: [1, 4, 2, 3], Got: {:?}", got2),
    );

    let inputs: Vec<Vec<&str>> = vec![
        vec![],
        vec!["7"],
        vec!["1", "2"],
        vec!["1", "2", "3"],
        vec!["1", "2", "3", "4", "5", "6"],
        vec!["a", "b", "c", "d", "e", "f", "g"],
    ];
    let expecteds: Vec<Vec<&str>> = vec![
        vec![],
        vec!["7"],
        vec!["1", "2"],
        vec!["1", "3", "2"],
        vec!["1", "6", "2", "5", "3", "4"],
        vec!["a", "g", "b", "f", "c", "e", "d"],
    ];
    let mut number: u32 = 2;
    for i in 0..inputs.len() {
        number += 1;
        let mut strings: VecDeque<&str> = VecDeque::new();
        for item in inputs[i].iter() {
            strings.push_front(*item);
        }
        interleave_stack(&mut strings);
        let got: Vec<&str> = bottom_to_top(&strings);
        t.check(
            number,
            got == expecteds[i],
            &format!("{:?} | Expected: {:?}, Got: {:?}", inputs[i], expecteds[i], got),
        );
    }

    number += 1;
    let mut restricted: StackOnly<i32> = StackOnly { items: Vec::new() };
    for value in 1..=5 {
        restricted.push(value);
    }
    interleave_stack(&mut restricted);
    let mut popped: Vec<i32> = Vec::new();
    while restricted.size() > 0 {
        if let Some(v) = restricted.pop() {
            popped.push(v);
        }
    }
    t.check(
        number,
        popped == vec![3, 4, 2, 5, 1],
        &format!(
            "the algorithm runs on a stack that only offers push, pop and size (nothing else is available) | Popped: {:?}",
            popped
        ),
    );

    number += 1;
    let mut rng = Rng(573);
    let mut bad: Vec<Vec<i32>> = Vec::new();
    for _round in 0..500 {
        let n: usize = rng.next_int(26);
        let mut items: Vec<i32> = Vec::new();
        for _ in 0..n {
            items.push(rng.next_int(100) as i32);
        }
        let mut expected: Vec<i32> = Vec::new();
        for i in 0..n {
            if i % 2 == 0 {
                expected.push(items[i / 2]);
            } else {
                expected.push(items[n - 1 - i / 2]);
            }
        }
        let mut s: VecDeque<i32> = VecDeque::new();
        for item in items.iter() {
            s.push_front(*item);
        }
        interleave_stack(&mut s);
        if bottom_to_top(&s) != expected {
            bad.push(items.clone());
        }
    }
    let shown = if bad.len() < 1 { bad.len() } else { 1 };
    t.check(
        number,
        bad.is_empty(),
        &format!(
            "500 seeded random stacks match the formula s0, s(n-1), s1, s(n-2), ... | Bad: {:?}",
            &bad[..shown]
        ),
    );

    number += 1;
    let mut big: VecDeque<i32> = VecDeque::new();
    for i in 0..300 {
        big.push_front(i);
    }
    // Java also asserts the same stack object is reused; here the function takes `&mut` so that holds by
    // construction, and we check that every element is kept exactly once.
    interleave_stack(&mut big);
    let mut sorted: Vec<i32> = bottom_to_top(&big);
    sorted.sort();
    let mut every_once: Vec<i32> = Vec::new();
    for i in 0..300 {
        every_once.push(i);
    }
    t.check(
        number,
        sorted == every_once,
        "it works in place on the same stack object and keeps every element once",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
