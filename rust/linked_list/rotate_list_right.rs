// This problem was asked by Airbnb.
//
// Given a linked list and a positive integer k, rotate the list to the
// right by k places.
//
// For example, given the linked list 7 -> 7 -> 3 -> 5 and k = 2, it should
// become 3 -> 5 -> 7 -> 7.
//
// Given the linked list 1 -> 2 -> 3 -> 4 -> 5 and k = 3, it should become
// 3 -> 4 -> 5 -> 1 -> 2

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

fn length(head: &Option<Box<ListNode>>) -> usize {
    let mut count: usize = 0;
    let mut cur: &Option<Box<ListNode>> = head;
    while let Some(node) = cur {
        count += 1;
        cur = &node.next;
    }
    count
}

/// The `next` slot after `idx` nodes (idx = 0 is the head slot itself).
fn slot_at(head: &mut Option<Box<ListNode>>, idx: usize) -> &mut Option<Box<ListNode>> {
    let mut cur: &mut Option<Box<ListNode>> = head;
    for _ in 0..idx {
        cur = &mut cur.as_mut().unwrap().next;
    }
    cur
}

/// One pass finds the length n and the tail. Rotating right by k is the same as rotating by k mod n, so the
/// last (k mod n) nodes are cut off and moved in front of the old head: the Java version ties the tail to the
/// head to form a ring, walks n - (k mod n) nodes from the head to find the new tail and cuts the ring just
/// after it; here the equivalent split-and-append is done with owned links (cut after the node at position
/// n - (k mod n), then hang the old head after the tail of the cut-off part). Nodes are relinked, not copied.
///
/// k = 0 (or any multiple of the length) returns the list unchanged; a non-positive k also returns the list
/// unchanged, as in the Python version.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn rotate_right(head: Option<Box<ListNode>>, k: i64) -> Option<Box<ListNode>> {
    let mut head: Option<Box<ListNode>> = head;
    if k <= 0 {
        return head;
    }
    let n: usize = length(&head);
    if n < 2 {
        return head;
    }

    let steps: usize = (k % (n as i64)) as usize;
    if steps == 0 {
        return head;
    }

    // The last `steps` nodes become the new front; the first n - steps nodes follow them.
    let mut new_head: Option<Box<ListNode>> = slot_at(&mut head, n - steps).take();
    {
        let mut cur: &mut Option<Box<ListNode>> = &mut new_head;
        while cur.is_some() {
            cur = &mut cur.as_mut().unwrap().next;
        }
        *cur = head;
    }
    new_head
}

pub fn from_list(values: &[i32]) -> Option<Box<ListNode>> {
    let mut head: Option<Box<ListNode>> = None;
    for i in (0..values.len()).rev() {
        head = Some(Box::new(ListNode { val: values[i], next: head }));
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

/// Heap addresses of the nodes, in list order (identity of the node objects; moving a Box keeps its address).
fn node_ids(head: &Option<Box<ListNode>>) -> Vec<usize> {
    let mut ids: Vec<usize> = Vec::new();
    let mut cur: &Option<Box<ListNode>> = head;
    while let Some(node) = cur {
        let p: *const ListNode = &**node;
        ids.push(p as usize);
        cur = &node.next;
    }
    ids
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
        vec![7, 7, 3, 5],
        vec![1, 2, 3, 4, 5],
        vec![1, 2, 3],
        vec![1, 2, 3],
        vec![1, 2, 3],
        vec![1, 2, 3],
        vec![1],
        vec![],
        vec![1, 2],
    ];
    let ks: Vec<i64> = vec![2, 3, 0, 3, 4, 1, 5, 2, 7];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![3, 5, 7, 7],
        vec![3, 4, 5, 1, 2],
        vec![1, 2, 3],
        vec![1, 2, 3],
        vec![3, 1, 2],
        vec![3, 1, 2],
        vec![1],
        vec![],
        vec![2, 1],
    ];
    // 3 = a full turn, 4 = k larger than the length wraps
    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: Vec<i32> = to_list(&rotate_right(from_list(&inputs[i]), ks[i]));
        t.check(
            number,
            result == expecteds[i],
            &format!("{:?}, k={} | Expected: {:?}, Got: {:?}", inputs[i], ks[i], expecteds[i], result),
        );
    }

    // Java compared node references (newHead == d, d.next == a, c.next == null); here the node identities
    // (heap addresses) before and after must be the rotation [a, b, c, d] -> [d, a, b, c] with the same values,
    // which means the nodes were relinked (not copied) and the ring was reopened (the list ends after c).
    number += 1;
    let nodes: Option<Box<ListNode>> = from_list(&[1, 2, 3, 4]);
    let before: Vec<usize> = node_ids(&nodes);
    let new_head: Option<Box<ListNode>> = rotate_right(nodes, 1);
    let after: Vec<usize> = node_ids(&new_head);
    let expected_ids: Vec<usize> = vec![before[3], before[0], before[1], before[2]];
    t.check(
        number,
        after == expected_ids && to_list(&new_head) == vec![4, 1, 2, 3],
        "nodes are relinked (not copied) and the ring is reopened",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
