// This problem was asked by Google.
//
// Given a linked list, sort it in O(n log n) time and constant space.
//
// For example, the linked list 4 -> 1 -> -3 -> 99 should become
// -3 -> 1 -> 4 -> 99

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp;

/// Index value meaning "null" in the node arena.
const NIL: usize = usize::MAX;

/// Node arena: node i has value `val[i]` and successor `next[i]` (NIL = none). Using indices as node identity
/// lets the tests check that nodes are relinked rather than copied.
struct ListArena {
    val: Vec<i32>,
    next: Vec<usize>,
}

impl ListArena {
    fn new() -> ListArena {
        ListArena { val: Vec::new(), next: Vec::new() }
    }

    fn new_node(&mut self, val: i32, next: usize) -> usize {
        self.val.push(val);
        self.next.push(next);
        self.val.len() - 1
    }

    /// Cuts the list after `size` nodes and returns the head of the rest.
    fn split(&mut self, head0: usize, size: usize) -> usize {
        let mut head = head0;
        for _ in 0..(size - 1) {
            if head == NIL {
                break;
            }
            head = self.next[head];
        }
        if head == NIL {
            return NIL;
        }
        let rest = self.next[head];
        self.next[head] = NIL;
        rest
    }

    /// Merges sorted lists a and b onto `tail`; returns the new tail.
    fn merge(&mut self, a0: usize, b0: usize, tail0: usize) -> usize {
        let mut a = a0;
        let mut b = b0;
        let mut tail = tail0;
        while a != NIL && b != NIL {
            if self.val[a] <= self.val[b] {
                // <= keeps equal values in their original order
                self.next[tail] = a;
                a = self.next[a];
            } else {
                self.next[tail] = b;
                b = self.next[b];
            }
            tail = self.next[tail];
        }
        self.next[tail] = if a != NIL { a } else { b };
        while self.next[tail] != NIL {
            tail = self.next[tail];
        }
        tail
    }

    /// Bottom-up merge sort. A recursive merge sort would use O(log n) stack space; instead, merge runs of
    /// length 1, then 2, then 4, ... in passes over the list, relinking nodes in place. That is O(n log n) time
    /// with genuinely O(1) extra space (a few indices). The sort is stable, and nodes are relinked, not copied.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(1)
    pub fn sort_list(&mut self, head: usize) -> usize {
        if head == NIL || self.next[head] == NIL {
            return head;
        }

        let mut length: usize = 0;
        let mut node = head;
        while node != NIL {
            length += 1;
            node = self.next[node];
        }

        let dummy = self.new_node(0, head);
        let mut size: usize = 1;
        while size < length {
            let mut current = self.next[dummy];
            let mut tail = dummy;
            while current != NIL {
                let left = current;
                let right = self.split(left, size);
                current = self.split(right, size);
                tail = self.merge(left, right, tail);
            }
            size *= 2;
        }
        self.next[dummy]
    }

    pub fn from_list(&mut self, values: &[i32]) -> usize {
        let mut head = NIL;
        let mut i = values.len();
        while i > 0 {
            i -= 1;
            head = self.new_node(values[i], head);
        }
        head
    }

    pub fn to_list(&self, head0: usize) -> Vec<i32> {
        let mut values: Vec<i32> = Vec::new();
        let mut head = head0;
        while head != NIL {
            values.push(self.val[head]);
            head = self.next[head];
        }
        values
    }

    fn node_ids(&self, head0: usize) -> Vec<usize> {
        let mut ids: Vec<usize> = Vec::new();
        let mut head = head0;
        while head != NIL {
            ids.push(head);
            head = self.next[head];
        }
        ids
    }
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        ((self.next_u64() >> 11) % (bound as u64)) as usize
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

    let inputs: Vec<Vec<i32>> = vec![
        vec![4, 1, -3, 99],
        vec![],
        vec![5],
        vec![2, 1],
        vec![1, 2, 3, 4, 5],
        vec![5, 4, 3, 2, 1],
        vec![3, 3, 1, 1, 2],
        vec![7, 3, 9, 1, 8, 2, 6], // not a power-of-two length
    ];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![-3, 1, 4, 99],
        vec![],
        vec![5],
        vec![1, 2],
        vec![1, 2, 3, 4, 5],
        vec![1, 2, 3, 4, 5],
        vec![1, 1, 2, 3, 3],
        vec![1, 2, 3, 6, 7, 8, 9],
    ];
    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let mut arena = ListArena::new();
        let head = arena.from_list(&inputs[i]);
        let sorted = arena.sort_list(head);
        let result = arena.to_list(sorted);
        t.check(
            number,
            result == expecteds[i],
            &format!("{:?} | Expected: {:?}, Got: {:?}", inputs[i], expecteds[i], result),
        );
    }

    // Stable and relinking: equal values keep their original node order, and the same nodes come back.
    number += 1;
    let mut arena = ListArena::new();
    let c = arena.new_node(1, NIL);
    let b = arena.new_node(0, c);
    let a = arena.new_node(1, b);
    let sorted_head = arena.sort_list(a);
    let nodes = arena.node_ids(sorted_head);
    let ok = nodes.len() == 3 && nodes[0] == b && nodes[1] == a && nodes[2] == c;
    t.check(number, ok, "stable, and relinks the original node objects");

    number += 1;
    let mut rng = Rng::new(11);
    let mut mismatches: Vec<Vec<i32>> = Vec::new();
    for _round in 0..200 {
        let len = rng.next_int(41);
        let mut values: Vec<i32> = Vec::new();
        for _ in 0..len {
            values.push(rng.next_int(41) as i32 - 20);
        }
        let mut expected = values.clone();
        expected.sort();
        let mut arena = ListArena::new();
        let head = arena.from_list(&values);
        let sorted = arena.sort_list(head);
        if arena.to_list(sorted) != expected {
            mismatches.push(values.clone());
        }
    }
    let shown = cmp::min(2, mismatches.len());
    t.check(
        number,
        mismatches.is_empty(),
        &format!("200 seeded random lists match sorted() | Mismatches: {:?}", &mismatches[..shown]),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
