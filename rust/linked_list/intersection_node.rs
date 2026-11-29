// This problem was asked by Google.
//
// Given two singly linked lists that intersect at some point, find the
// intersecting node. The lists are non-cyclical.
//
// For example, given A = 3 -> 7 -> 8 -> 10 and B = 99 -> 1 -> 8 -> 10, return
// the node with value 8.
//
// In this example, assume nodes with the same value are the exact same node
// objects.
//
// Do this in O(M + N) time (where M and N are the lengths of the lists) and
// constant space.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// A node lives in an arena (`Arena::nodes`) and `next` is an index into the same arena, so two lists can
/// share a tail. Two nodes are the same object exactly when their indices are equal (this replaces Java's
/// reference comparison).
pub struct Node<T> {
    pub val: T,
    pub next: Option<usize>,
}

pub struct Arena<T> {
    pub nodes: Vec<Node<T>>,
}

impl<T> Arena<T> {
    pub fn new() -> Arena<T> {
        Arena { nodes: Vec::new() }
    }

    /// Adds a node whose successor is `next` and returns its index.
    pub fn add(&mut self, val: T, next: Option<usize>) -> usize {
        self.nodes.push(Node { val: val, next: next });
        self.nodes.len() - 1
    }

    fn next_of(&self, node: Option<usize>) -> Option<usize> {
        match node {
            None => None,
            Some(i) => self.nodes[i].next,
        }
    }

    fn length(&self, head: Option<usize>) -> usize {
        let mut count: usize = 0;
        let mut node = head;
        while node.is_some() {
            count += 1;
            node = self.next_of(node);
        }
        count
    }
}

/// Length-difference walk: measure both lists' lengths, advance the pointer on the longer list by the
/// difference so both pointers are the same distance from the end, then step both forward together -- they
/// must meet at the intersection node (or both hit None if there is none). Avoids the O(M+N) extra space a
/// visited-set approach would use. Returns the shared node (compared by identity), or None if the lists never
/// converge.
///
/// Time Complexity: O(M + N)
/// Space Complexity: O(1)
pub fn get_intersection_node<T>(arena: &Arena<T>, head_a: Option<usize>, head_b: Option<usize>) -> Option<usize> {
    let len_a = arena.length(head_a);
    let len_b = arena.length(head_b);
    let mut a = head_a;
    let mut b = head_b;

    if len_a > len_b {
        for _ in 0..(len_a - len_b) {
            a = arena.next_of(a);
        }
    } else {
        for _ in 0..(len_b - len_a) {
            b = arena.next_of(b);
        }
    }

    while a != b {
        a = arena.next_of(a);
        b = arena.next_of(b);
    }

    a // the shared node, or None if the lists never converge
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

    // Shared tail: 8 -> 10
    let mut arena: Arena<i32> = Arena::new();
    let ten = arena.add(10, None);
    let shared = arena.add(8, Some(ten));
    let seven = arena.add(7, Some(shared));
    let a = arena.add(3, Some(seven));
    let one = arena.add(1, Some(shared));
    let b = arena.add(99, Some(one));

    let result = get_intersection_node(&arena, Some(a), Some(b));
    let shown: String = match result {
        None => "None".to_string(),
        Some(i) => arena.nodes[i].val.to_string(),
    };
    t.check(
        1,
        result == Some(shared),
        &format!("Expected node with val 8, Got val {}", shown),
    );

    // Same length lists, intersection near the head.
    let mut arena2: Arena<String> = Arena::new();
    let shared2 = arena2.add("x".to_string(), None);
    let a2 = arena2.add("1".to_string(), Some(shared2));
    let b2 = arena2.add("2".to_string(), Some(shared2));
    let result2 = get_intersection_node(&arena2, Some(a2), Some(b2));
    t.check(2, result2 == Some(shared2), "Expected shared2 node");

    // No intersection at all.
    let mut arena3: Arena<i32> = Arena::new();
    let two = arena3.add(2, None);
    let a3 = arena3.add(1, Some(two));
    let four = arena3.add(4, None);
    let b3 = arena3.add(3, Some(four));
    let result3 = get_intersection_node(&arena3, Some(a3), Some(b3));
    t.check(3, result3.is_none(), &format!("Expected None (null), Got {:?}", result3));

    // One list empty.
    let mut arena4: Arena<i32> = Arena::new();
    let only = arena4.add(1, None);
    let result4 = get_intersection_node(&arena4, None, Some(only));
    t.check(4, result4.is_none(), &format!("Expected None (null), Got {:?}", result4));

    // Identical single shared node with very different prefix lengths.
    let mut arena5: Arena<String> = Arena::new();
    let tail = arena5.add("end".to_string(), None);
    let n4 = arena5.add("4".to_string(), Some(tail));
    let n3 = arena5.add("3".to_string(), Some(n4));
    let n2 = arena5.add("2".to_string(), Some(n3));
    let long_list = arena5.add("1".to_string(), Some(n2));
    let short_list = arena5.add("9".to_string(), Some(tail));
    let result5 = get_intersection_node(&arena5, Some(long_list), Some(short_list));
    t.check(5, result5 == Some(tail), "Expected tail node");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
