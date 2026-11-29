// This problem was asked by Google.
//
// Given the head of a singly linked list, reverse it in-place.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Singly linked list node.
pub struct ListNode {
    pub val: i32,
    pub next: Option<Box<ListNode>>,
}

impl ListNode {
    pub fn new(val: i32) -> ListNode {
        ListNode { val: val, next: None }
    }
}

/// Walk the list once, at each step redirecting the current node's `next` pointer back to the previous
/// node instead of forward, using three rolling pointers (prev, current, next) so the forward link isn't lost
/// before it's followed. Returns the new head (the old tail), or None for an empty list.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn reverse_list(head: Option<Box<ListNode>>) -> Option<Box<ListNode>> {
    let mut prev: Option<Box<ListNode>> = None;
    let mut current: Option<Box<ListNode>> = head;

    while let Some(mut node) = current {
        let next_node: Option<Box<ListNode>> = node.next.take();
        node.next = prev;
        prev = Some(node);
        current = next_node;
    }

    prev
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

    let inputs: Vec<Vec<i32>> = vec![vec![1, 2, 3, 4, 5], vec![1], vec![], vec![1, 2]];
    let expecteds: Vec<Vec<i32>> = vec![vec![5, 4, 3, 2, 1], vec![1], vec![], vec![2, 1]];
    for i in 0..inputs.len() {
        let reversed_head: Option<Box<ListNode>> = reverse_list(from_list(&inputs[i]));
        let result: Vec<i32> = to_list(&reversed_head);
        let expected: Vec<i32> = expecteds[i].clone();
        t.check(
            (i + 1) as u32,
            result == expected,
            &format!("Input: {:?} | Expected: {:?}, Got: {:?}", inputs[i], expected, result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
