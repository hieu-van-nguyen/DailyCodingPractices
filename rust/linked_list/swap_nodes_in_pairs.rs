// This problem was asked by Google.
//
// Given the head of a singly linked list, swap every two nodes and return
// its head.
//
// For example, given 1 -> 2 -> 3 -> 4, return 2 -> 1 -> 4 -> 3

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Singly linked list node.
pub struct ListNode {
    pub val: i32,
    pub next: Option<Box<ListNode>>,
}

impl ListNode {
    pub fn new(val: i32, next: Option<Box<ListNode>>) -> ListNode {
        ListNode { val: val, next: next }
    }
}

/// Relinks nodes rather than swapping values. A dummy node in front of the head gives the first pair a
/// predecessor. For each pair (first, second) after `prev`: point prev at second, first at the node
/// after the pair, and second at first, then advance prev to first (now the tail of the swapped pair). A
/// trailing unpaired node is left as is.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn swap_pairs(head: Option<Box<ListNode>>) -> Option<Box<ListNode>> {
    let mut dummy = Box::new(ListNode::new(0, head));
    {
        let mut prev: &mut Box<ListNode> = &mut dummy;
        while prev.next.is_some() && prev.next.as_ref().unwrap().next.is_some() {
            let mut first = prev.next.take().unwrap();
            let mut second = first.next.take().unwrap();
            first.next = second.next.take();
            second.next = Some(first);
            prev.next = Some(second);
            // advance prev to `first`, which is now second.next
            prev = prev.next.as_mut().unwrap().next.as_mut().unwrap();
        }
    }
    dummy.next.take()
}

pub fn from_list(values: &[i32]) -> Option<Box<ListNode>> {
    let mut head: Option<Box<ListNode>> = None;
    let mut i = values.len();
    while i > 0 {
        i -= 1;
        head = Some(Box::new(ListNode::new(values[i], head)));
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

    let inputs: Vec<Vec<i32>> = vec![
        vec![1, 2, 3, 4],
        vec![1, 2, 3],
        vec![1],
        vec![],
        vec![1, 2],
        vec![1, 2, 3, 4, 5, 6, 7],
    ];
    // {1,2,3}: odd length, last node stays
    let expecteds: Vec<Vec<i32>> = vec![
        vec![2, 1, 4, 3],
        vec![2, 1, 3],
        vec![1],
        vec![],
        vec![2, 1],
        vec![2, 1, 4, 3, 6, 5, 7],
    ];
    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let swapped = swap_pairs(from_list(&inputs[i]));
        let result = to_list(&swapped);
        t.check(
            number,
            result == expecteds[i],
            &format!("{:?} | Expected: {:?}, Got: {:?}", inputs[i], expecteds[i], result),
        );
    }

    // Nodes must be relinked, not have their values swapped: the original node objects keep their values and
    // just change position (node identity is compared by heap address; boxed nodes never move).
    number += 1;
    let nodes = from_list(&[1, 2, 3, 4]);
    let first_ptr = &**nodes.as_ref().unwrap() as *const ListNode;
    let second_ptr = &**nodes.as_ref().unwrap().next.as_ref().unwrap() as *const ListNode;
    let new_head = swap_pairs(nodes);
    let head_ref: &ListNode = &**new_head.as_ref().unwrap();
    let head_ptr = head_ref as *const ListNode;
    let after_ref: &ListNode = &**head_ref.next.as_ref().unwrap();
    let after_ptr = after_ref as *const ListNode;
    let ok = head_ptr == second_ptr && after_ptr == first_ptr && after_ref.val == 1 && head_ref.val == 2;
    t.check(number, ok, "node objects are relinked, values untouched");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
