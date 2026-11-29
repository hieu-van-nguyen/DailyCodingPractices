// This problem was asked by Google.
//
// Given k sorted singly linked lists, write a function to merge all the
// lists into one sorted singly linked list.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Reverse;
use std::collections::BinaryHeap;

pub struct ListNode {
    pub val: i32,
    pub next: Option<Box<ListNode>>,
}

impl ListNode {
    pub fn new(val: i32) -> ListNode {
        ListNode { val: val, next: None }
    }
}

/// Push the head of every list into a min-heap keyed by value, always popping the smallest and pushing its
/// successor (if any) back in. Heap entries are (value, counter, list index) triples -- the counter is a
/// tiebreaker so that equal values are ordered deterministically (first pushed, first popped) instead of
/// depending on the heap's arbitrary choice between equal keys. The list index identifies which list's current
/// head the entry stands for (the lists are owned by a vector, so a node is detached from its list as it is
/// popped). Existing nodes are relinked, not copied.
///
/// Time Complexity: O(N log k), where N is the total number of nodes across all lists and k is the number
/// of lists
/// Space Complexity: O(k) for the heap
pub fn merge_k_lists(mut lists: Vec<Option<Box<ListNode>>>) -> Option<Box<ListNode>> {
    let mut heap: BinaryHeap<Reverse<(i32, usize, usize)>> = BinaryHeap::new();
    let mut counter: usize = 0;
    for idx in 0..lists.len() {
        let head_val: Option<i32> = match lists[idx].as_ref() {
            None => None,
            Some(node) => Some(node.val),
        };
        if let Some(v) = head_val {
            heap.push(Reverse((v, counter, idx)));
            counter += 1;
        }
    }

    // Nodes in merged (ascending) order; linked together at the end.
    let mut order: Vec<Box<ListNode>> = Vec::new();

    while let Some(Reverse((_value, _count, idx))) = heap.pop() {
        let mut node: Box<ListNode> = lists[idx].take().unwrap();
        lists[idx] = node.next.take();
        let next_val: Option<i32> = match lists[idx].as_ref() {
            None => None,
            Some(nx) => Some(nx.val),
        };
        if let Some(v) = next_val {
            heap.push(Reverse((v, counter, idx)));
            counter += 1;
        }
        order.push(node);
    }

    let mut head: Option<Box<ListNode>> = None;
    while let Some(mut node) = order.pop() {
        node.next = head;
        head = Some(node);
    }
    head
}

pub fn to_list(head: &Option<Box<ListNode>>) -> Vec<i32> {
    let mut values: Vec<i32> = Vec::new();
    let mut cur: &Option<Box<ListNode>> = head;
    while let Some(node) = cur {
        values.push(node.val);
        cur = &node.next;
    }
    values
}

pub fn from_list(values: &[i32]) -> Option<Box<ListNode>> {
    let mut head: Option<Box<ListNode>> = None;
    for i in (0..values.len()).rev() {
        head = Some(Box::new(ListNode { val: values[i], next: head }));
    }
    head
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

    let lists_values: Vec<Vec<Vec<i32>>> = vec![
        vec![vec![1, 4, 5], vec![1, 3, 4], vec![2, 6]],
        vec![],
        vec![vec![]],
        vec![vec![1, 2, 3]],
        // Duplicate values spanning multiple lists -- the shape that needs the (value, counter, list index)
        // tiebreaker in the heap entries.
        vec![vec![5, 5, 5], vec![5, 5], vec![5]],
    ];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![1, 1, 2, 3, 4, 4, 5, 6],
        vec![],
        vec![],
        vec![1, 2, 3],
        vec![5, 5, 5, 5, 5, 5],
    ];

    for i in 0..lists_values.len() {
        let mut lists: Vec<Option<Box<ListNode>>> = Vec::new();
        for j in 0..lists_values[i].len() {
            lists.push(from_list(&lists_values[i][j]));
        }
        let result = to_list(&merge_k_lists(lists));
        let expected = to_list(&from_list(&expecteds[i]));
        t.check(
            (i + 1) as u32,
            result == expected,
            &format!("lists={:?} | Expected: {:?}, Got: {:?}", lists_values[i], expected, result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
